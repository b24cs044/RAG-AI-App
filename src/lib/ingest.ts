import { config } from "./config";
import { AppError } from "./errors";
import { getSupabase } from "./supabase";
import { detectKind, extractPages } from "./extract";
import { createChunks } from "./chunking";
import { embedMany } from "./embeddings";

export interface IngestLimits {
  maxPages: number;
  maxChunks: number;
}

export interface IngestResult {
  documentId: string;
  name: string;
  totalPages: number;
  totalChunks: number;
}

export function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 120);
  return cleaned || "document";
}

/**
 * Extracts, chunks, embeds and stores one document.
 * ownerId = null creates a shared document (used by the seed script only).
 * Embeddings are computed before anything is written, and a half-written
 * document is removed if a database insert fails.
 */
export async function ingestDocument(params: {
  filename: string;
  buffer: Buffer;
  ownerId: string | null;
  limits?: IngestLimits;
}): Promise<IngestResult> {
  const limits = params.limits ?? {
    maxPages: config.maxPages,
    maxChunks: config.maxChunks,
  };

  const name = sanitizeFilename(params.filename);
  const kind = detectKind(name);

  if (!kind) {
    throw new AppError("Only PDF, TXT and MD files are supported.");
  }

  const pages = await extractPages(params.buffer, kind, limits.maxPages);
  const chunks = createChunks(pages);

  if (chunks.length === 0) {
    throw new AppError("No readable text was found in this file.");
  }
  if (chunks.length > limits.maxChunks) {
    throw new AppError(
      `This file is too large (${chunks.length} text chunks). The limit is ${limits.maxChunks}. Upload a shorter file.`
    );
  }

  const embeddings = await embedMany(chunks.map((chunk) => chunk.content));

  const supabase = getSupabase();

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .insert({
      name,
      file_type: kind,
      total_pages: pages.length,
      owner_id: params.ownerId,
    })
    .select("id")
    .single();

  if (documentError || !document) {
    throw new Error(`Saving document failed: ${documentError?.message}`);
  }

  try {
    const rows = chunks.map((chunk, index) => ({
      document_id: document.id,
      content: chunk.content,
      page_number: chunk.pageNumber,
      chunk_index: chunk.chunkIndex,
      embedding: embeddings[index],
    }));

    const batchSize = 50;
    for (let i = 0; i < rows.length; i += batchSize) {
      const { error } = await supabase
        .from("document_chunks")
        .insert(rows.slice(i, i + batchSize));
      if (error) throw new Error(`Saving chunks failed: ${error.message}`);
    }
  } catch (error) {
    await supabase.from("documents").delete().eq("id", document.id);
    throw error;
  }

  return {
    documentId: document.id,
    name,
    totalPages: pages.length,
    totalChunks: chunks.length,
  };
}
