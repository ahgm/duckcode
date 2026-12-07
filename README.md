# DuckCode

<div dir="rtl" align="right">

جستجوی وب **رایگان** برای [OpenCode](https://opencode.ai) v2 — بدون API key، بدون ثبتنام، و قابل استفاده از ایران.

**DuckCode** جستجوی رایگان DuckDuckGo را با قابلیت جستجوی عمیق برای OpenCode فراهم میکند.

برنامههای آتی را در [ROADMAP](ROADMAP.md) ببینید.

## چرا؟

پروایدرهای داخلی OpenCode (`exa`, `tavily`, `firecrawl`, ...) همگی نیاز به API key و ثبتنام دارند و برای کاربران داخل ایران محدودیت دارند. DuckCode مستقیم از endpoint HTML DuckDuckGo استفاده میکند: کاملاً رایگان، بدون محدودیت جغرافیایی، و **صفر وابستگی npm**.

## نصب

```sh
opencode plugin add github:ahgm/duckcode
```

یا در `opencode.json`:

```json
{
  "websearch": { "provider": "duckduckgo" },
  "plugins": ["github:ahgm/duckcode"]
}
```

## استفاده

### جستجوی عادی

پس از نصب، ابزار داخلی `websearch` به طور خودکار از DuckDuckGo استفاده میکند:

```text
Search the web for "latest OpenCode release"
```

### جستجوی عمیق

ابزار `web_deepsearch` چندین بار جستجو میکند، از عنوانها و snippetها کلمات کلیدی استخراج میکند، صفحات را fetch میکند و نتایج را ادغام میکند:

```text
Use web_deepsearch to research "Rust async runtimes comparison"
```

پارامترها:

| پارامتر | پیشفرض | توضیح |
|---------|--------|-------|
| `query` | — | عبارت جستجو (اجباری) |
| `maxSources` | 8 | حداکثر تعداد منبع |
| `maxIterations` | 3 | حداکثر دورهای refinement |
| `includeContent` | true | استخراج متن صفحات |
| `maxContentLength` | 4000 | حداکثر کاراکتر per page |
| `timeout` | 15000 | مهلت جستجو به میلیثانیه |

اگر استخراج محتوا شکست بخورد یا `includeContent:false` باشد، منابع به همان **عنوان، لینک و snippet** خود نگه داشته میشوند و حذف نمیشوند. خطای جستجو نیز در خروجی query مشخص میشود.

### تنظیمات پلاگین

```json
{
  "plugins": [
    {
      "package": "github:ahgm/duckcode",
      "options": {
        "maxSources": 5,
        "maxIterations": 2,
        "maxContentLength": 2000,
        "timeout": 10000
      }
    }
  ]
}
```

## الگوریتم جستجوی عمیق

1. جستجو در DuckDuckGo
2. حذف URL تکراری
3. استخراج متن صفحه و پاکسازی HTML
4. محاسبه confidence (تعداد منبع، طول متن، تنوع دامنه)
5. استخراج پرتکرارترین کلمات جدید از عنوان/snippetها و اضافه به query
6. تکرار تا رسیدن به `maxIterations` یا confidence بالا

## مقایسه

| | این پلاگین | noxgle/web-deepsearch | Exa / Tavily |
|---|-----------|----------------------|--------------|
| API key | ❌ لازم نیست | ❌ لازم نیست | ✅ لازم است |
| وابستگی | صفر | Python + ۵ کتابخانه | سرویس خارجی |
| جستجوی عمیق | ✅ | ✅ | ❌ |
| کارآمد از ایران | ✅ | ✅ | ❌ |

## تست

```sh
bun test
```

## لایسنس

MIT

</div>

<div dir="ltr" align="left">

See [ROADMAP](ROADMAP.md) for planned improvements.

## Why

Built-in OpenCode search providers (`exa`, `tavily`, `firecrawl`, ...) need an API key and are geo-restricted for users in Iran. DuckCode uses DuckDuckGo's HTML endpoint directly: free, unrestricted, and **zero npm dependencies**.

## Install

```sh
opencode plugin add github:ahgm/duckcode
```

Or in `opencode.json`:

```json
{
  "websearch": { "provider": "duckduckgo" },
  "plugins": ["github:ahgm/duckcode"]
}
```

## Usage

### Normal search

After installation, the built-in `websearch` tool uses DuckDuckGo automatically:

```text
Search the web for "latest OpenCode release"
```

### Deep search

The `web_deepsearch` tool runs several searches, extracts keywords from titles and snippets, fetches pages, and merges the results:

```text
Use web_deepsearch to research "Rust async runtimes comparison"
```

Parameters:

| Parameter | Default | Description |
|-----------|---------|-------------|
| `query` | — | Search query (required) |
| `maxSources` | 8 | Maximum sources to collect |
| `maxIterations` | 3 | Maximum refinement rounds |
| `includeContent` | true | Extract page text |
| `maxContentLength` | 4000 | Max characters per page |
| `timeout` | 15000 | Search timeout in milliseconds |

If page extraction fails or `includeContent` is false, sources are kept with their **title, URL and snippet** instead of being dropped. Search errors are reported in the output.

### Plugin options

```json
{
  "plugins": [
    {
      "package": "github:ahgm/duckcode",
      "options": {
        "maxSources": 5,
        "maxIterations": 2,
        "maxContentLength": 2000,
        "timeout": 10000
      }
    }
  ]
}
```

## Deep search algorithm

1. Search DuckDuckGo
2. Deduplicate URLs
3. Fetch pages and clean HTML
4. Compute confidence (source count, text length, domain variety)
5. Extract frequent new keywords from titles/snippets and append to the query
6. Repeat until `maxIterations` or a high confidence is reached

## Comparison

| | DuckCode | noxgle/web-deepsearch | Exa / Tavily |
|---|----------|----------------------|--------------|
| API key | ❌ Not needed | ❌ Not needed | ✅ Required |
| Dependencies | None | Python + 5 libraries | External service |
| Deep search | ✅ | ✅ | ❌ |
| Works from Iran | ✅ | ✅ | ❌ |

## Tests

```sh
bun test
```

## License

MIT

</div>
