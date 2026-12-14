import { config } from "./config";
import type { ExtractedPage } from "./extract";

export interface DocumentChunk {
  content: string;
  pageNumber: number;
  chunkIndex: number;
}

/**
 * Finds a natural place to end a chunk, searching backwards from `limit`.
 * Preference order: paragraph break, line break, sentence end, space.
 */
function findBreak(text: string, minEnd: number, limit: number): number {
  const window = text.slice(minEnd, limit);

  const candidates = [
    window.lastIndexOf("\n\n"),
    window.lastIndexOf("\n"),
    Math.max(
      window.lastIndexOf(". "),
      window.lastIndexOf("? "),
      window.lastIndexOf("! ")
    ),
    window.lastIndexOf(" "),
  ];

  for (let i = 0; i < candidates.length; i++) {
    if (candidates[i] > 0) {
      // Sentence candidates keep the punctuation; others cut at the separator.
      return minEnd + candidates[i] + (i === 2 ? 1 : 0);
    }
  }
  return limit;
}

export function createChunks(
  pages: ExtractedPage[],
  chunkSize = config.chunkSize,
  overlap = config.chunkOverlap
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const text = page.text.trim();
    if (!text) continue;

    let start = 0;

    while (start < text.length) {
      const hardEnd = Math.min(start + chunkSize, text.length);
      const end =
        hardEnd >= text.length
          ? text.length
          : findBreak(text, start + Math.floor(chunkSize * 0.5), hardEnd);

      const content = text.slice(start, end).trim();

      if (content.length >= config.minChunkLength) {
        chunks.push({ content, pageNumber: page.pageNumber, chunkIndex });
        chunkIndex++;
      }

      if (end >= text.length) break;

      // Step back for overlap, then move forward to a word boundary.
      let nextStart = Math.max(end - overlap, start + 1);
      const space = text.indexOf(" ", nextStart);
      if (space !== -1 && space < end) nextStart = space + 1;
      start = nextStart;
    }
  }

  return chunks;
}
