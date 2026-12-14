function num(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(parsed)
    ? parsed
    : fallback;
}

function list(value: string | undefined, fallback: string[]): string[] {
  if (value === undefined) return fallback;
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const config = {
  // Models
  generationModel: process.env.GEMINI_MODEL || "gemini-3.6-flash",
  fallbackModels: list(process.env.GEMINI_FALLBACK_MODELS, [
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
  ]),
  // Gemini 3 models "think" before answering (default MEDIUM/HIGH), which can
  // take longer than the timeout. LOW keeps answers fast. Set
  // GEMINI_THINKING_LEVEL to MINIMAL/MEDIUM/HIGH to change it, or to "off"
  // to send no thinking setting (needed for older 2.x models).
  thinkingLevel: (process.env.GEMINI_THINKING_LEVEL ?? "LOW").trim().toUpperCase(),
  embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2",
  // Must match vector(768) in supabase/schema.sql.
  embeddingDimensions: 768,

  // Retrieval
  matchCount: 6,
  minSimilarity: num(process.env.RETRIEVAL_MIN_SIMILARITY, 0.3),

  // Chunking
  chunkSize: 1100,
  chunkOverlap: 150,
  minChunkLength: 40,
  textPageSize: 3000, // size of a "page" for .txt and .md files

  // Upload limits for visitors (Vercel rejects request bodies above 4.5 MB)
  maxUploadBytes: 4 * 1024 * 1024,
  maxPages: 40,
  maxChunks: 150,
  maxUploadsPerVisitor: num(process.env.MAX_UPLOADS_PER_VISITOR, 3),

  // Chat limits
  maxQuestionLength: 2000,
  maxHistoryMessages: 8,
  maxHistoryMessageLength: 4000,

  // Generation time budget (the chat route allows 60 seconds)
  generationBudgetMs: 50_000,
  generationAttemptMs: 25_000,
};