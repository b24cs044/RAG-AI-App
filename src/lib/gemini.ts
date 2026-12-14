import { GoogleGenAI } from "@google/genai";
import { AppError } from "./errors";

let client: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new AppError(
        "Server is missing GEMINI_API_KEY. The site owner needs to configure it.",
        500
      );
    }
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}
