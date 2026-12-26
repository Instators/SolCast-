import assert from "node:assert/strict";
import { test } from "node:test";
import { readInput } from "../lib/input.ts";
import { overLimit } from "../lib/limit.ts";
import { toSources } from "../lib/research.ts";
import { parseKit, writerKey } from "../lib/writer.ts";

const project = { projectName: "Tidepool", description: "A savings app for people paid in USDC.", strategy: "", apy: "" };

test("input: trims good input and rejects bad input", () => {
  assert.deepEqual(readInput({ ...project, projectName: "  Tidepool " }), { input: project });
  for (const bad of [null, [], {}, { ...project, description: "short" }, { ...project, apy: "lots" }, { ...project, projectName: "x".repeat(61) }]) {
    assert.ok("error" in readInput(bad));
  }
});

test("sources: drops unsafe links and repeated sites", () => {
  const sources = toSources({
    results: [
      { title: "A", url: "https://www.a.example/one", publishedDate: "2026-11-02T00:00:00.000Z", highlights: ["Saves  USDC.", 4] },
      { title: "A again", url: "https://a.example/two" },
      { title: "Bad", url: "javascript:alert(1)" },
      { title: "", url: "https://b.example/", publishedDate: "soon" },
      null,
    ],
  });
  assert.deepEqual(sources, [
    { title: "A", url: "https://www.a.example/one", site: "a.example", published: "2026-11-02", excerpt: "Saves USDC." },
    { title: "b.example", url: "https://b.example/", site: "b.example", published: null, excerpt: "" },
  ]);
  assert.deepEqual(toSources({}), []);
});

test("launch kit: reads fenced JSON and rejects incomplete replies", () => {
  const kit = { twitterThread: ["one", "two", "three"], launchPost: "post", oneLiner: "line", pitchSummary: "pitch" };
  assert.deepEqual(parseKit("```json\n" + JSON.stringify(kit) + "\n```"), kit);
  assert.throws(() => parseKit(JSON.stringify({ ...kit, launchPost: "" })));
  assert.throws(() => parseKit("Sorry, I can't."));
});

test("limits: stops one visitor, then the whole site", async () => {
  delete process.env.KV_REST_API_URL;
  process.env.VISITOR_HOURLY_LIMIT = "2";
  process.env.SITE_DAILY_LIMIT = "3";
  const visit = (ip: string) => overLimit(new Headers({ "x-real-ip": ip }));
  assert.equal(await visit("192.0.2.1"), null);
  assert.equal(await visit("192.0.2.1"), null);
  assert.match((await visit("192.0.2.1")) ?? "", /hour/);
  assert.equal(await visit("192.0.2.2"), null);
  assert.match((await visit("192.0.2.3")) ?? "", /today/);
});

test("writer key: the Vercel token only goes to Vercel's AI Gateway", () => {
  const saved = { ...process.env };
  const headers = new Headers({ "x-vercel-oidc-token": "token" });
  try {
    delete process.env.AI_API_KEY;
    delete process.env.VERCEL_OIDC_TOKEN;
    process.env.AI_MODEL = "model";
    process.env.AI_BASE_URL = "https://ai-gateway.vercel.sh/v1";
    assert.equal(writerKey(headers), "token");
    assert.equal(writerKey(new Headers()), null);
    for (const url of ["https://api.example.com/v1", "https://ai-gateway.vercel.sh.example.com/v1", "http://ai-gateway.vercel.sh/v1"]) {
      process.env.AI_BASE_URL = url;
      assert.equal(writerKey(headers), null);
    }
    process.env.AI_API_KEY = "key";
    assert.equal(writerKey(headers), "key");
  } finally {
    process.env = saved;
  }
});
