import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { parseResults, refineQuery, extractContent, deepSearch, formatReport } from "../index.js";

const html = readFileSync(new URL("./fixtures/ddg-results.html", import.meta.url), "utf8");

test("parseResults extracts title, url, snippet from DDG HTML", () => {
  const results = parseResults(html);
  expect(results.length).toBe(2);
  expect(results[0].title).toBe("First Result Title");
  expect(results[0].url).toBe("https://example.com/first");
  expect(results[0].content).toBe("First result snippet text");
  expect(results[0].time).toEqual({});
});

test("parseResults returns empty array for challenge page", () => {
  const challenge = readFileSync(new URL("./fixtures/ddg-challenge.html", import.meta.url), "utf8");
  expect(parseResults(challenge)).toEqual([]);
});

test("refineQuery appends frequent new keywords", () => {
  const sources = [
    { title: "TypeScript guide for beginners", content: "typescript tutorial typescript patterns patterns" },
    { title: "Advanced TypeScript patterns", content: "typescript advanced advanced patterns" },
  ];
  expect(refineQuery("typescript", sources)).toBe("typescript patterns advanced");
});

test("refineQuery falls back to original query when no new words", () => {
  expect(refineQuery("typescript", [])).toBe("typescript");
});

test("extractContent strips tags and truncates", async () => {
  const fakeFetch = async () => ({
    ok: true,
    text: async () => "<html><script>bad()</script><main><h1>Hello</h1><p>World</p></main></html>",
  });
  const text = await extractContent("https://example.com", null, fakeFetch);
  expect(text).toContain("Hello");
  expect(text).not.toContain("bad()");
});

test("extractContent returns empty string on fetch failure", async () => {
  const fakeFetch = async () => { throw new Error("timeout"); };
  expect(await extractContent("https://example.com", null, fakeFetch)).toBe("");
});

test("deepSearch deduplicates URLs across iterations", async () => {
  let calls = 0;
  const fakeFetch = async () => {
    calls++;
    return { ok: true, text: async () => html };
  };
  const result = await deepSearch("typescript", { maxIterations: 3, maxSources: 10, fetchImpl: fakeFetch });
  const urls = result.sources.map(s => s.url);
  expect(new Set(urls).size).toBe(urls.length);
  expect(result.iterationsUsed).toBeLessThanOrEqual(3);
});

test("formatReport renders sources and stats as markdown", () => {
  const report = formatReport({
    query: "test",
    sources: [{ title: "A", url: "https://a.com", content: "body", domain: "a.com" }],
    iterationsUsed: 2,
    domainCount: 1,
  });
  expect(report).toContain("## [A](https://a.com)");
  expect(report).toContain("body");
  expect(report).toContain("iterations");
});
