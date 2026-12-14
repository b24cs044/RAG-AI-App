# KnowledgeBase AI

A RAG chat app: ask questions about a document set and get answers grounded in
retrieved passages, with document and page citations.

Stack: Next.js (App Router), Supabase Postgres with pgvector, Google Gemini.

See SETUP_GUIDE.txt for the full step-by-step setup, deployment and
troubleshooting. Short version:

1. Run supabase/schema.sql in the Supabase SQL Editor.
2. Copy .env.example to .env.local and fill in the three values.
3. Put your documents in seed-docs/ and run `npm run seed`.
4. `npm run dev`, then deploy to Vercel with the same three environment variables.
