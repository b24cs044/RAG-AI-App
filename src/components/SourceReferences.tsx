
"use client";

import { useState } from "react";

import {
  FileText,
  ChevronDown,
  ChevronUp,
  BookOpen,
  ExternalLink,
} from "lucide-react";

interface Source {
  chunkId: number;
  documentId: string;
  documentName: string;
  pageNumber: number;
  similarity: number;
  content?: string;
}

interface Props {
  sources: Source[];
}

export default function SourceReferences({
  sources,
}: Props) {
  const [expanded, setExpanded] = useState<number[]>([]);

  if (!sources || sources.length === 0) {
    return null;
  }

  function toggleSource(id: number) {
    setExpanded((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  return (
    <div className="mt-4 space-y-3">

      <div className="flex items-center gap-2">

        <BookOpen size={15} className="text-indigo-600" />

        <h3 className="text-xs font-bold text-slate-700">
          Sources used
        </h3>

        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
          {sources.length}
        </span>

      </div>

      <div className="grid gap-2">

        {sources.map((source, index) => {
          const isExpanded = expanded.includes(
            source.chunkId
          );

          const similarity = Number.isFinite(source.similarity)
            ? `${(source.similarity * 100).toFixed(1)}%`
            : "N/A";

          return (
            <div
              key={source.chunkId}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-indigo-200"
            >

              <button
                type="button"
                onClick={() =>
                  toggleSource(source.chunkId)
                }
                aria-expanded={isExpanded}
                className="flex w-full items-center justify-between gap-3 p-3 text-left"
              >

                <div className="flex min-w-0 items-center gap-3">

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500">
                    <FileText size={17} />
                  </div>

                  <div className="min-w-0">

                    <p className="truncate text-xs font-semibold text-slate-700">
                      {source.documentName}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Page {source.pageNumber} · Source {index + 1}
                    </p>

                  </div>

                </div>

                <div className="flex shrink-0 items-center gap-3">

                  <span className="hidden rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 sm:inline">
                    {similarity} match
                  </span>

                  {isExpanded ? (
                    <ChevronUp
                      size={17}
                      className="text-slate-400"
                    />
                  ) : (
                    <ChevronDown
                      size={17}
                      className="text-slate-400"
                    />
                  )}

                </div>

              </button>

              {isExpanded && (
                <div className="border-t border-slate-100 bg-slate-50 p-4">

                  <div className="mb-3 flex items-center justify-between">

                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Retrieved passage
                    </p>

                    <span className="text-[10px] text-slate-400">
                      Similarity: {similarity}
                    </span>

                  </div>

                  <p className="whitespace-pre-wrap wrap-break-word text-xs leading-6 text-slate-600">
                    {source.content ||
                      "Source passage unavailable."}
                  </p>

                  <div className="mt-3 flex items-center gap-1 text-[10px] font-medium text-indigo-600">
                    <ExternalLink size={11} />
                    <span>
                      {source.documentName} · Page {source.pageNumber}
                    </span>
                  </div>

                </div>
              )}

            </div>
          );
        })}

      </div>

    </div>
  );
}
