import { extractText, getDocumentProxy } from "unpdf";
import { config } from "./config";
import { AppError } from "./errors";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export type FileKind = "pdf" | "txt" | "md";

export function detectKind(filename: string): FileKind | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".txt")) return "txt";
  if (lower.endsWith(".md")) return "md";
  return null;
}

export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractPdf(
  buffer: Buffer,
  maxPages: number
): Promise<ExtractedPage[]> {
  if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new AppError("This file is not a valid PDF.");
  }

  let pdf;
  try {
    pdf = await getDocumentProxy(new Uint8Array(buffer));
  } catch {
    throw new AppError("This PDF could not be read. It may be damaged or password protected.");
  }

  if (pdf.numPages > maxPages) {
    throw new AppError(`This PDF has ${pdf.numPages} pages. The limit is ${maxPages} pages.`);
  }

  const { text } = await extractText(pdf, { mergePages: false });

  return text
    .map((pageText, index) => ({
      pageNumber: index + 1,
      text: cleanText(pageText),
    }))
    .filter((page) => page.text.length > 0);
}

/** Plain text has no pages, so it is split into sections of similar size. */
function extractPlainText(buffer: Buffer): ExtractedPage[] {
  const text = cleanText(buffer.toString("utf8"));
  if (!text) return [];

  const paragraphs = text.split(/\n{2,}/);
  const pages: ExtractedPage[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if (current && current.length + paragraph.length > config.textPageSize) {
      pages.push({ pageNumber: pages.length + 1, text: current.trim() });
      current = "";
    }
    current += (current ? "\n\n" : "") + paragraph;
  }
  if (current.trim()) {
    pages.push({ pageNumber: pages.length + 1, text: current.trim() });
  }
  return pages;
}

export async function extractPages(
  buffer: Buffer,
  kind: FileKind,
  maxPages: number
): Promise<ExtractedPage[]> {
  const pages =
    kind === "pdf" ? await extractPdf(buffer, maxPages) : extractPlainText(buffer);

  if (pages.length === 0) {
    throw new AppError(
      "No readable text was found. Scanned or image-only PDFs are not supported."
    );
  }
  if (pages.length > maxPages) {
    throw new AppError(`This file has ${pages.length} sections. The limit is ${maxPages}.`);
  }
  return pages;
}
