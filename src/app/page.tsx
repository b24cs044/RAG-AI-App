import AppShell from "@/components/AppShell";

export default function Home() {
  return (
    <div className="page">
      <header className="topbar">
        <h1>KnowledgeBase AI</h1>
        <p>
          Ask questions about the documents below. Every answer is built from
          retrieved passages and cites the document and page.
        </p>
      </header>
      <AppShell />
    </div>
  );
}
