import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize with error handling for missing API key
const apiKey = process.env.GEMINI_API_KEY;
console.log('GEMINI_API_KEY is set:', !!apiKey);
if (!apiKey) {
  console.error(" GEMINI_API_KEY is not set in environment variables");
}

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Default values when the AI service is unavailable
const DEFAULT_RESPONSE = {
  title: "Emergency Report",
  reportType: "Other",
  description: "Unable to analyze image at this time. Please enter the details manually.",
  department: "Other",
};

// Cache for rate limiting
const rateLimit = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 10; // Max requests per minute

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
    // Check if API is configured
    if (!genAI) {
      console.error(" Gemini API is not configured. GEMINI_API_KEY is required.");
      return NextResponse.json({
        ...DEFAULT_RESPONSE,
        error: "Image analysis service is not configured. Please try again later.",
        debug: process.env.NODE_ENV === 'development' ? {
          hasApiKey: !!process.env.GEMINI_API_KEY,
          nodeEnv: process.env.NODE_ENV
        } : undefined
      }, { status: 200 });
    }

    const { image } = await request.json();
    const base64Data = image.split(",")[1];

    if (!base64Data) {
      return NextResponse.json(
        { error: "No image data provided" },
        { status: 400 }
      );
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // Step 1: Analyze the image content
    const analysisPrompt = `You are an image analysis system. Analyze the given image and describe what you see. Focus on identifying the main issue or problem visible in the image.

Use these issue categories:
report crime (theft, assault, harassment, breaking-in, vandalism, suspicious activity)
Fire Outbreak (fire, smoke, burning objects)
Medical Emergency (injury, bleeding, collapse, unconscious person, visible distress)
Natural Disaster (flood, storm damage, landslide, earthquake damage, fallen trees)
Violence (fighting, mob behavior, weapon threat, domestic abuse)
locality issue (garbage overflow, broken roads, water leakage, drainage overflow, streetlight issues, unsafe structures, animal nuisance, damaged public property)
Note: ANY road damage, cracks, surface deterioration, potholes, sunken asphalt, uneven roadway, or asphalt defect MUST ALWAYS be assigned to the Roads & Public Works (PWD) department, never Municipal Corporation.
Other (anything not matching the above categories)

Respond in this exact format:
TITLE: A short 3-6 word title
TYPE: Exactly one category from the list above
DESCRIPTION: One clear sentence describing what you see`;

    // Step 2: Department classification based on analysis
    const departmentPrompt = `You are a department assignment system. Based on the image analysis below, assign the correct department.

FOLLOW THESE RULES EXACTLY - NO EXCEPTIONS:

1. If the issue involves potholes, road damage, cracked asphalt, broken roads, or road maintenance - MUST choose "Roads & Public Works (PWD)"
2. If the issue involves theft, assault, harassment, suspicious activity - choose "Police"
3. If the issue involves accidents, blocked roads, illegal parking - choose "Traffic Police"
4. If the issue involves fires, smoke, burning - choose "Fire Department"
5. If the issue involves injured/unconscious persons - choose "Medical/Health Department"
6. If the issue involves floods, landslides, major collapse - choose "Disaster Management"
7. If the issue involves garbage overflow, drainage issues, sanitation - choose "Municipal Corporation"
8. If the issue involves electricity problems - choose "Electricity Department"
9. If the issue involves water/sewage problems - choose "Water Supply & Sewage"
10. If the issue involves animals - choose "Animal Control"
11. If the issue involves women/child safety - choose "Women & Child Safety Cell"
12. If the issue involves cyber fraud - choose "Cyber Crime Cell"
13. If the issue involves pollution - choose "Environmental & Pollution Control"
14. If the issue involves unauthorized construction - choose "Local Administration / District Office"
15. If the issue involves large emergencies - choose "Emergency Response Control Room"
16. For anything else - choose "Other"

CRITICAL: Potholes and road damage ALWAYS go to "Roads & Public Works (PWD)" - this overrides all other rules.

Available departments:
Roads & Public Works (PWD) — potholes, broken roads, cracked roads, road deterioration, uneven surface
Municipal Corporation — garbage overflow, drainage problems, sanitation issues
Police
Traffic Police
Fire Department
Medical/Health Department
Disaster Management
Electricity Department
Water Supply & Sewage
Animal Control
Women & Child Safety Cell
Cyber Crime Cell
Environmental & Pollution Control
Local Administration / District Office
Emergency Response Control Room
Other

Based on this analysis:
{ANALYSIS_RESULT}

Respond with only the department name, nothing else.`;

    // Add timeout to prevent hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    let analysisResult, departmentResult;
    try {
      // Step 1: Analyze the image
      analysisResult = await Promise.race([
        model.generateContent([
          analysisPrompt,
          {
            inlineData: {
              data: base64Data,
              mimeType: "image/jpeg",
            },
          },
        ]),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Analysis timeout')), 10000)
        )
      ]) as any;

      // Step 2: Classify department based on analysis
      const analysisTextForPrompt = analysisResult.response.text();
      const finalDepartmentPrompt = departmentPrompt.replace('{ANALYSIS_RESULT}', analysisTextForPrompt);

      departmentResult = await Promise.race([
        model.generateContent([finalDepartmentPrompt]),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Department classification timeout')), 10000)
        )
      ]) as any;
    } catch (error: any) {
      console.error("API request failed:", error);

      // Handle specific error cases
      if (error.message.includes('503') || error.message.includes('Service Unavailable')) {
        return NextResponse.json(
          {
            ...DEFAULT_RESPONSE,
            warning: "Our image analysis service is currently unavailable. Please enter the details manually."
          },
          { status: 503 }
        );
      }

      if (error.name === 'AbortError' || error.message === 'Request timeout') {
        return NextResponse.json(
          {
            ...DEFAULT_RESPONSE,
            warning: "Image analysis is taking too long. Please try again or enter the details manually."
          },
          { status: 408 }
        );
      }

      throw error; // Re-throw for the outer catch block
    } finally {
      clearTimeout(timeoutId);
    }

    const analysisText = await analysisResult.response.text();
    const departmentText = await departmentResult.response.text();

    // Helper function to sanitize all unicode before matching
    const cleanText = (text: string) => (text || "").replace(/[^\x20-\x7E]/g, "").toLowerCase();

    // Clean all text inputs
    const cleanAnalysis = cleanText(analysisText);
    const cleanDepartment = cleanText(departmentText);

    // Parse the analysis response with robust regex
    const titleMatch = analysisText.match(/TITLE:\s*([^\n]+)/);
    const typeMatch = analysisText.match(/TYPE:\s*([^\n]+)/);
    const descMatch = analysisText.match(/DESCRIPTION:\s*(.*)/i);

    // Clean extracted fields
    const cleanTitle = cleanText(titleMatch?.[1] || '');
    const cleanDesc = cleanText(descMatch?.[1] || '');

    // Parse the department response from Gemini
    const departmentMatch = departmentText.match(/DEPARTMENT:\s*([^\n]+)/i) ||
      departmentText.match(/^([A-Za-z\s&\(\)\-\/]+)$/);

    // Clean department name to remove hidden unicode characters
    let departmentName = cleanText(departmentMatch?.[1] || departmentText);

    // Debug logging
    console.log('Analysis Text:', analysisText);
    console.log('Description:', descMatch?.[1]);
    console.log('Original Department Text:', departmentText);
    console.log('Department Match:', departmentMatch?.[1]);
    console.log('Cleaned Department Name:', departmentName);

    // GREATLY EXPAND ROAD DAMAGE DETECTION
    const potholeKeywords = [
      'pothole', 'potholes', 'pot hole', 'pot holes',
      'road damage', 'damaged road', 'broken road', 'road crack',
      'cracked asphalt', 'cracked road', 'damaged pavement',
      'road surface', 'asphalt damage', 'pavement damage', 'road hole',
      'surface defect', 'surface damage', 'sunken road', 'sunken patch',
      'road depression', 'road dip', 'road dent', 'road irregularity',
      'rough road', 'uneven road', 'damaged street', 'damaged roadway',
      'eroded road', 'eroded asphalt', 'worn asphalt', 'worn road',
      'road cavity', 'asphalt cavity', 'road wear', 'surface wear',
      'rutting', 'pavement rut', 'road rut', 'broken surface', 'cracked surface',
      'damaged surface', 'street damage', 'asphalt patch damage',
      'street defect', 'pavement defect', 'road erosion', 'asphalt erosion'
    ];

    const hasPotholeKeyword = potholeKeywords.some(keyword =>
      cleanAnalysis.includes(keyword) ||
      cleanDesc.includes(keyword) ||
      cleanTitle.includes(keyword)
    );

    // SECONDARY CONTEXT MATCHING for vague descriptions
    const roadContextWords = ['road', 'street', 'asphalt', 'pavement', 'surface'];
    const damageWords = ['damage', 'deterioration', 'eroded', 'worn', 'uneven'];

    const hasRoadContext = roadContextWords.some(w => cleanAnalysis.includes(w) || cleanDesc.includes(w));
    const hasDamageContext = damageWords.some(w => cleanAnalysis.includes(w) || cleanDesc.includes(w));

    // MOVE OVERRIDE LOGIC TO THE END - after all parsing and cleaning
    if (hasPotholeKeyword || (hasRoadContext && hasDamageContext)) {
      departmentName = "roads & public works (pwd)"; // Keep lowercase for consistency with cleanText
      console.log('POTHOLES DETECTED - Overriding department to Roads & Public Works (PWD)');
      console.log('Matched keywords:', potholeKeywords.filter(k =>
        cleanAnalysis.includes(k) || cleanDesc.includes(k) || cleanTitle.includes(k)
      ));
    }

    // Convert to proper case for final output
    const finalDepartmentName = departmentName.includes('pwd') ?
      "Roads & Public Works (PWD)" :
      departmentName.includes('municipal') ?
        "Municipal Corporation" :
        departmentName.charAt(0).toUpperCase() + departmentName.slice(1);

    // LOG THE FINAL DEPARTMENT
    console.log("FINAL ROUTED DEPARTMENT:", finalDepartmentName);

    return NextResponse.json({
      title: (titleMatch?.[1] || DEFAULT_RESPONSE.title).trim(),
      reportType: (typeMatch?.[1] || DEFAULT_RESPONSE.reportType).trim(),
      description: (descMatch?.[1] || DEFAULT_RESPONSE.description).trim(),
      department: finalDepartmentName || DEFAULT_RESPONSE.department,
    });
  } catch (error: any) {
    console.error("Image analysis error:", error);

    // Return default response with error details in development
    const errorResponse = {
      ...DEFAULT_RESPONSE,
      ...(process.env.NODE_ENV === 'development' ? { error: error.message } : {})
    };

    return NextResponse.json(
      errorResponse,
      { status: 200 } // Still return 200 with default values to not break the UI
    );
  }
}