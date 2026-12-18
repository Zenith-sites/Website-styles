# مختصات دقیق پروژه‌ها برای نقشه (راهنما برای تیم سایت)

> این فایل برای تیمیه که سایت اصلی رو نگه می‌داره. اگه با ابزار هوش مصنوعی (Claude، Cursor، Copilot و…) کار می‌کنید، **بخش «پرامپت آماده» پایین‌ش رو همراه این فایل و کد پروژه بهش بدید.**

## ۱. مشکل چیه؟

نقشه‌ی پروژه‌ها (پین روی هر کارت + دکمه‌ی «Map» برای همه‌ی پروژه‌ها + لینک «Google Maps ↗») مختصات هر پروژه رو لازم داره. سایت فعلاً هیچ مختصاتی توی صفحه یا API عمومی نمی‌ده، برای همین ما در `dba-site-config.js` (بخش `map.locations`) یک جدول **جانما (placeholder)** گذاشتیم که هر پروژه رو فقط «داخل محله‌ی خودش» نشون می‌ده. **این جدول دقیق نیست و نباید در نسخه‌ی نهایی بمونه.**

اسکریپت (`dba-site-ui.js`) حالا مختصات رو به این ترتیب پیدا می‌کنه (اولی برنده‌ست):

| اولویت | منبع | کاربرد |
|---|---|---|
| ۱ | **attribute روی خود کارت**: `data-lat`، `data-lng`، (اختیاری) `data-place` | پین روی هر کارت، باز شدن نقشه از کارت، لینک Google Maps |
| ۲ | **فهرست همه‌ی پروژه‌ها**: `window.SITE_PROJECTS` یا آدرس JSON در `map.source` | نقشه‌ی «همه‌ی پروژه‌ها» (کارت‌ها صفحه‌بندی‌شدن؛ فقط ۶ تا همزمان توی صفحه‌ان، پس attribute به‌تنهایی برای نقشه‌ی کامل کافی نیست) |
| ۳ | جدول `map.locations` در `dba-site-config.js` | فقط پشتیبان/جانما؛ بعد از تکمیل ۱ و ۲ می‌شه خالی‌ش کرد |
| ۴ | مرکز منطقه (`map.areas`) | اگه هیچ‌کدوم نبود، پین وسط منطقه می‌افته |

**پیشنهاد:** هر دو (۱ و ۲) رو از **یک منبع داده** بسازید (فیلد مختصات روی رکورد پروژه/ملک).

## ۲. چی باید آماده کنید

### الف) مختصات روی رکورد پروژه
- دو فیلد عددی `latitude` و `longitude` (WGS84، درجه‌ی اعشاری، نقطه به‌عنوان جداکننده‌ی اعشار؛ دبی تقریباً `lat 24.8–25.3`، `lng 55.0–55.5`).
- منبع مقدار: از ادمین وارد بشه (راه سریع: در Google Maps روی ساختمان راست‌کلیک ← اولین خط منو = مختصات؛ یا یک geocoder روی آدرس).
- اختیاری: `place` = برچسب کوتاه محل (مثلاً `Jumeirah Village Circle`).

### ب) روی هر کارت (attributes)
در کامپوننت React که `<article class="dba-property">` رو رندر می‌کنه:

```html
<article class="dba-property" data-lat="25.0617" data-lng="55.2093" data-place="Jumeirah Village Circle">
  …
</article>
```

(اگه مختصات نداشت، attribute رو نذارید؛ اسکریپت خودش به مرحله‌ی بعد می‌ره.)

### ج) فهرست همه‌ی پروژه‌ها (برای نقشه‌ی «همه»)
یکی از این دو:

1. **Endpoint JSON** (پیشنهادی)؛ مثلاً `GET /api/project-locations`:

```json
[
  { "name": "Zenith J1", "lat": 25.0617, "lng": 55.2093, "place": "Jumeirah Village Circle" },
  { "name": "Zenith D1", "lat": 24.8987, "lng": 55.1602, "place": "Dubai South" }
]
```

   و در `dba-site-config.js` داخل `map` اضافه کنید: `source: '/api/project-locations',`

