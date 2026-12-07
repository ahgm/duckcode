# opencode-duckduckgo-websearch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ساخت پلاگین OpenCode v2 رایگان مبتنی بر DuckDuckGo با جستجوی عادی و deep search، و انتشار آن روی GitHub.

**Architecture:** تک فایل `index.js` بدون وابستگی npm. توابع خالص (parse، refine، format) قابل تست با fixture؛ توابع شبکهای (search، extractContent) با تزریق `fetch` قابل تست؛ `deepSearch` حلقه تکرار با dedup و confidence. پلاگین دو سطح عمومی دارد: provider به نام `duckduckgo` و tool به نام `web_deepsearch`.

**Tech Stack:** JavaScript (ESM)، Bun runtime و `bun test`، OpenCode v2 plugin API (`ctx.websearch.transform`, `ctx.tool.transform`).

**Spec:** `docs/superpowers/specs/2026-12-07-duckduckgo-websearch-design.md`

## Global Constraints

- صفر وابستگی npm در `dependencies` — فقط متادیتا در `package.json`
- تمام کد اجرایی در `index.js` — بدون فایل ماژول اضافی
- صرفاً OpenCode v2 — از API قدیمی v1 استفاده نشود
- محیط اجرا Bun: از `fetch` داخلی استفاده شود (decompression خودکار)
- endpoint: `https://html.duckduckgo.com/html/`
- لایسنس MIT، نام repo: `opencode-duckduckgo-websearch`
- هیچ API key یا ثبتنامی مورد نیاز نیست
- قبل از هر `git push` اجازه صریح کاربر گرفته شود

## Review Focus

| خطر | رفتار مورد انتظار | تسک مسئول |
|-----|-------------------|-----------|
| ساختار HTML DDG عوض شود | `parseResults` آرایه خالی برگرداند و `search` خطای واضح بدهد | Task 1 |
| صفحه چالش ربات برگردد | results خالی → خطا، نه خروجی خاموش | Task 1 |
| URL تکراری در iterationها | dedup بر اساس URL قبل از اضافه شدن | Task 2 |
| fetch صفحه شکست بخورد / timeout | source رد شود، کل deep search crash نکند | Task 2 |
| refinement کلمه جدیدی پیدا نکند | به query اصلی برگردد، حلقه متوقف شود | Task 2 |

---

### Task 1: Scaffold و توابع خالص (parse + refine)

**Files:**
- Create: `package.json`
- Create: `LICENSE`
- Create: `index.js`
- Create: `tests/helpers.test.js`
- Create: `tests/fixtures/ddg-results.html`
- Create: `tests/fixtures/ddg-challenge.html`

**Interfaces:**
- Produces: `parseResults(html: string): Array<{url, title, content, time: {}}>` — حداکثر 10 نتیجه
- Produces: `refineQuery(query: string, sources: Array<{title, content}>): string` — پرتکرارترین کلمات غیر STOPWORD را به query اضافه میکند؛ اگر کلمهای نبود همان query برگردد
- Produces: `search(query, signal, fetchImpl = fetch)` — از `DDG_URL` و `HEADERS` استفاده میکند، خطای واضح میدهد

- [ ] **Step 1:_write failing tests for `parseResults`**

```javascript
import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { parseResults } from "../index.js";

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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /home/ahgm/Documents/opencode-duckduckgo-websearch && bun test`
Expected: FAIL — `parseResults` export نشده

- [ ] **Step 3: Implement `parseResults` and `search` in `index.js`**

از کد فعلی پلاگین `/home/ahgm/.config/opencode/plugins/duckduckgo/index.js` کپی کن. `search(query, signal, fetchImpl = fetch)` را طوری بنویس که اگر `parseResults` خالی برگرداند، خطای `DuckDuckGo returned no results (possibly a bot challenge)` بدهد. ثابت `DDG_URL` و `HEADERS` را export نکن (داخلی بماند).

- [ ] **Step 4: Add failing test for `refineQuery`**

