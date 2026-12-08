
import pdf from "pdf-parse/lib/pdf-parse.js";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export async function extractPDF(
  buffer: Buffer
): Promise<ExtractedPage[]> {

  const pages: ExtractedPage[] = [];

  const result = await (pdf as any)(buffer, {
    pagerender: async (pageData: any) => {

      const textContent =
        await pageData.getTextContent();

      const pageText = textContent.items
        .map((item: any) => item.str || "")
        .join(" ");

      pages.push({
        pageNumber: pageData.pageNumber,
        text: pageText,
      });

      return pageText;
    },
  });

  if (!result.text.trim()) {
    throw new Error(
      "No extractable text found in PDF"
    );
  }

  return pages.sort(
    (a, b) => a.pageNumber - b.pageNumber
  );
}
