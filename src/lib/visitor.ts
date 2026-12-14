import type { NextRequest, NextResponse } from "next/server";

/**
 * Each browser gets a random id stored in an httpOnly cookie. Uploaded
 * documents are owned by that id, so other visitors never see them.
 */
const COOKIE_NAME = "kb_visitor";
const ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface Visitor {
  id: string;
  isNew: boolean;
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && ID_PATTERN.test(value);
}

export function getVisitor(req: NextRequest): Visitor {
  const existing = req.cookies.get(COOKIE_NAME)?.value;
  if (isUuid(existing)) {
    return { id: existing, isNew: false };
  }
  return { id: crypto.randomUUID(), isNew: true };
}

export function withVisitorCookie<T extends NextResponse>(
  response: T,
  visitor: Visitor
): T {
  if (visitor.isNew) {
    response.cookies.set(COOKIE_NAME, visitor.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
