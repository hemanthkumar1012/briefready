import { NextResponse } from "next/server";

/** Reports safe runtime health information without exposing credentials. */
export function GET() {
  return NextResponse.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
  });
}
