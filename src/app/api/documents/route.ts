import { NextRequest, NextResponse } from "next/server";

import { getSupabase } from "@/lib/supabase";
import { describeError, AppError } from "@/lib/errors";
import { getVisitor, isUuid, withVisitorCookie } from "@/lib/visitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lists shared documents plus the documents uploaded from this browser. */
export async function GET(req: NextRequest) {
  const visitor = getVisitor(req);

  try {
    const { data, error } = await getSupabase()
      .from("documents")
      .select("id, name, file_type, total_pages, owner_id, created_at")
      .or(`owner_id.is.null,owner_id.eq.${visitor.id}`)
      .order("created_at", { ascending: false });

    if (error) throw new Error(`Listing documents failed: ${error.message}`);

    const documents = (data ?? []).map((doc) => ({
      id: doc.id,
      name: doc.name,
      fileType: doc.file_type,
      totalPages: doc.total_pages,
      createdAt: doc.created_at,
      owned: doc.owner_id === visitor.id,
    }));

    return withVisitorCookie(NextResponse.json({ documents }), visitor);
  } catch (error) {
    const { status, message } = describeError(error, "documents:list");
    return withVisitorCookie(NextResponse.json({ error: message }, { status }), visitor);
  }
}

/** Deletes one document. Only the browser that uploaded it can do this. */
export async function DELETE(req: NextRequest) {
  const visitor = getVisitor(req);

  try {
    const id = req.nextUrl.searchParams.get("id");

    if (!isUuid(id)) {
      throw new AppError("Invalid document id.");
    }

    const { data, error } = await getSupabase()
      .from("documents")
      .delete()
      .eq("id", id)
      .eq("owner_id", visitor.id)
      .select("id");

    if (error) throw new Error(`Deleting document failed: ${error.message}`);

    if (!data || data.length === 0) {
      throw new AppError("Document not found, or you are not allowed to delete it.", 404);
    }

    return withVisitorCookie(NextResponse.json({ success: true }), visitor);
  } catch (error) {
    const { status, message } = describeError(error, "documents:delete");
    return withVisitorCookie(NextResponse.json({ error: message }, { status }), visitor);
  }
}
