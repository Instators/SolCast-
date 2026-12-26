import { createHash } from "node:crypto";

const HOUR = 3600;
const DAY = 86_400;
const memory = new Map<string, { count: number; resetAt: number }>();

const setting = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

function countInMemory(key: string, seconds: number) {
  const now = Date.now();
  if (memory.size > 5000) for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + seconds * 1000 });
    return 1;
  }
  return ++entry.count;
}

/** Counts in Upstash Redis when it is set up, so the limit holds across server instances. */
async function count(key: string, seconds: number) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (url && token) {
    try {
      const res = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([["INCR", key], ["EXPIRE", key, seconds, "NX"]]),
        signal: AbortSignal.timeout(2000),
      });
      const total = res.ok ? Number((await res.json())?.[0]?.result) : NaN;
      if (Number.isFinite(total)) return total;
    } catch {
      // Fall through to the in-memory count.
    }
  }
  return countInMemory(key, seconds);
}

/** Returns a message when the visitor, or the whole site, has used its allowance. */
export async function overLimit(headers: Headers): Promise<string | null> {
  const ip = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const visitor = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  if ((await count(`solcast:visitor:${visitor}`, HOUR)) > setting("VISITOR_HOURLY_LIMIT", 5)) {
    return "You've reached this hour's limit. Please try again later.";
  }
  if ((await count("solcast:all", DAY)) > setting("SITE_DAILY_LIMIT", 100)) {
    return "SolCast has reached today's limit. Please try again tomorrow.";
  }
  return null;
}
