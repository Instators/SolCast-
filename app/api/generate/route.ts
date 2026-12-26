import { NextRequest, NextResponse } from "next/server";
import { readInput } from "@/lib/input";
import { buildKit } from "@/lib/kit";
import { overLimit } from "@/lib/limit";
import { findSimilarProjects, researchReady, type Source } from "@/lib/research";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const parsed = readInput(await req.json().catch(() => null));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const limited = await overLimit(req.headers);
  if (limited) return NextResponse.json({ error: limited }, { status: 429 });

  let sources: Source[] = [];
  let research: "found" | "none" | "failed" | "off" = "off";
  if (researchReady()) {
    try {
      sources = await findSimilarProjects(parsed.input);
      research = sources.length ? "found" : "none";
    } catch (error) {
      console.error("research", error instanceof Error ? error.message : "unknown");
      research = "failed";
    }
  }

  return NextResponse.json({ ...buildKit(parsed.input), sources, research }, { headers: { "Cache-Control": "no-store" } });
}
