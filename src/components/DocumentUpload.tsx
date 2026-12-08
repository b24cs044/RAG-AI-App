
"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";

import {
  UploadCloud,
  FileUp,
  FileCheck2,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface Props {
  onUploaded: () => void;
}

export default function DocumentUpload({
  onUploaded,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function handleUpload(file?: File) {
    if (!file || loading) return;

    if (
      !file.name.toLowerCase().endsWith(".pdf") ||
      file.type !== "application/pdf"
    ) {
      setSuccess(false);
      setMessage("Please select a valid PDF document.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Document upload failed."
        );
      }

      setSuccess(true);

      setMessage(
        `Successfully processed! ${result.totalChunks} chunks created.`
      );

      onUploaded();

    } catch (error) {
      setSuccess(false);

      setMessage(
        error instanceof Error
          ? error.message
          : "Upload failed. Please try again."
      );

    } finally {
      setLoading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    void handleUpload(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer.files?.[0];
    void handleUpload(file);
  }

  return (
    <div className="space-y-3">

      <div>
        <h3 className="text-sm font-bold text-slate-800">
          Add documents
        </h3>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          Upload a PDF to start asking questions.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        disabled={loading}
        onChange={handleFileChange}
        className="hidden"
        id="pdf-upload"
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (!loading) {
            fileInputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={loading ? -1 : 0}
        aria-label="Upload PDF document"
        onKeyDown={(event) => {
          if (
            !loading &&
            (event.key === "Enter" || event.key === " ")
          ) {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
          dragging
            ? "border-indigo-500 bg-indigo-50"
            : "border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50"
        } ${loading ? "cursor-wait opacity-70" : ""}`}
      >

        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 transition group-hover:scale-105">
          {loading ? (
            <LoaderCircle size={25} className="animate-spin" />
          ) : (
            <UploadCloud size={25} />
          )}
        </div>

        <p className="text-sm font-semibold text-slate-700">
          {loading
            ? "Processing document..."
            : "Drop your PDF here"}
        </p>

        <p className="mt-1 text-xs text-slate-400">
          or click to browse files
        </p>

        <span className="mt-4 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-500">
          <FileUp size={13} className="mr-1 inline" />
          PDF FILES ONLY
        </span>

      </div>

      {loading && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-3">

          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
            <LoaderCircle size={15} className="animate-spin" />
            Generating embeddings and processing PDF...
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-indigo-100">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-indigo-500" />
          </div>

          <p className="mt-2 text-[10px] text-indigo-500">
            Please keep this page open.
          </p>

        </div>
      )}

      {message && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-5 ${
            success
              ? "border-emerald-100 bg-emerald-50 text-emerald-700"
              : "border-red-100 bg-red-50 text-red-700"
          }`}
        >
          {success ? (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
          )}

          <span>{message}</span>
        </div>
      )}

    </div>
  );
}
