/**
 * DuckDuckGo web search for OpenCode v2.
 * Free, no API key, no account — works from Iran.
 */

const DDG_URL = "https://html.duckduckgo.com/html/";

const HEADERS = {
  "User-Agent": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OpenCode-User/1.0; +https://opencode.ai",
  "Accept-Language": "en-US,en;q=0.9",
};

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]*>/g, "")).trim();
}

function decodeUddg(href) {
  const match = href.match(/[?&]uddg=([^&]+)/);
  if (!match) return href.startsWith("//") ? `https:${href}` : href;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function parseResults(html) {
  const results = [];
  const blocks = html.split(/<div class="result results_links/).slice(1);
  for (const block of blocks) {
    const titleMatch = block.match(/class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/);
    if (!titleMatch) continue;

    const url = decodeUddg(titleMatch[1].replace(/&amp;/g, "&"));
    const title = stripTags(titleMatch[2]);

    let content = "";
    const snippetMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
    if (snippetMatch) content = stripTags(snippetMatch[1]);

    results.push({ url, title, content, time: {} });
    if (results.length >= 10) break;
  }
  return results;
}

const STOPWORDS = new Set([
  "about", "after", "also", "been", "being", "could", "from", "have", "into",
  "just", "more", "most", "over", "such", "than", "that", "their", "there",
  "these", "they", "this", "those", "using", "what", "when", "which", "with",
  "your", "guide", "tutorial",
]);

export function refineQuery(query, sources) {
  const queryWords = new Set(query.toLowerCase().split(/\s+/));
  const counts = new Map();
  for (const source of sources) {
    const text = `${source.title || ""} ${source.content || ""}`.toLowerCase();
    for (const word of text.match(/[a-z][a-z0-9_-]{3,}/g) || []) {
      if (queryWords.has(word) || STOPWORDS.has(word)) continue;
      counts.set(word, (counts.get(word) || 0) + 1);
    }
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([word]) => word);
  return top.length ? `${query} ${top.join(" ")}` : query;
}

export async function search(query, signal, fetchImpl = fetch) {
  const url = `${DDG_URL}?q=${encodeURIComponent(query)}&kl=wt-wt`;
  const response = await fetchImpl(url, { headers: HEADERS, signal });
  if (!response.ok) {
    throw new Error(`DuckDuckGo returned HTTP ${response.status}`);
  }
  const html = await response.text();
  const results = parseResults(html);
  if (results.length === 0) {
    throw new Error("DuckDuckGo returned no results (possibly a bot challenge)");
  }
  return results;
}
