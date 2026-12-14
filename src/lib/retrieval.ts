import { config } from "./config";
import { embedText } from "./embeddings";
import { getSupabase } from "./supabase";

export interface RetrievedChunk {
  id: number;
  document_id: string;
  content: string;
  page_number: number;
  chunk_index: number;
  similarity: number;
  document_name: string;
}

/**
 * Short follow-up questions ("and the budget?") embed poorly on their own,
 * so the previous user question is added to the search text.
 */
export function buildSearchText(
  question: string,
  previousUserQuestion?: string
): string {
  if (previousUserQuestion && question.length < 60) {
    return `${previousUserQuestion}\n${question}`;
  }
  return question;
}

export async function retrieveChunks(params: {
  searchText: string;
  visitorId: string;
  documentId?: string | null;
}): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedText(params.searchText);

  const { data, error } = await getSupabase().rpc("match_documents", {
    query_embedding: queryEmbedding,
    match_count: config.matchCount,
    filter_document_id: params.documentId ?? null,
    visitor_id: params.visitorId,
  });

  if (error) {
    throw new Error(`match_documents failed: ${error.message}`);
  }

  return ((data ?? []) as RetrievedChunk[]).filter(
    (chunk) => chunk.similarity >= config.minSimilarity
  );
}
