# AGENTS.md — DuckCode

## Non-negotiable principles (from `ROADMAP.md`)
- Zero runtime npm dependencies; stays a single file unless phase 2 changes that.
- No API key and no signup — this is the project's reason to exist.
- Every roadmap item closes with a RED→GREEN test.
- Ask the user for explicit permission before any `git push`.

## Commands
- Tests: `bun test`. The declared `npm test` script just delegates to it; the suite imports `bun:test`, so running the test file with Node directly will not work. No install step: zero npm dependencies, no lockfile.
- Focused run: `bun test -t "parseResults"` (regex on test names) or `bun test tests/helpers.test.js`.
- There is no build, lint, formatter, typecheck, or codegen config — do not invent one.

## Architecture / gotchas
- Single ESM entrypoint `index.js`. Its default export is the OpenCode plugin; `setup(ctx)` registers the `duckduckgo` websearch provider and `web_deepsearch` tool through `ctx.websearch.transform` and `ctx.tool.transform`.
- DDG parsing is markup-brittle: `parseResults` splits on the literal `<div class="result results_links` and its regex requires `class="result__a"` before `href`. Fixtures in `tests/fixtures/` mirror this exact shape; if DDG changes it, `search()` throws `no results (possibly a bot challenge)`.
- Tests are fully offline: pass `fetchImpl` into `search`, `deepSearch`, or `extractContent` instead of stubbing global `fetch`.
- Error semantics differ by layer: `extractContent` swallows all failures and returns `""`; `deepSearch` catches search errors into `result.error` instead of throwing; the `websearch` provider's `search()` does throw.
- All DDG/page text is untrusted. `sanitizeUntrustedText` in `parseResults`/`extractContent` and the banner plus `<untrusted_web_content>` wrapper in `formatReport` are the prompt-injection defense — preserve them when editing those functions.

## Conventions
- `README.md` is bilingual: keep the RTL Persian block and the English block in sync.
- `docs/superpowers/` is gitignored; plans/specs there are local-only, not tracked.
- Commit messages in history use Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
