import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyse } from "@/lib/pipeline";
import { allowed } from "@/lib/rateLimit";
export const runtime = "nodejs";
export const maxDuration = 30;
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!allowed(ip))
    return NextResponse.json(
      { message: "Please wait a minute before analysing another request." },
      { status: 429 },
    );
  try {
    const { text } = z.object({ text: z.string() }).parse(await req.json());
    return NextResponse.json(await analyse(text));
  } catch (e) {
    return NextResponse.json(
      { message: e instanceof Error ? e.message : "Invalid request" },
      { status: 400 },
    );
  }
}
