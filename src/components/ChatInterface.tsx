
"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  Bot,
  User,
  Send,
  Sparkles,
  MessageSquare,
  BookOpen,
  CornerDownLeft,
  LoaderCircle,
} from "lucide-react";

import SourceReferences from "./SourceReferences";

interface Source {
  chunkId: number;
  documentId: string;
  documentName: string;
  pageNumber: number;
  similarity: number;
  content?: string;
}

interface Message {
  role: "user" | "model";
  content: string;
  sources?: Source[];
}

const suggestions = [
  "Summarize my documents",
  "What are the key findings?",
  "Explain the main concepts",
];

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function sendMessage(
    event?: FormEvent<HTMLFormElement>
  ) {
    event?.preventDefault();

    const currentQuestion = question.trim();

    if (!currentQuestion || loading) return;

    if (currentQuestion.length > 2000) {
      setError("Your question is too long.");
      return;
    }

    const previousMessages = messages;

    const updatedMessages: Message[] = [
      ...previousMessages,
      {
        role: "user",
        content: currentQuestion,
      },
    ];

    setMessages(updatedMessages);
    setQuestion("");
    setLoading(true);
    setError("");

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      const history = previousMessages.slice(-8).map(
        (message) => ({
          role: message.role,
          content: message.content,
        })
      );

      const response = await fetch("/api/chat", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          question: currentQuestion,
          history,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to generate an answer."
        );
      }

      setMessages((current) => [
        ...current,
        {
          role: "model",
          content: result.answer,
          sources: result.sources,
        },
      ]);

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );

    } finally {
      setLoading(false);
    }
  }

  function handleSuggestion(text: string) {
    setQuestion(text);
    textareaRef.current?.focus();
  }

  return (
    <div className="flex h-full min-h-162.5 flex-col">

      {/* CHAT TOP BAR */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">

        <div className="flex items-center gap-3">

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Bot size={19} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Document Assistant
            </h3>

            <p className="text-[11px] text-slate-400">
              Powered by Gemini AI
            </p>
          </div>

        </div>

        <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

          <span className="text-[10px] font-semibold text-emerald-700">
            Ready
          </span>
        </div>

      </div>

      {/* MESSAGE AREA */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-7">

        {/* EMPTY STATE */}
        {messages.length === 0 && (
          <div className="flex min-h-120 flex-col items-center justify-center text-center">

            <div className="relative mb-6">

              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-indigo-100 to-violet-100 text-indigo-600 shadow-sm">
                <Sparkles size={34} />
              </div>

              <div className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-xl border border-white bg-white text-violet-500 shadow-sm">
                <MessageSquare size={16} />
              </div>

            </div>

            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              What would you like to know?
            </h2>

            <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
              Ask questions about your uploaded documents.
              I'll search your knowledge base and generate
              answers grounded in your content.
            </p>

            <div className="mt-8 w-full max-w-lg space-y-3">

              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Try asking
              </p>

              <div className="grid gap-2 sm:grid-cols-1">

                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => handleSuggestion(suggestion)}
                    className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
                  >
                    <span>{suggestion}</span>

                    <CornerDownLeft
                      size={14}
                      className="text-slate-300 transition group-hover:text-indigo-500"
                    />

                  </button>
                ))}

              </div>

            </div>

          </div>
        )}

        {/* CONVERSATION */}
        <div className="mx-auto max-w-3xl space-y-7">

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 sm:gap-4 ${
                message.role === "user"
                  ? "flex-row-reverse"
                  : "flex-row"
              }`}
            >

              {/* AVATAR */}
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  message.role === "user"
                    ? "bg-slate-100 text-slate-600"
                    : "bg-indigo-600 text-white shadow-md shadow-indigo-100"
                }`}
              >
                {message.role === "user" ? (
                  <User size={18} />
                ) : (
                  <Sparkles size={18} />
                )}
              </div>

              {/* MESSAGE */}
              <div
                className={`min-w-0 max-w-[88%] ${
                  message.role === "user"
                    ? "flex flex-col items-end"
                    : "flex-1"
                }`}
              >

                <p className="mb-2 text-[11px] font-bold text-slate-400">
                  {message.role === "user"
                    ? "You"
                    : "KnowledgeBase AI"}
                </p>

                <div
                  className={`min-w-0 overflow-x-auto rounded-2xl px-4 py-3.5 text-sm leading-7 ${
                    message.role === "user"
                      ? "rounded-tr-sm bg-indigo-600 text-white"
                      : "rounded-tl-sm border border-slate-100 bg-slate-50 text-slate-700"
                  }`}
                >
                  {message.role === "user" ? (
                      <p className="whitespace-pre-wrap wrap-break-words">
                        {message.content}
                      </p>
                    ) : (
                    <div className="
                        markdown-content
                        wrap-break-word
                        text-sm
                        leading-7
                        text-slate-700

                        [&_h1]:mb-3
                        [&_h1]:mt-5
                        [&_h1]:text-2xl
                        [&_h1]:font-bold
                        [&_h1]:text-slate-900

                        [&_h2]:mb-3
                        [&_h2]:mt-5
                        [&_h2]:text-xl
                        [&_h2]:font-bold
                        [&_h2]:text-slate-900

                        [&_h3]:mb-2
                        [&_h3]:mt-4
                        [&_h3]:text-base
                        [&_h3]:font-bold
                        [&_h3]:text-slate-900

                        [&_p]:mb-3
                        [&_strong]:font-bold
                        [&_strong]:text-slate-900

                        [&_ul]:mb-4
                        [&_ul]:list-disc
                        [&_ul]:space-y-1
                        [&_ul]:pl-6

                        [&_ol]:mb-4
                        [&_ol]:list-decimal
                        [&_ol]:space-y-1
                        [&_ol]:pl-6

                        [&_li]:pl-1

                        [&_blockquote]:my-4
                        [&_blockquote]:border-l-4
                        [&_blockquote]:border-indigo-400
                        [&_blockquote]:bg-indigo-50
                        [&_blockquote]:px-4
                        [&_blockquote]:py-2
                        [&_blockquote]:text-slate-600

                        [&_table]:my-4
                        [&_table]:w-full
                        [&_table]:border-collapse
                        [&_table]:text-left
                        [&_th]:border
                        [&_th]:border-slate-200
                        [&_th]:bg-slate-100
                        [&_th]:px-3
                        [&_th]:py-2
                        [&_th]:font-bold
                        [&_th]:wrap-break-word

                        [&_td]:border
                        [&_td]:border-slate-200
                        [&_td]:px-3
                        [&_td]:py-2
                        [&_td]:wrap-break-word

                        [&_pre]:my-4
                        [&_pre]:overflow-x-auto
                        [&_pre]:rounded-xl
                        [&_pre]:bg-slate-900
                        [&_pre]:p-4
                        [&_pre]:text-sm
                        [&_pre]:text-slate-100

                        [&_code]:rounded
                        [&_code]:bg-indigo-50
                        [&_code]:px-1
                        [&_code]:py-0.5
                        [&_code]:font-mono
                        [&_code]:text-indigo-700

                        [&_pre_code]:bg-transparent
                        [&_pre_code]:p-0
                        [&_pre_code]:text-slate-100

                        [&_a]:font-medium
                        [&_a]:text-indigo-600
                        [&_a]:underline

                        [&_hr]:my-5
                        [&_hr]:border-slate-200
                    ">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                        </ReactMarkdown>
                    </div>
                    )}
                </div>

                {message.role === "model" &&
                  message.sources &&
                  message.sources.length > 0 && (
                    <div className="mt-3 w-full">
                      <SourceReferences
                        sources={message.sources}
                      />
                    </div>
                  )}

              </div>

            </div>
          ))}

          {/* LOADING */}
          {loading && (
            <div className="flex gap-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Sparkles size={17} />
              </div>

              <div>

                <p className="mb-2 text-[11px] font-bold text-slate-400">
                  KnowledgeBase AI
                </p>

                <div className="flex items-center gap-3 rounded-2xl rounded-tl-sm border border-slate-100 bg-slate-50 px-4 py-3.5">

                  <LoaderCircle
                    size={16}
                    className="animate-spin text-indigo-600"
                  />

                  <span className="text-xs text-slate-500">
                    Searching documents and generating an answer...
                  </span>

                </div>

              </div>

            </div>
          )}

          <div ref={messagesEndRef} />

        </div>

      </div>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="mx-4 mb-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700 sm:mx-7"
        >
          {error}
        </div>
      )}

      {/* INPUT AREA */}
      <div className="border-t border-slate-100 bg-white p-4 sm:px-7 sm:py-5">

        <form
          onSubmit={sendMessage}
          className="mx-auto max-w-3xl"
        >

          <div className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-indigo-300 focus-within:bg-white focus-within:shadow-lg focus-within:shadow-indigo-50">

            <textarea
              ref={textareaRef}
              value={question}
              onChange={(event) => {
                setQuestion(event.target.value);
                setError("");

                event.target.style.height = "auto";

                event.target.style.height =
                  `${Math.min(event.target.scrollHeight, 140)}px`;
              }}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
              maxLength={2000}
              rows={1}
              placeholder="Ask anything about your documents..."
              disabled={loading}
              className="max-h-35 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
              aria-label="Send message"
            >
              <Send size={18} />
            </button>

          </div>

          <div className="mt-3 flex items-center justify-between px-1">

            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <BookOpen size={12} />
              <span>Answers based on your uploaded documents</span>
            </div>

            <span className="text-[10px] text-slate-400">
              {question.length}/2000
            </span>

          </div>

        </form>

      </div>

    </div>
  );
}
