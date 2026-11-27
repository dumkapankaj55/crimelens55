import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Cache for rate limiting
const rateLimit = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 20; // Max requests per minute

export async function POST(request: Request) {
  // Check rate limiting
  const clientIp = request.headers.get('x-forwarded-for') || 'unknown';
  const now = Date.now();
  const requestCount = (rateLimit.get(clientIp) || []).filter(
    (timestamp: number) => now - timestamp < RATE_LIMIT_WINDOW
  );

  if (requestCount.length >= RATE_LIMIT_MAX) {
    return NextResponse.json(
      { label: "NEUTRAL", error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  // Update rate limit
  requestCount.push(now);
  rateLimit.set(clientIp, requestCount);

  try {
    const { text } = await request.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    if (!genAI) {
      return NextResponse.json({ label: "NEUTRAL", score: null });
    }

    const modelName = "gemini-1.5-flash-latest";
    const model = genAI.getGenerativeModel({ model: modelName });
    
    // Add timeout to prevent hanging
    const result = await Promise.race([
      model.generateContent(`Classify the sentiment of the following feedback as one of POSITIVE, NEUTRAL, or NEGATIVE. Respond with only the single label and nothing else.\n\nFeedback: "${text}"`),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Sentiment analysis timeout')), 10000)
      )
    ]) as any;
    
    // Improved output parsing: extract label and handle markdown or extra text
    const rawOutput = result.response.text().trim().toUpperCase();
    const cleanOutput = (text: string): string => {
      if (text.includes("POSITIVE")) return "POSITIVE";
      if (text.includes("NEGATIVE")) return "NEGATIVE";
      if (text.includes("NEUTRAL")) return "NEUTRAL";
      return "NEUTRAL";
    };
    
    const label = cleanOutput(rawOutput);

    return NextResponse.json({ label, score: null });
  } catch (error: any) {
    console.error("Sentiment analysis failed:", error);
    
    const errMessage = String(error?.message || error?.toString() || '');
    if (errMessage.includes('timeout')) {
      return NextResponse.json({ label: "NEUTRAL", error: "Analysis timeout", score: null }, { status: 200 });
    }
    
    return NextResponse.json({ label: "NEUTRAL", score: null });
  }
}