
"use client";

import { useState } from "react";
import {
  BrainCircuit,
  FileText,
  ShieldCheck,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import DocumentUpload from "../components/DocumentUpload";
import DocumentList from "../components/DocumentList";
import ChatInterface from "../components/ChatInterface";

export default function Home() {
  const [documentsVersion, setDocumentsVersion] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  function handleUploaded() {
    setDocumentsVersion((current) => current + 1);
  }

  return (
    <main className="min-h-screen bg-[#f8f9fc] text-slate-800">

      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">

        <div className="flex h-18 items-center justify-between px-4 sm:px-6 lg:px-8">

          <div className="flex items-center gap-3">

            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
              aria-label="Toggle document sidebar"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={21} />
              ) : (
                <PanelLeftOpen size={21} />
              )}
            </button>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-600 shadow-lg shadow-indigo-200">
              <BrainCircuit size={23} className="text-white" />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                KnowledgeBase <span className="text-indigo-600">AI</span>
              </h1>

              <p className="hidden text-[11px] font-medium tracking-wide text-slate-400 sm:block">
                DOCUMENT INTELLIGENCE
              </p>
            </div>

          </div>

          <div className="flex items-center gap-3">

            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-emerald-700">
                System ready
              </span>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Sparkles size={18} />
            </div>

          </div>

        </div>

      </header>

      {/* DASHBOARD */}
      <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-[1600px]">

        {/* SIDEBAR */}
        {sidebarOpen && (
          <aside className="fixed inset-y-18 left-0 z-20 flex w-77.5 flex-col border-r border-slate-200 bg-white lg:sticky lg:top-18 lg:h-[calc(100vh-72px)]">

            <div className="flex-1 space-y-7 overflow-y-auto p-5">

              {/* SIDEBAR HEADING */}
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                  Workspace
                </p>

                <h2 className="mt-2 text-lg font-bold text-slate-900">
                  Your Documents
                </h2>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Upload PDFs and build your personal knowledge base.
                </p>
              </div>

              {/* UPLOAD */}
              <DocumentUpload onUploaded={handleUploaded} />

              {/* DIVIDER */}
              <div className="border-t border-slate-100" />

              {/* DOCUMENT LIST */}
              <DocumentList key={documentsVersion} />

            </div>

            {/* SIDEBAR FOOTER */}
            <div className="border-t border-slate-100 p-4">

              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">

                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Private workspace
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Your documents, your answers
                  </p>
                </div>

              </div>

            </div>

          </aside>
        )}

        {/* MAIN CHAT AREA */}
        <section className="flex min-w-0 flex-1 flex-col p-4 sm:p-6 lg:p-8">

          {/* CHAT HEADER */}
          <div className="mb-5 flex items-center justify-between gap-3">

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-white text-indigo-600 shadow-sm">
                <Sparkles size={21} />
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  AI Assistant
                </h2>

                <p className="text-xs text-slate-500">
                  Ask questions about your documents
                </p>
              </div>

            </div>

            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 sm:flex">
              <FileText size={14} className="text-indigo-500" />

              <span className="text-xs font-medium text-slate-600">
                Gemini AI
              </span>

            </div>

          </div>

          {/* CHAT CARD */}
          <div className="flex min-h-162.5 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <ChatInterface />

          </div>

          <p className="mt-4 text-center text-[11px] text-slate-400">
            KnowledgeBase AI can make mistakes. Verify important information against your original documents.
          </p>

        </section>

      </div>

    </main>
  );
}
