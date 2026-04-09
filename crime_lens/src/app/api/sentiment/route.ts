import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export async function POST(request: Request) {
  try {
    const { text } = await request.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    if (!genAI) {
      return NextResponse.json({ label: "NEUTRAL", score: null });
    }

    const modelName = "gemini-2.5-flash";
    const model = genAI.getGenerativeModel({ model: modelName });
    const prompt = `Classify the sentiment of the following feedback as one of POSITIVE, NEUTRAL, or NEGATIVE. Respond with only the single label and nothing else.\n\nFeedback: "${text}"`;
    const result = await model.generateContent(prompt);
    const output = result.response.text().trim().toUpperCase();

    const allowed = new Set(["POSITIVE", "NEUTRAL", "NEGATIVE"]);
    const label = allowed.has(output) ? output : "NEUTRAL";

    return NextResponse.json({ label, score: null });
  } catch (error) {
    console.error("Sentiment analysis failed:", error);
    return NextResponse.json({ label: "NEUTRAL", score: null });
  }
}