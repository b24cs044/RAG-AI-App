import { Type } from "@google/genai";
import { config } from "./config";
import { getGemini } from "./gemini";
import { isRetryable } from "./errors";
import { NOT_FOUND_MESSAGE, SYSTEM_PROMPT, buildUserPrompt } from "./prompts";
import type { RetrievedChunk } from "./retrieval";

export interface ChatTurn {
  role: "user" | "model";
  content: string;
}

export interface SourceRecord {
  chunkId: number;
  documentId: string;
  documentName: string;
  pageNumber: number;
  similarity: number;
  content: string;
}

export interface GeneratedAnswer {
  answer: string;
  found: boolean;
  sources: SourceRecord[];
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    found: { type: Type.BOOLEAN },
    answer: { type: Type.STRING },
    citations: { type: Type.ARRAY, items: { type: Type.INTEGER } },
  },
  required: ["found", "answer", "citations"],
};

/** Gemini needs alternating turns that start with the user. */
export function normalizeHistory(history: ChatTurn[]): ChatTurn[] {
  const merged: ChatTurn[] = [];

  for (const turn of history) {
    const last = merged[merged.length - 1];
    if (last && last.role === turn.role) {
      last.content += `\n${turn.content}`;
    } else {
      merged.push({ ...turn });
    }
  }

  while (merged.length > 0 && merged[0].role === "model") merged.shift();
  while (merged.length > 0 && merged[merged.length - 1].role === "user") merged.pop();

  return merged;
}

interface ModelOutput {
  found: boolean;
  answer: string;
  citations: number[];
}

export function parseModelOutput(raw: string, chunkCount: number): ModelOutput {
  const text = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();

  try {
    const parsed = JSON.parse(text);

    if (typeof parsed?.answer === "string" && parsed.answer.trim()) {
      const citations = Array.isArray(parsed.citations)
        ? [...new Set<number>(parsed.citations)].filter(
            (n) => Number.isInteger(n) && n >= 1 && n <= chunkCount
          )
        : [];

      return {
        found: parsed.found !== false,
        answer: parsed.answer.trim(),
        citations,
      };
    }
  } catch {
    // Fall through to plain-text handling.
  }

  // The model ignored the JSON format: show its text and keep all sources.
  return {
    found: true,
    answer: raw.trim(),
    citations: Array.from({ length: chunkCount }, (_, i) => i + 1),
  };
}

/**
 * The first model gets one retry, then each fallback model gets one attempt.
 * Everything stays inside a fixed time budget so the request cannot outlive
 * the route's maxDuration.
 */
async function generateText(
  contents: { role: string; parts: { text: string }[] }[]
): Promise<string> {
  const gemini = getGemini();
  const models = [
    config.generationModel,
    config.generationModel,
    ...config.fallbackModels.filter((m) => m !== config.generationModel),
  ];

  const deadline = Date.now() + config.generationBudgetMs;
  let lastError: unknown = new Error("Generation did not run");

  for (let i = 0; i < models.length; i++) {
    const remaining = deadline - Date.now();
    if (remaining < 4000) break;

    const model = models[i];

    try {
      const response = await gemini.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          ...(config.thinkingLevel && config.thinkingLevel !== "OFF"
            ? { thinkingConfig: { thinkingLevel: config.thinkingLevel as any } }
            : {}),
          abortSignal: AbortSignal.timeout(
            Math.min(config.generationAttemptMs, remaining)
          ),
        },
      });

      const text = response.text?.trim();
      if (text) return text;

      lastError = new Error("Gemini returned an empty answer");
    } catch (error) {
      lastError = error;
      console.warn(
        `[generation] ${model} failed (attempt ${i + 1}):`,
        (error as any)?.status ?? (error as any)?.name ?? (error as any)?.message
      );
      if (!isRetryable(error)) throw error;
    }

    // Short pause before the retry on the same model; fall back at once after that.
    if (i === 0 && models[1] === models[0]) await sleep(1200);
  }

  throw lastError;
}

export async function generateAnswer(
  question: string,
  chunks: RetrievedChunk[],
  history: ChatTurn[]
): Promise<GeneratedAnswer> {
  if (chunks.length === 0) {
    return { answer: NOT_FOUND_MESSAGE, found: false, sources: [] };
  }

  const contents = [
    ...normalizeHistory(history).map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.content }],
    })),
    { role: "user", parts: [{ text: buildUserPrompt(question, chunks) }] },
  ];

  const output = parseModelOutput(await generateText(contents), chunks.length);

  if (!output.found) {
    return { answer: output.answer, found: false, sources: [] };
  }

  // Sources come from retrieval, never from the model's own text.
  const cited =
    output.citations.length > 0
      ? output.citations.map((n) => chunks[n - 1])
      : chunks.slice(0, 3);

  return {
    answer: output.answer,
    found: true,
    sources: cited.map((chunk) => ({
      chunkId: chunk.id,
      documentId: chunk.document_id,
      documentName: chunk.document_name,
      pageNumber: chunk.page_number,
      similarity: chunk.similarity,
      content: chunk.content,
    })),
  };
}