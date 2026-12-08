
"use client";

import { useEffect, useState } from "react";

import {
  FileText,
  FileCheck2,
  LoaderCircle,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

interface Document {
  id: string;
  name: string;
  total_pages: number;
}

export default function DocumentList() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDocuments() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/documents", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Failed to load documents."
        );
      }

      setDocuments(
        Array.isArray(result.documents)
          ? result.documents
          : []
      );

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to load documents."
      );

    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDocuments();
  }, []);

  return (
    <div className="space-y-4">

      <div className="flex items-center justify-between">

        <h3 className="text-sm font-bold text-slate-800">
          Your library
        </h3>

        <button
          onClick={() => void loadDocuments()}
          disabled={loading}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-50"
          title="Refresh documents"
          aria-label="Refresh documents"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
        </button>

      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">
          Uploaded documents
        </span>

        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-600">
          {documents.length} files
        </span>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-400">
          <LoaderCircle size={16} className="animate-spin" />
          Loading documents...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3">

          <div className="flex items-start gap-2 text-xs text-red-600">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>

          <button
            onClick={() => void loadDocuments()}
            className="mt-2 text-xs font-semibold text-red-700 underline"
          >
            Try again
          </button>

        </div>
      )}

      {!loading && !error && documents.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">

          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
            <FileText size={21} />
          </div>

          <p className="text-sm font-semibold text-slate-600">
            No documents yet
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Your uploaded PDFs will appear here.
          </p>

        </div>
      )}

      {!loading && !error && documents.length > 0 && (
        <div className="space-y-2">

          {documents.map((document) => (
            <div
              key={document.id}
              className="group flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 transition hover:border-indigo-200 hover:bg-indigo-50/30"
            >

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500">
                <FileText size={19} />
              </div>

              <div className="min-w-0 flex-1">

                <p
                  title={document.name}
                  className="truncate text-xs font-semibold text-slate-700"
                >
                  {document.name}
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  {document.total_pages} pages
                </p>

              </div>

              <FileCheck2
                size={17}
                className="shrink-0 text-emerald-500"
              />

            </div>
          ))}

        </div>
      )}

    </div>
  );
}
