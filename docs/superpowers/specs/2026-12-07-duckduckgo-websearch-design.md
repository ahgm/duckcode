# Design: opencode-duckduckgo-websearch

## Intent

بلاگینی برای OpenCode v2 که جستجوی وب رایگان (بدون API key، کارآمد از ایران) فراهم میکند و علاوه بر جستجوی عادی، قابلیت **deep search** هم دارد. هدف نهایی انتشار آن به عنوان یک repo عمومی مفید برای جامعه OpenCode.

## Why

- providerهای داخلی OpenCode (Exa, Tavily, ...) همگی نیاز به API key و ثبتنام دارند و برای کاربران داخل ایران محدودیت دارند.
- DuckDuckGo رایگان و بدون محدودیت جغرافیایی است، ولی OpenCode به صورت内置 از آن پشتیبانی نمیکند.
- نمونه قبلی (_plugin محلی ما_) کار میکند ولی فقط جستجوی سطحی دارد.
- رقبا (noxgle و ...) deep search دارند ولی وابستگیهای Python/npm میخواهند.

## Goals

- حفظ `websearch` provider موجود (`duckduckgo`) بدون تغییر رفتار
- اضافه کردن tool جداگانه `web_deepsearch` با الگوریتم iterationimilar به noxgle ولی **بدون هیچ وابستگی**
- اشتراک کد بین دو سیستم (search، parse، extract، refine)
- صفر وابستگی npm در زمان اجرا — تک فایل JS
- انتشار روی GitHub با نام `opencode-duckduckgo-websearch` و لایسنس MIT

## Non-goals

- حل CAPTCHA یا دور زدن محدودیتDDG (فقط از endpoint HTML استاندارد استفاده میشود)
- جستجوی تصویر/ویدیو/اخبار — فقط متن
- API رسمی پولی
- پشتیبانی OpenCode v1

## Anti-goals (چیزهایی که Even با موفقیت فنی، شکست محسوب میشوند)

- نیاز به API key یا ثبتنام (دقیقاً دلیل وجودی پروژه)
- وابستگی به سرویس دیگری غیر از DuckDuckGo
- خروجیایی که context مدل را پر کند (باید محدودیت اندازه باشد)

## Constraints

- OpenCode v2 plugin API: `ctx.websearch.transform` و `ctx.tool.transform`
- محیط اجرا: Bun (fetch داخلی، decompression خودکار)
-DDG HTML endpoint: `https://html.duckduckgo.com/html/`
- ساختار HTML نتایج: `<div class="result results_links ...">` با `result__a` و `result__snippet`
- Git/github لاگین: `ahgm` ✓

## Approaches

همانطور که در گفتگو تصمیم گرفتیم، **روش (ج)** انتخاب شد:

| رویکرد | مزیت | عیب |
|--------|------|-----|
| الف) فقط tool جداگانه | ساده | کاربران جستجوی عادی را از دست میدهند |
| ب) deep داخل provider | فقط یک سطح | بدون کنترل per-query |
| **ج) هر دو (انتخابی)** | پوشش کامل، الگوی تمیز | کمی کد بیشتر |

## Design (تصمیم شده)

### ساختار فایلها

```
opencode-duckduckgo-websearch/
├── index.js          # تمام کد پلاگین (تک فایل، بدون وابستگی)
├── package.json      # فقط متادیتا، بدون dependencies
├── README.md         # فارسی + انگلیسی
├── LICENSE           # MIT
├── .gitignore
└── docs/superpowers/specs/...  # همین سند
```

### توابع داخلی (همه در index.js)

1. `parseResults(html)` — تجزیه نتایج DDG (موجود، اصلاحشده)
2. `search(query, signal)` — یک بار جستجو (موجود)
3. `extractContent(url, signal)` — fetch صفحه و پاکسازی HTML به متن (جدید)
4. `refineQuery(query, sources)` — استخراج پرتکرارترین کلمات از عنوان/snippetها و اضافه به query (جدید، بدون LLM)
5. `deepSearch(query, options, signal)` — حلقه تکرار:
   - جستجو ← استخراج متن ← dedup توسط URL ← محاسبه confidence ← refinement ← تکرار
   - stop condition: رسیدن به maxIterations، تعداد source کافی، یا confidence بالا
6. `formatReport(result)` — تبدیل نتایج به markdown خواندنی برای مدل

### سطوح عمومی

- **websearch provider** (`id: duckduckgo`) — همان رفتار فعلی، بدون تغییر
- **tool** (`web_deepsearch`) با پارامترها:
  - `query` (اجباری)
  - `maxSources` (پیشفرض 8)
  - `maxIterations` (پیشفرض 3)
  - `includeContent` (پیشفرض true)
  - `maxContentLength` (پیشفرض 4000)

### گزینههای پلاگین (ctx.options، اختیاری)

- `maxIterations`, `maxSources`, `maxContentLength`, `timeout`

### خروجی deep search

markdown شامل: منابع (عنوان، لینک، snippet، متن استخراجشده)، تعداد iterationها، تعداد دامنهها.

## What's left to the builder

- پیادهسازی توابع بالا در `index.js`
- تست دستی هر دو سطح با OpenCode واقعی
- ساخت repo و push (با اجازه صریح کاربر طبق قوانین GlobaL — قبل از push حتماً سوال میشود)
- نوشتن README
