import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { parseResults, refineQuery } from "../index.js";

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
