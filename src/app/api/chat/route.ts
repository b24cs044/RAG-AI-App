
import { NextRequest, NextResponse } from "next/server";

import { retrieveDocuments } from "../../../lib/retrieval";
import { generateAnswer } from "../../../lib/generation";

export const maxDuration = 60;

export async function POST(req: NextRequest) {

  try {

    const body = await req.json();

    const {
      question,
      history = [],
      documentId,
    } = body;

    if (
      typeof question !== "string" ||
      !question.trim()
    ) {
      return NextResponse.json(
        { error: "Please enter a question" },
        { status: 400 }
      );
    }

    if (question.length > 2000) {
      return NextResponse.json(
        { error: "Question is too long" },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(history) ||
      history.length > 20 ||
      history.some(
        (m: any) =>
          !m ||
          !["user", "model"].includes(m.role) ||
          typeof m.content !== "string" ||
          m.content.length > 4000
      )
    ) {
      return NextResponse.json(
        { error: "Invalid conversation history" },
        { status: 400 }
      );
    }

    const chunks = await retrieveDocuments(
      question.trim(),
      documentId
    );

    const answer = await generateAnswer(
      question.trim(),
      chunks,
      history.slice(-8)
    );

    return NextResponse.json({
      success: true,
      answer: answer.answer,
      sources: answer.sources,
    });

  } catch (error) {

    console.error("Chat API error:", error);

    return NextResponse.json(
      {
        error:
          "Unable to process your question. Please try again.",
      },
      { status: 500 }
    );
  }
}
