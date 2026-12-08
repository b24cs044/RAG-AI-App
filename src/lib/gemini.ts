
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing");
}

export const gemini = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const GENERATION_MODEL = "gemini-3.6-flash";

export const EMBEDDING_MODEL = "gemini-embedding-2";
