import { NextRequest, NextResponse } from "next/server";

import { config } from "@/lib/config";
import { AppError, describeError } from "@/lib/errors";
import { detectKind } from "@/lib/extract";
import { ingestDocument } from "@/lib/ingest";
import { getSupabase } from "@/lib/supabase";
import { getVisitor, withVisitorCookie } from "@/lib/visitor";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const visitor = getVisitor(req);

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new AppError("Please choose a file to upload.");
    }
    if (!detectKind(file.name)) {
      throw new AppError("Only PDF, TXT and MD files are supported.");
    }
    if (file.size === 0) {
      throw new AppError("This file is empty.");
    }
    if (file.size > config.maxUploadBytes) {
      const limitMb = config.maxUploadBytes / (1024 * 1024);
      throw new AppError(`The file is too large. The limit is ${limitMb} MB.`, 413);
    }

    const { count, error: countError } = await getSupabase()
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", visitor.id);

    if (countError) throw new Error(`Counting uploads failed: ${countError.message}`);

    if ((count ?? 0) >= config.maxUploadsPerVisitor) {
      throw new AppError(
        `You can keep up to ${config.maxUploadsPerVisitor} uploaded documents. Delete one to upload another.`,
        409
      );
    }

    const result = await ingestDocument({
      filename: file.name,
      buffer: Buffer.from(await file.arrayBuffer()),
      ownerId: visitor.id,
    });

    return withVisitorCookie(
      NextResponse.json({ success: true, ...result }),
      visitor
    );
  } catch (error) {
    const { status, message } = describeError(error, "upload");
    return withVisitorCookie(NextResponse.json({ error: message }, { status }), visitor);
  }
}
