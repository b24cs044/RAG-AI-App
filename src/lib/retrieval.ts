
import { supabase } from "./supabase";
import { generateEmbedding } from "./embeddings";

export interface RetrievedChunk {
  id: number;
  document_id: string;
  content: string;
  page_number: number;
  chunk_index: number;
  similarity: number;
  document_name: string;
}

export async function retrieveDocuments(
  question: string,
  documentId?: string
): Promise<RetrievedChunk[]> {

  const queryEmbedding =
    await generateEmbedding(question);

  const { data, error } = await supabase.rpc(
    "match_documents",
    {
      query_embedding: queryEmbedding,
      match_count: 5,
      filter_document_id: documentId ?? null,
    }
  );

  if (error) {
    console.error("Retrieval failed:", error);
    throw new Error("Document retrieval failed");
  }

  return (data ?? []) as RetrievedChunk[];
}
