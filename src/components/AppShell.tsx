"use client";

import { useCallback, useEffect, useState } from "react";

import ChatPanel from "./ChatPanel";
import DocumentPanel from "./DocumentPanel";
import { errorFrom, readJson } from "@/lib/client";
import type { DocumentInfo } from "@/types";

export default function AppShell() {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scope, setScope] = useState("all");

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/documents", { cache: "no-store" });
      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorFrom(response, data, "Could not load documents"));
      }

      const list: DocumentInfo[] = Array.isArray(data.documents)
        ? data.documents
        : [];

      setDocuments(list);
      setScope((current) =>
        current === "all" || list.some((doc) => doc.id === current)
          ? current
          : "all"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  return (
    <main className="layout">
      <DocumentPanel
        documents={documents}
        loading={loading}
        error={error}
        onReload={loadDocuments}
      />
      <ChatPanel
        documents={documents}
        scope={scope}
        onScopeChange={setScope}
        hasDocuments={documents.length > 0}
      />
    </main>
  );
}
