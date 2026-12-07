# opencode-duckduckgo-websearch

جستجوی وب **رایگان** برای [OpenCode](https://opencode.ai) v2 — بدون API key، بدون ثبتنام، و قابل استفاده از ایران.

Free DuckDuckGo web search for OpenCode v2 — no API key, no account, works from Iran. Includes a normal `websearch` provider and a separate `web_deepsearch` tool with iterative refinement and page-content extraction.

## چرا؟ / Why

 providers داخلی OpenCode (`exa`, `tavily`, `firecrawl`, ...) همگی نیاز به API key و ثبتنام دارند و برای کاربران داخل ایران محدودیت دارند. این پلاگین مستقیم از endpoint HTML DuckDuckGo استفاده میکند: کاملاً رایگان، بدون محدودیت جغرافیایی، و **صفر وابستگی npm**.

Built-in OpenCode search providers need an API key and are geo-restricted for users in Iran. This plugin uses DuckDuckGo's HTML endpoint directly: free, unrestricted, and **zero npm dependencies**.

## نصب / Install

```sh
opencode plugin add github:ahgm/opencode-duckduckgo-websearch
```

یا در `opencode.json`:

```json
{
  "websearch": { "provider": "duckduckgo" },
  "plugins": ["github:ahgm/opencode-duckduckgo-websearch"]
}
```

## استفاده / Usage

### جستجوی عادی / Normal search

پس از نصب، ابزار داخلی `websearch` به طور خودکار از DuckDuckGo استفاده میکند:

```text
Search the web for "latest OpenCode release"
```

### جستجوی عمیق / Deep search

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

### تنظیمات پلاگین / Plugin options

```json
{
  "plugins": [
    {
      "package": "github:ahgm/opencode-duckduckgo-websearch",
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

## الگوریتم deep search

1. جستجو در DuckDuckGo
2. حذف URL تکراری
3. استخراج متن صفحه و پاکسازی HTML
4. محاسبه confidence (تعداد منبع، طول متن، تنوع دامنه)
5. استخراج پرتکرارترین کلمات جدید از عنوان/snippetها و اضافه به query
6. تکرار تا رسیدن به `maxIterations` یا confidence بالا

## مقایسه / Comparison

| | این پلاگین | noxgle/web-deepsearch | Exa / Tavily |
|---|-----------|----------------------|--------------|
| API key | ❌ لازم نیست | ❌ لازم نیست | ✅ لازم است |
| وابستگی | صفر | Python + ۵ کتابخانه | سرویس خارجی |
|deep search | ✅ | ✅ | ❌ |
| کارآمد از ایران | ✅ | ✅ | ❌ |

## تست / Tests

```sh
bun test
```

## لایسنس / License

MIT
