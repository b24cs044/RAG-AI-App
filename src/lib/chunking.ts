
import type { ExtractedPage } from "./pdf";

export interface DocumentChunk {
  content: string;
  pageNumber: number;
  chunkIndex: number;
}

export function createChunks(
  pages: ExtractedPage[],
  chunkSize = 2200,
  overlap = 300
): DocumentChunk[] {

  const chunks: DocumentChunk[] = [];

  let chunkIndex = 0;

  for (const page of pages) {

    const text = page.text.trim();

    if (!text) continue;

    let start = 0;

    while (start < text.length) {

      let end = Math.min(
        start + chunkSize,
        text.length
      );

      if (end < text.length) {
        const boundary = text.lastIndexOf(
          " ",
          end
        );

        if (boundary > start + 1000) {
          end = boundary;
        }
      }

      const content = text
        .slice(start, end)
        .trim();

      if (content.length > 50) {
        chunks.push({
          content,
          pageNumber: page.pageNumber,
          chunkIndex,
        });

        chunkIndex++;
      }

      if (end >= text.length) break;

      start = Math.max(end - overlap, start + 1);
    }
  }

  return chunks;
}
