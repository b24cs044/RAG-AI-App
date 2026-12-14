export interface DocumentInfo {
  id: string;
  name: string;
  fileType: string | null;
  totalPages: number;
  createdAt: string;
  owned: boolean;
}

export interface Source {
  chunkId: number;
  documentId: string;
  documentName: string;
  pageNumber: number;
  similarity: number;
  content: string;
}

export interface Message {
  role: "user" | "model";
  content: string;
  sources?: Source[];
  found?: boolean;
}