```javascript
import { refineQuery } from "../index.js";

test("refineQuery appends frequent new keywords", () => {
  const sources = [
    { title: "TypeScript guide for beginners", content: "typescript tutorial typescript guide" },
    { title: "Advanced TypeScript patterns", content: "typescript patterns typescript advanced" },
  ];
  expect(refineQuery("typescript", sources)).toBe("typescript guide tutorial");
});

test("refineQuery falls back to original query when no new words", () => {
  expect(refineQuery("typescript", [])).toBe("typescript");
});
```

- [ ] **Step 5: Run tests to verify they fail**

Run: `bun test`
Expected: FAIL — `refineQuery` export نشده

- [ ] **Step 6: Implement `refineQuery` in `index.js`**

لیست STOPWORD شامل: about, after, also, been, being, could, from, have, into, just, more, most, over, such, than, that, their, there, these, they, this, those, using, what, when, which, with, your, guide, tutorial — به علاوه کلمات موجود در query اصلی. از title و content منابع، کلمات `[a-zA-Z][a-zA-Z0-9_-]{3,}` استخراج کن، پرتکرارترین 2 کلمه را بگیر و به انتهای query اضافه کن. اگر خالی بود همان query برگردد.

- [ ] **Step 7: Run all tests**

Run: `bun test`
Expected: PASS (4 تست)

- [ ] **Step 8: Commit**

```bash
git add package.json LICENSE index.js tests/
git commit -m "feat: scaffold plugin and add parse/refine helpers"
```

---

### Task 2: استخراج محتوا و حلقه deep search

**Files:**
- Modify: `index.js`
- Modify: `tests/helpers.test.js`

**Interfaces:**
- Consumes: `parseResults`, `search`, `refineQuery` از Task 1
- Produces: `extractContent(url: string, signal, fetchImpl = fetch): Promise<string>` — حداکثر 4000 کاراکتر، تگهای script/style/nav/header/footer حذف شوند
- Produces: `deepSearch(query: string, options: {maxSources?, maxIterations?, maxContentLength?, fetchImpl?}, signal): Promise<{query, sources, iterationsUsed, domainCount}>` — dedup توسط URL، stop بر اساس maxIterations / تعداد source / confidence

- [ ] **Step 1: Write failing tests for `extractContent`**

```javascript
import { extractContent } from "../index.js";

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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test`
Expected: FAIL — `extractContent` export نشده

- [ ] **Step 3: Implement `extractContent` in `index.js`**

با `fetchImpl(url, { headers: HEADERS, signal })` صفحه را بگیر. متن را با regex پاک کن:先把 `<script>`, `<style>`, `<nav>`, `<header>`, `<footer>`, `<aside>`, `<iframe>` حذف کن، سپس تمام تگها را بگیر و entityها را decode کن. نهایتاً به `maxContentLength` (پیشفرض 4000) محدود کن. در صورت خطا رشته خالی برگردد.

- [ ] **Step 4: Write failing test for `deepSearch` dedup and stop**

```javascript
import { deepSearch } from "../index.js";

test("deepSearch deduplicates URLs across iterations", async () => {
  const html = readFileSync(new URL("./fixtures/ddg-results.html", import.meta.url), "utf8");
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
```

- [ ] **Step 5: Run test to verify it fails**

Run: `bun test`
Expected: FAIL — `deepSearch` export نشده

- [ ] **Step 6: Implement `deepSearch` in `index.js`**

حلقه تا `maxIterations` (پیشفرض 3): جستجو با `search(currentQuery, signal, fetchImpl)` → برای هر نتیجه جدید (URL دیده نشده) `extractContent` بگیر → به `sources` اضافه کن → اگر تعداد sourceها به `maxSources` رسید یا confidence ≥ 0.7 شد، stop → در غیر اینصورت `currentQuery = refineQuery(query, sources)`. confidence = 0.4 * min(1, sources/maxSources) + 0.4 * min(1, میانگین طول content / 2000) + 0.2 * (دامنههای منحصربهفرد / تعداد sourceها). خروجی شامل `query`, `sources`, `iterationsUsed`, `domainCount`.

