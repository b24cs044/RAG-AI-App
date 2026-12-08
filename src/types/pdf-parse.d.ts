
declare module "pdf-parse/lib/pdf-parse.js" {
  interface PDFPage {
    pageNumber: number;
    text: string;
  }

  interface PDFData {
    numpages: number;
    numrender: number;
    info: Record<string, unknown>;
    metadata: unknown;
    version: string;
    text: string;
  }

  function pdf(
    dataBuffer: Buffer
  ): Promise<PDFData>;

  export default pdf;
}
