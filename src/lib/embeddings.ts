
import {
  gemini,
  EMBEDDING_MODEL,
} from "./gemini";

export async function generateEmbedding(
  text: string
): Promise<number[]> {

  const response = await gemini.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: text,
    config: {
      outputDimensionality: 768,
    },
  });

  const embedding = response.embeddings?.[0]?.values;

  if (!embedding || embedding.length !== 768) {
    throw new Error("Invalid embedding response");
  }

  return embedding;
}