2. یا همین آرایه رو **در HTML صفحه** قبل از `dba-site-ui.js` بذارید: `<script>window.SITE_PROJECTS = [ … ];</script>`

قواعد:
- `name` باید با **نام پروژه روی کارت** یکی باشه (متنی که توی `.dba-project` یا اگه نبود `.dba-list-name` می‌آید؛ مقایسه بدون حساسیت به حروف بزرگ/کوچک و به‌صورت «شامل بودن»). اگه چند واحد یک پروژه‌ن، یک ردیف کافیه.
- فقط پروژه‌هایی که مختصات دارن بیارید؛ بقیه می‌افتن روی مرکز منطقه.
- فایل JSON باید هم‌مبدأ (same-origin) باشه یا CORS داشته باشه؛ کش معمولی (چند دقیقه) مشکلی نداره.
- اگه مختصات دقیق نباید عمومی بشه، مختصات تقریبی (چند صد متر جابه‌جا) بدید.

## ۳. بعد از آماده شدن

1. ✅ جدول `locations` در `dba-site-config.js` رو پاک کنید یا خالی بذارید (`locations: {}`)، `areas` رو نگه دارید (پشتیبان).
2. تست دستی:
   - کنسول مرورگر: `document.querySelectorAll('.dba-property[data-lat]').length` باید برابر تعداد کارت‌های صفحه باشه.
   - روی پین یک کارت کلیک کنید: پایین پنل نقشه «مختصات» نوشته می‌شه؛ لینک **Google Maps ↗** باید دقیقاً همون ساختمان رو نشون بده.
   - دکمه‌ی **Map** (کنار چیپ‌ها): تعداد پین‌ها = تعداد همه‌ی پروژه‌های فهرست (نه فقط صفحه‌ی فعلی)، و در سر پنل «N projects» نوشته می‌شه.
   - صفحه‌ی ۲ لیست: پین کارت‌های صفحه‌ی دوم هم درست باشه.
3. اگه نام کلاس‌ها (`.dba-property`، `.dba-project`، `.dba-list-name`، `.dba-area`) عوض شد، سلکتورها در `dba-site-config.js` (بخش `map`) باید هماهنگ بشن.

## ۴. پرامپت آماده برای ابزار هوش مصنوعی شما

````text
Context: our site shows a project map built by a small script (dba-site-ui.js, configured in dba-site-config.js,
section `map`). It needs exact coordinates per project. Today it reads a placeholder table (`map.locations`).

Please implement, in this codebase:
1. Data model: add `latitude` and `longitude` (decimal degrees, WGS84) plus an optional short `place` label to the
   project/listing record (DB migration + admin form field + validation: lat 24–26, lng 54–56 for Dubai).
2. Listing API: return those fields with every listing.
3. Card markup: in the React component that renders `<article className="dba-property">`, add
   `data-lat={latitude} data-lng={longitude} data-place={place}` ONLY when both coordinates exist.
4. A public, cacheable JSON endpoint (e.g. GET /api/project-locations) that returns ALL projects (not paginated):
   [{ "name": "<same text as shown in .dba-project on the card>", "lat": number, "lng": number, "place": "optional" }]
   then set `source: '/api/project-locations'` in the `map` section of dba-site-config.js.
5. Backfill: fill coordinates for existing projects (I will supply them, or geocode from the address), then empty the
   `locations` table in dba-site-config.js (keep `areas`).
Acceptance: every card in the list has data-lat/data-lng; the "Map" button shows one pin per project; clicking a card pin
and the "Google Maps ↗" link opens the exact building. Do not change any other markup or class names.
````

## ۵. اگه مختصات ندارید/نمی‌خواید عمومی بشه
اسکریپت بدون مختصات هم کار می‌کنه: پین وسط منطقه‌ی کارت می‌افته (از جدول `areas`). فقط لینک Google Maps و جایگاه پین کمتر دقیقه.
