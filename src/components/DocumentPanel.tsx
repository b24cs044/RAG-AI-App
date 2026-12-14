"use client";

import { useRef, useState } from "react";

import { errorFrom, readJson } from "@/lib/client";
import type { DocumentInfo } from "@/types";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = [".pdf", ".txt", ".md"];

interface Props {
  documents: DocumentInfo[];
  loading: boolean;
  error: string;
  onReload: () => Promise<void> | void;
}

export default function DocumentPanel({
  documents,
  loading,
  error,
  onReload,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");

  async function upload(file: File) {
    setUploadError("");

    const lower = file.name.toLowerCase();
    if (!ALLOWED.some((ext) => lower.endsWith(ext))) {
      setUploadError("Only PDF, TXT and MD files are supported.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError("The file is too large. The limit is 4 MB.");
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/upload", { method: "POST", body });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorFrom(response, data, "Upload failed"));
      }

      await onReload();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove(id: string) {
    setDeleteError("");
    setDeletingId(id);
    try {
      const response = await fetch(`/api/documents?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorFrom(response, data, "Delete failed"));
      }

      await onReload();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  }

  return (
    <aside className="panel docs">
      <div className="panel-head">
        <h2>Documents</h2>
        <button className="link" onClick={() => onReload()} disabled={loading}>
          Refresh
        </button>
      </div>

      <div
        className={`dropzone${dragging ? " dragging" : ""}${uploading ? " busy" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file && !uploading) upload(file);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
          }}
        />
        {uploading ? (
          <p>Processing the file. This can take up to a minute.</p>
        ) : (
          <>
            <button
              className="secondary"
              onClick={() => inputRef.current?.click()}
            >
              Choose a file
            </button>
            <p>or drop a PDF, TXT or MD file here (up to 4 MB)</p>
            <p className="hint">
              Your uploads are private to this browser and can be deleted at any
              time.
            </p>
          </>
        )}
      </div>

      {uploadError && <p className="alert">{uploadError}</p>}
      {deleteError && <p className="alert">{deleteError}</p>}
      {error && <p className="alert">{error}</p>}

      {loading && documents.length === 0 ? (
        <p className="muted">Loading documents...</p>
      ) : documents.length === 0 && !error ? (
        <p className="muted">No documents yet. Upload one to get started.</p>
      ) : (
        <ul className="doclist">
          {documents.map((doc) => (
            <li key={doc.id}>
              <div className="docinfo">
                <span className="docname" title={doc.name}>
                  {doc.name}
                </span>
                <span className="meta">
                  <span className={`badge ${doc.owned ? "yours" : "shared"}`}>
                    {doc.owned ? "Yours" : "Shared"}
                  </span>
                  {doc.totalPages} {doc.totalPages === 1 ? "page" : "pages"}
                </span>
              </div>

              {doc.owned &&
                (confirmId === doc.id ? (
                  <div className="confirm">
                    <button
                      className="danger"
                      disabled={deletingId === doc.id}
                      onClick={() => remove(doc.id)}
                    >
                      {deletingId === doc.id ? "Deleting..." : "Delete"}
                    </button>
                    <button
                      className="link"
                      disabled={deletingId === doc.id}
                      onClick={() => setConfirmId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button className="link" onClick={() => setConfirmId(doc.id)}>
                    Remove
                  </button>
                ))}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
