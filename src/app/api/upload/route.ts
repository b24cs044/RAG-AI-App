
import { NextRequest, NextResponse } from "next/server";

import { supabase } from "../../../lib/supabase";
import { extractPDF } from "../../../lib/pdf";
import { createChunks } from "../../../lib/chunking";
import { generateEmbedding } from "../../../lib/embeddings";

export const maxDuration = 300;

export async function POST(req: NextRequest) {

  let documentId: string | undefined;

  try {

    const formData = await req.formData();

    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a file" },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only PDF files are supported" },
        { status: 400 }
      );
    }

    const MAX_SIZE = 10 * 1024 * 1024;

    if (file.size > MAX_SIZE || file.size === 0) {
      return NextResponse.json(
        { error: "PDF must be between 1 byte and 10 MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(
      await file.arrayBuffer()
    );

    const pages = await extractPDF(buffer);

    if (pages.length === 0) {
      throw new Error("No document pages found");
    }

    if (pages.length > 100) {
      throw new Error("Maximum 100 pages per PDF");
    }

    const chunks = createChunks(pages);

    if (chunks.length === 0) {
      throw new Error("No readable content found");
    }

    const { data: document, error: docError } =
      await supabase
        .from("documents")
        .insert({
          name: file.name,
          file_type: "application/pdf",
          total_pages: pages.length,
        })
        .select()
        .single();

    if (docError) throw docError;

    documentId = document.id;

    const rows = [];

    for (const chunk of chunks) {

      const embedding = await generateEmbedding(
        chunk.content
      );

      rows.push({
        document_id: document.id,
        content: chunk.content,
        page_number: chunk.pageNumber,
        chunk_index: chunk.chunkIndex,
        embedding,
      });
    }

    const BATCH_SIZE = 50;

    for (
      let i = 0;
      i < rows.length;
      i += BATCH_SIZE
    ) {

      const batch = rows.slice(
        i,
        i + BATCH_SIZE
      );

      const { error } = await supabase
        .from("document_chunks")
        .insert(batch);

      if (error) throw error;
    }

    return NextResponse.json({
      success: true,
      documentId: document.id,
      fileName: file.name,
      totalPages: pages.length,
      totalChunks: chunks.length,
      message: "Document processed successfully",
    });

  } catch (error) {

    console.error("Upload failed:", error);

    if (documentId) {
      await supabase
        .from("documents")
        .delete()
        .eq("id", documentId);
    }

    return NextResponse.json(
      { error: "Document processing failed" },
      { status: 500 }
    );
  }
}
