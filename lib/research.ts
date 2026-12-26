import type { ProjectInput } from "./input.ts";

export interface Source {
  title: string;
  url: string;
  site: string;
  published: string | null;
  excerpt: string;
}

export const researchReady = () => Boolean(process.env.EXA_API_KEY);

/** Keeps only results with a real web link, one per site, shortened for display. */
export function toSources(payload: unknown, limit = 5): Source[] {
  const results = (payload as { results?: unknown })?.results;
  if (!Array.isArray(results)) return [];
  const seen = new Set<string>();
  const sources: Source[] = [];
  for (const item of results) {
    if (!item || typeof item.url !== "string") continue;
    let url: URL;
    try {
      url = new URL(item.url);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    const site = url.hostname.replace(/^www\./, "");
    if (seen.has(site)) continue;
    seen.add(site);
    const day = typeof item.publishedDate === "string" ? item.publishedDate.slice(0, 10) : "";
    const highlights: unknown[] = Array.isArray(item.highlights) ? item.highlights : [];
    sources.push({
      title: (typeof item.title === "string" && item.title.trim() ? item.title.trim() : site).slice(0, 140),
      url: url.href,
      site,
      published: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null,
      excerpt: highlights.filter((h) => typeof h === "string").join(" ").replace(/(^|\s)#{1,6}(?=\s)/g, " ").replace(/\s+/g, " ").trim().slice(0, 320),
    });
    if (sources.length === limit) break;
  }
  return sources;
}

/** Finds projects similar to the one described, using Exa's search API. */
export async function findSimilarProjects(input: ProjectInput): Promise<Source[]> {
  const res = await fetch("https://api.exa.ai/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": process.env.EXA_API_KEY ?? "" },
    body: JSON.stringify({
      query: `Solana and crypto projects similar to this one: ${[input.description.slice(0, 400), input.strategy].filter(Boolean).join(". ")}`,
      type: "auto",
      numResults: 10,
      moderation: true,
      contents: { highlights: { maxCharacters: 400 } },
    }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`Exa answered ${res.status}`);
  return toSources(await res.json());
}
