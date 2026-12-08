
import {
  gemini,
  GENERATION_MODEL,
} from "./gemini";

import {
  SYSTEM_PROMPT,
  FEW_SHOT_EXAMPLES,
  buildContext,
} from "./prompts";

import type { RetrievedChunk } from "./retrieval";

export interface ChatMessage {
  role: "user" | "model";
  content: string;
}

export async function generateAnswer(
  question: string,
  chunks: RetrievedChunk[],
  history: ChatMessage[] = []
) {

  if (chunks.length === 0) {

    return {
      answer:
        "I couldn't find this information in the uploaded documents.",
      sources: [],
    };
  }

  const context = buildContext(chunks);

  // Limit previous conversation history.
  const recentHistory = history.slice(-8);

  const historyContents = recentHistory.map(
    (message) => ({
      role: message.role,
      parts: [{ text: message.content }],
    })
  );

  const latestPrompt = `
${FEW_SHOT_EXAMPLES}

RETRIEVED DOCUMENT CONTEXT:

${context}

USER QUESTION:

${question}

Answer using only the retrieved context.
Cite the relevant source and page.
`;

  const response = await gemini.models.generateContent({

    model: GENERATION_MODEL,

    contents: [
      ...historyContents,
      {
        role: "user",
        parts: [{ text: latestPrompt }],
      },
    ],

    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 0.2,
    },
  });

  const answer = response.text?.trim();

  if (!answer) {
    throw new Error("Gemini returned an empty answer");
  }

  // Source records are generated from retrieval,
  // not invented by the LLM.
  const sources = chunks.map((chunk) => ({
    chunkId: chunk.id,
    documentId: chunk.document_id,
    documentName: chunk.document_name,
    pageNumber: chunk.page_number,
    similarity: chunk.similarity,
    content: chunk.content,
  }));

  return {
    answer,
    sources,
  };
}
