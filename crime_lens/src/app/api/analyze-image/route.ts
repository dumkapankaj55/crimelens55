import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Increase body size limit for this route to handle large base64 images
export const maxDuration = 60; // seconds
export const dynamic = 'force-dynamic';

// Initialize with error handling for missing API key
const apiKey = process.env.GEMINI_API_KEY;
console.log('GEMINI_API_KEY is set:', !!apiKey);
if (!apiKey) {
  console.error(" GEMINI_API_KEY is not set in environment variables");
}

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
// No changes here, but ensuring we use the synchronized apiKey

// Default values when the AI service is unavailable
const DEFAULT_RESPONSE = {
  title: "Emergency Report",
  reportType: "Other",
  description: "Unable to analyze image at this time. Please enter the details manually.",
  department: "Other",
};

const EMPTY_ANALYSIS_RESPONSE = {
  title: "",
  reportType: "",
  description: "",
  department: "",
  hasGeneratedTitle: false,
  hasGeneratedReportType: false,
  hasGeneratedDescription: false,
  hasGeneratedDepartment: false,
  manualFallback: true,
};

const REPORT_TYPE_MAP: Record<string, string> = {
  "report crime": "report crime",
  "fire outbreak": "Fire Outbreak",
  "medical emergency": "Medical Emergency",
  "natural disaster": "Natural Disaster",
  "violence": "Violence",
  "locality issue": "locality issue",
  "other": "Other",
};

function normalizeWhitespace(text: string) {
  return String(text || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanText(text: string) {
  return normalizeWhitespace(text).replace(/[^\x20-\x7E]/g, "");
}

function normalizeReportType(value: string) {
  const normalized = cleanText(value).toLowerCase();
  return REPORT_TYPE_MAP[normalized] || DEFAULT_RESPONSE.reportType;
}

function tryParseJson(text: string) {
  const normalizedText = normalizeWhitespace(text)
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(normalizedText);
  } catch {
    const jsonMatch = normalizedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      return null;
    }
  }
}

function buildManualFallbackResponse(payload: Record<string, unknown>) {
  return NextResponse.json(
    {
      ...EMPTY_ANALYSIS_RESPONSE,
      ...payload,
    },
    { status: 200 }
  );
}

function isRateLimitError(error: any) {
  const errorMessage = String(error?.message || error?.toString() || "").toLowerCase();
  const status = error?.status;

  return (
    status === 429 ||
    [
      "429",
      "quota",
      "rate limit",
      "too many requests",
      "resource exhausted",
    ].some((term) => errorMessage.includes(term))
  );
}

// Cache for rate limiting
const rateLimit = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 20; // Increased max requests per minute

