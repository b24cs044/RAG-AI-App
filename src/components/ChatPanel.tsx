"use client";

import { useEffect, useRef, useState } from "react";

import SourceList from "./SourceList";
import { errorFrom, readJson } from "@/lib/client";
import type { DocumentInfo, Message } from "@/types";

interface Props {
  documents: DocumentInfo[];
  scope: string;
  onScopeChange: (value: string) => void;
  hasDocuments: boolean;
}

export default function ChatPanel({
  documents,
  scope,
  onScopeChange,
  hasDocuments,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, error]);

  async function send() {
    const question = input.trim();
    if (!question || loading) return;

    const history = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((current) => [...current, { role: "user", content: question }]);
    setInput("");
    setError("");
    setLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 70_000);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          history,
          documentId: scope === "all" ? null : scope,
        }),
        signal: controller.signal,
      });

      const data = await readJson(response);

      if (!response.ok) {
        throw new Error(errorFrom(response, data, "Could not get an answer"));
      }

      setMessages((current) => [
        ...current,
        {
          role: "model",
          content: data.answer,
          sources: data.sources,
          found: data.found,
        },
      ]);
    } catch (err) {
      // Take the question back out of the thread and into the input box so
      // the visitor can press Send again.
      setMessages((current) => current.slice(0, -1));
      setInput(question);
      setError(
        err instanceof DOMException && err.name === "AbortError"
          ? "The request took too long. Please try again."
          : err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }

  return (
    <section className="panel chat">
      <div className="panel-head">
        <h2>Chat</h2>
        <div className="scope">
          <label htmlFor="scope">Search in</label>
          <select
            id="scope"
            value={scope}
            onChange={(event) => onScopeChange(event.target.value)}
            disabled={!hasDocuments}
          >
            <option value="all">All documents</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name}
              </option>
            ))}
          </select>
        </div>
        {messages.length > 0 && (
          <button
            className="link"
            onClick={() => {
              setMessages([]);
              setError("");
            }}
            disabled={loading}
          >
            Clear chat
          </button>
        )}
      </div>

      <div className="thread" aria-live="polite">
        {messages.length === 0 && !loading && (
          <div className="empty">
            <p>
              {hasDocuments
                ? "Ask a question about your documents."
                : "Upload a document to start asking questions."}
            </p>
            <p className="hint">
              Answers only use text found in the documents. If the answer is not
              there, the assistant says so.
            </p>
          </div>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`bubble ${message.role}`}>
            <p
              className={
                message.role === "model" && message.found === false
                  ? "notfound"
                  : undefined
              }
            >
              {message.content}
            </p>
            {message.role === "model" && message.sources && (
              <SourceList sources={message.sources} />
            )}
          </div>
        ))}

        {loading && (
          <div className="bubble model loading" role="status">
            <span className="dots">
              <i />
              <i />
              <i />
            </span>
            Searching the documents and writing an answer
          </div>
        )}

        <div ref={endRef} />
      </div>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          placeholder="Type your question and press Enter"
          rows={2}
          maxLength={2000}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          {loading ? "Working..." : "Send"}
        </button>
      </form>
    </section>
  );
}
