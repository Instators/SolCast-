import assert from "node:assert/strict";
import { test } from "node:test";
import { readInput } from "../lib/input.ts";
import { buildKit, toPosts } from "../lib/kit.ts";
import { overLimit } from "../lib/limit.ts";
import { toSources } from "../lib/research.ts";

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
      { title: "A", url: "https://www.a.example/one", publishedDate: "2026-11-02T00:00:00.000Z", highlights: ["### Saves  USDC.", 4] },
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

test("launch kit: uses only what the builder wrote", () => {
  const kit = buildKit(project);
  assert.equal(kit.oneLiner, "Tidepool: A savings app for people paid in USDC.");
  assert.ok(kit.launchPost.includes(project.description));
  assert.doesNotMatch(JSON.stringify(kit), /APY|yield|How it works/i);
  const full = buildKit({ ...project, apy: "4.2", strategy: "Lending" });
  assert.match(full.pitchSummary, /How it works: Lending\. Stated APY: 4\.2%\./);
});

test("launch kit: every post fits and no words are lost", () => {
  const long = `${"word ".repeat(200)}end. ${"x".repeat(400)}`;
  const posts = toPosts(long);
  assert.ok(posts.every((post) => post.length <= 260));
  assert.equal(posts.join("").replace(/\s/g, ""), long.replace(/\s/g, ""));
  assert.ok(buildKit({ ...project, description: long }).oneLiner.length <= 140);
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