export async function POST(request: Request) {
  // Check rate limiting
  const clientIp = request.headers.get('x-forwarded-for') || 'unknown';
  const now = Date.now();
  const requestCount = (rateLimit.get(clientIp) || []).filter(
    (timestamp: number) => now - timestamp < RATE_LIMIT_WINDOW
  );

  if (requestCount.length >= RATE_LIMIT_MAX) {
    return NextResponse.json(
      {
        ...DEFAULT_RESPONSE,
        warning: "Too many requests. Please try again later."
      },
      { status: 429 }
    );
  }

  // Update rate limit
  requestCount.push(now);
  rateLimit.set(clientIp, requestCount);

  try {
    const { image } = await request.json();
    const [dataUrlHeader, base64Data] = String(image || "").split(",");
    const mimeTypeMatch = dataUrlHeader?.match(/^data:(.*?);base64$/i);
    const mimeType = mimeTypeMatch?.[1] || "image/jpeg";

    if (!base64Data) {
      return NextResponse.json(
        { error: "No image data provided" },
        { status: 400 }
      );
    }

    // Define potential model fallback configurations
    const apiKeys = [
      process.env.GEMINI_API_KEY,
      process.env.GEMINI_API_KEY_2, // Support for a secondary key
    ].filter(Boolean) as string[];

    const models = [
      "models/gemini-2.0-flash", 
      "models/gemini-flash-latest", 
      "models/gemini-2.0-flash-lite", 
      "models/gemini-flash-lite-latest",
      "models/gemini-pro-latest"
    ];
    
    // Create a list of attempts (Key + Model)
    const attempts: { key: string; modelName: string }[] = [];
    for (const key of apiKeys) {
      for (const modelName of models) {
        attempts.push({ key, modelName });
      }
    }

    if (attempts.length === 0) {
      console.error("No Gemini API keys configured");
      return buildManualFallbackResponse({
        error: "Image analysis service is not configured.",
      });
    }

    const analysisPrompt = `You are an expert emergency and locality issue analysis system. 
Analyze the provided image and generate a structured report.

IDENTIFICATION RULES:
1. TITLE: Create a short, action-oriented title (max 6-8 words).
2. TYPE: Choose EXACTLY one from: report crime, Fire Outbreak, Medical Emergency, Natural Disaster, Violence, locality issue, Other.
3. DESCRIPTION: Provide 1-2 clear, professional sentences describing the specific issue and its location/context if visible.
4. DEPARTMENT: Assign the correct responder based on these strict priority rules:
   - ANY road damage, potholes, cracks, or asphalt issues MUST be "Roads & Public Works (PWD)".
   - Crimes (theft, vandalism) -> "Police".
   - Fires/Smoke -> "Fire Department".
   - Medical/Injuries -> "Medical/Health Department".
   - Garbage/Sanitation -> "Municipal Corporation".
   - Floods/Natural disasters -> "Disaster Management".
   - Traffic/Accidents -> "Traffic Police".
   - Electricity issues -> "Electricity Department".
   - Water/Sewage leaks -> "Water Supply & Sewage".

RESPONSE FORMAT:
You MUST respond with VALID JSON only. Do not include markdown formatting or extra text.
{
  "title": "Clear Action Title",
  "type": "Category from list",
  "description": "Professional description here...",
  "department": "Department name here"
}

If the image is unclear or not related to an incident, provide generalized details but still follow the JSON format.`;

    let rawAnalysisText = "";
    let lastError: any = null;
    let successfulModel = "";

    // Try each attempt until one succeeds or we run out
    for (const attempt of attempts) {
      try {
        console.log(`Attempting analysis with ${attempt.modelName} (key ends in ...${attempt.key.slice(-4)})`);
        const genAI = new GoogleGenerativeAI(attempt.key);
        const model = genAI.getGenerativeModel({ model: attempt.modelName });

        const result = await Promise.race([
          model.generateContent([
            analysisPrompt,
            {
              inlineData: {
                data: base64Data,
                mimeType,
              },
            },
          ]),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Analysis timeout')), 25000)
          )
        ]) as any;

        rawAnalysisText = String(await result.response.text() || "");
        if (rawAnalysisText) {
          successfulModel = attempt.modelName;
          break;
        }
      } catch (error: any) {
        lastError = error;
        console.warn(`Attempt with ${attempt.modelName} failed:`, error.message || error);
        
        // If it's a rate limit error, we continue to the next attempt
        if (isRateLimitError(error)) {
          continue;
        }
        
        // If it's a critical error (not rate limit or timeout), we might still want to try other keys
        continue;
      }
    }

    if (!rawAnalysisText) {
      console.error("All AI analysis attempts failed:", lastError);
      
      if (isRateLimitError(lastError)) {
        return buildManualFallbackResponse({
          warning: "AI suggestions are temporarily unavailable because the rate limit was reached. Please complete the report details manually.",
        });
      }
      
      return buildManualFallbackResponse({
        warning: "AI analysis unavailable. Please enter details manually.",
        debug: process.env.NODE_ENV === 'development' ? String(lastError?.message || lastError) : undefined
      });
    }

    // Advanced Parsing
    const parsedAnalysis = tryParseJson(rawAnalysisText);
    
    // Robust Key Mapping
    const finalTitle = normalizeWhitespace(String(parsedAnalysis?.title || parsedAnalysis?.name || ""));
    const finalType = normalizeReportType(parsedAnalysis?.type || parsedAnalysis?.reportType || parsedAnalysis?.category || "");
    const finalDescription = normalizeWhitespace(
      String(parsedAnalysis?.description || parsedAnalysis?.summary || parsedAnalysis?.details || "")
    );
    const finalDepartment = normalizeWhitespace(String(parsedAnalysis?.department || parsedAnalysis?.agency || ""));

    // Final Validation and Fallbacks
    const hasGeneratedTitle = Boolean(finalTitle && finalTitle.length > 3);
    const hasGeneratedDescription = Boolean(finalDescription && finalDescription.length > 10);
    const hasGeneratedReportType = Boolean(finalType && finalType !== "Other" && finalType !== "");
    
    // Process Department Name
    let departmentName = finalDepartment.toLowerCase();
    
    // Force Pothole/Road rule again just in case AI missed it
    const roadKeywords = ['pothole', 'road damage', 'cracked road', 'asphalt', 'broken road', 'pavement'];
    const lowerDesc = finalDescription.toLowerCase();
    const lowerTitle = finalTitle.toLowerCase();
    
    if (roadKeywords.some(k => lowerDesc.includes(k) || lowerTitle.includes(k))) {
      departmentName = "roads & public works (pwd)";
    }

    const formattedDepartment = departmentName.includes('pwd') ? "Roads & Public Works (PWD)" :
                                departmentName.includes('municipal') ? "Municipal Corporation" :
                                departmentName.charAt(0).toUpperCase() + departmentName.slice(1);
    
    const hasGeneratedDepartment = Boolean(
      formattedDepartment && 
      formattedDepartment.toLowerCase() !== "other" && 
      formattedDepartment.length > 2
    );

    return NextResponse.json({
      ...EMPTY_ANALYSIS_RESPONSE,
      manualFallback: false,
      title: hasGeneratedTitle ? finalTitle : "",
      reportType: hasGeneratedReportType ? finalType : "",
      description: hasGeneratedDescription ? finalDescription : "",
      department: hasGeneratedDepartment ? formattedDepartment : "",
      hasGeneratedTitle,
      hasGeneratedReportType,
      hasGeneratedDescription,
      hasGeneratedDepartment,
      debug: process.env.NODE_ENV === 'development' ? { model: successfulModel } : undefined
    });
  } catch (error: any) {
    console.error("Fatal analysis error:", error);
    return buildManualFallbackResponse({
      error: "Image analysis failed. Please enter the report details manually.",
      debug: process.env.NODE_ENV === "development" ? error?.message : undefined,
    });
  }
}