- [ ] **Step 7: Run all tests**

Run: `bun test`
Expected: PASS (7 تست)

- [ ] **Step 8: Commit**

```bash
git add index.js tests/helpers.test.js
git commit -m "feat: add content extraction and deep search loop"
```

---

### Task 3: سطح عمومی پلاگین (provider + tool) و خروجی markdown

**Files:**
- Modify: `index.js`
- Modify: `tests/helpers.test.js`

**Interfaces:**
- Consumes: `search`, `deepSearch` از Task 1 و 2
- Produces: `formatReport(result): string` — markdown شامل منابع و آمار
- Produces: default export `{ id, setup }` — ثبت `duckduckgo` provider و `web_deepsearch` tool

- [ ] **Step 1: Write failing test for `formatReport`**

```javascript
import { formatReport } from "../index.js";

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test`
Expected: FAIL — `formatReport` export نشده

- [ ] **Step 3: Implement `formatReport` in `index.js`**

برای هر source یک headings markdown به شکل `## [title](url)` و سپس content و snippet چاپ کن. در انتها خط آمار شامل `iterations` و `domains` اضافه کن.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test`
Expected: PASS

- [ ] **Step 5: Implement default plugin export in `index.js`**

`export default { id: "duckduckgo-websearch", async setup(ctx) { ... } }`. داخل setup:
- `ctx.websearch.transform` — provider `duckduckgo` را ثبت و پیشفرض کن (همان رفتار فعلی)
- `ctx.tool.transform` — tool `web_deepsearch` با پارامترهای `query` (اجباری)، `maxSources`, `maxIterations`, `includeContent`, `maxContentLength` ثبت کن؛ executor آن `deepSearch` را صدا بزند و نتیجه را با `formatReport` برگرداند
- گزینههای `ctx.options` را به عنوان پیشفرض پارامترها بخوان

- [ ] **Step 6: Verify provider و tool در OpenCode واقعی**

Run: `opencode reload && opencode api websearch.providers`
Expected: لیست شامل `duckduckgo` باشد.
سپس کپی `index.js` به `~/.config/opencode/plugins/duckduckgo/index.js`، reload، و تست دستی:
`websearch("what is opencode")` و فراخوانی tool `web_deepsearch` با `{query: "opencode plugins"}`.
Expected: هر دو بدون خطا نتیجه برگردانند.

- [ ] **Step 7: Commit**

```bash
git add index.js tests/helpers.test.js
git commit -m "feat: register websearch provider and web_deepsearch tool"
```

---

### Task 4: README، Git repo و انتشار

**Files:**
- Create: `README.md`

**Interfaces:**
- Consumes: تمام سطوح عمومی Task 3

- [ ] **Step 1: Write README (فارسی + انگلیسی)**

شامل: معرفی، دلیل وجود (بدون API key، کارآمد از ایران)، نصب (`opencode plugin add github:ahgm/opencode-duckduckgo-websearch`)، کانفیگ، نحوه استفاده از `websearch` و `web_deepsearch`، جدول مقایسه با رقبا، لایسنس.

- [ ] **Step 2: Run full test suite**

Run: `bun test`
Expected: PASS (تمام تستها)

- [ ] **Step 3: Commit README**

```bash
git add README.md
git commit -m "docs: add README"
```

- [ ] **Step 4: Create GitHub repo (POST /user/repos — نیاز به اجازه صریح کاربر)**

Run:
```bash
gh repo create opencode-duckduckgo-websearch --public --source=. --remote=origin
```
Before this step: ask the user for explicit permission. Without permission, stop here.

- [ ] **Step 5: Push (نیاز به اجازه صریح کاربر)**

Run: `git push -u origin main`
Before this step: ask the user for explicit permission. Without permission, stop here.
