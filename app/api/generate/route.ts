import { NextRequest, NextResponse } from "next/server";
import { readInput } from "@/lib/input";
import { overLimit } from "@/lib/limit";
import { findSimilarProjects, researchReady, type Source } from "@/lib/research";
import { writeKit, writerKey } from "@/lib/writer";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const parsed = readInput(await req.json().catch(() => null));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const key = writerKey(req.headers);
  if (!key) return NextResponse.json({ error: "Writing isn't switched on yet." }, { status: 503 });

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

  try {
    const kit = await writeKit(parsed.input, sources, key);
    return NextResponse.json({ ...kit, sources, research }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("write", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Couldn't write your launch kit. Please try again." }, { status: 502 });
  }
}
