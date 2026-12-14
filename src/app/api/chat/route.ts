import { NextRequest, NextResponse } from "next/server";

import { config } from "@/lib/config";
import { AppError, describeError } from "@/lib/errors";
import { generateAnswer, type ChatTurn } from "@/lib/generation";
import { buildSearchText, retrieveChunks } from "@/lib/retrieval";
import { getVisitor, isUuid, withVisitorCookie } from "@/lib/visitor";

export const runtime = "nodejs";
export const maxDuration = 60;

function parseHistory(value: unknown): ChatTurn[] {
  if (value === undefined || value === null) return [];

  if (!Array.isArray(value) || value.length > 20) {
    throw new AppError("Invalid conversation history.");
  }

  const turns: ChatTurn[] = value.map((item: any) => {
    if (
      !item ||
      (item.role !== "user" && item.role !== "model") ||
      typeof item.content !== "string" ||
      item.content.length > config.maxHistoryMessageLength
    ) {
      throw new AppError("Invalid conversation history.");
    }
    return { role: item.role, content: item.content };
  });

  return turns.slice(-config.maxHistoryMessages);
}

export async function POST(req: NextRequest) {
  const visitor = getVisitor(req);

  try {
    const body = await req.json().catch(() => null);

    const question =
      typeof body?.question === "string" ? body.question.trim() : "";

    if (!question) {
      throw new AppError("Please enter a question.");
    }
    if (question.length > config.maxQuestionLength) {
      throw new AppError("Your question is too long.");
    }

    const documentId = body?.documentId ?? null;
    if (documentId !== null && !isUuid(documentId)) {
      throw new AppError("Invalid document selection.");
    }

    const history = parseHistory(body?.history);

    const previousUserQuestion = [...history]
      .reverse()
      .find((turn) => turn.role === "user")?.content;

    const chunks = await retrieveChunks({
      searchText: buildSearchText(question, previousUserQuestion),
      visitorId: visitor.id,
      documentId,
    });

    const result = await generateAnswer(question, chunks, history);

    return withVisitorCookie(
      NextResponse.json({
        success: true,
        answer: result.answer,
        found: result.found,
        sources: result.sources,
      }),
      visitor
    );
  } catch (error) {
    const { status, message } = describeError(error, "chat");
    return withVisitorCookie(NextResponse.json({ error: message }, { status }), visitor);
  }
}
