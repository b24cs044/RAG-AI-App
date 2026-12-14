import { config } from "./config";
import { getGemini } from "./gemini";
import { AppError, isRetryable } from "./errors";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function normalize(vector: number[]): number[] {
  const length = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  return length > 0 ? vector.map((v) => v / length) : vector;
}

export async function embedText(text: string): Promise<number[]> {
  const gemini = getGemini();
  const maxAttempts = 4;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await gemini.models.embedContent({
        model: config.embeddingModel,
        contents: text,
        config: { outputDimensionality: config.embeddingDimensions },
      });

      const values = response.embeddings?.[0]?.values;

      if (!values || values.length !== config.embeddingDimensions) {
        throw new AppError(
          `Embedding model returned ${values?.length ?? 0} dimensions, expected ${config.embeddingDimensions}.`,
          500
        );
      }

      return normalize(values);
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt === maxAttempts - 1) throw error;
      await sleep(600 * 2 ** attempt);
    }
  }

  throw lastError;
}

/** Embeds many texts with limited parallelism, keeping the original order. */
export async function embedMany(
  texts: string[],
  concurrency = 5
): Promise<number[][]> {
  const results: number[][] = new Array(texts.length);
  let next = 0;

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= texts.length) return;
      results[index] = await embedText(texts[index]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, texts.length) }, worker)
  );

  return results;
}
