# گزینه B (شیشه‌ای) — اختیاری و جایگزین ظاهر فعلی

این بسته **به‌جای** نسخه معمولی نیست، **روی** اون سوار می‌شه. فقط اگه تیم این سبک رو انتخاب کرد نصب کنید؛ حذفش = برداشتن ۴ فایل و تکه‌ی `<head>` پایین.

## فایل‌ها
| فایل | چیه |
|---|---|
| `glass/glass.css`, `glass/glass.js` | Glass Style Kit کاربر، **بدون تغییر** (توکن‌ها + منطق تم روشن/تیره) |
| `dba-glass.css` | پوسته‌ی گزینه B: کلاس‌های `zen-*`/`dba-*` سایت رو با دستور ساخت کیت (tint + specular + rim + blur) می‌پوشونه |
| `dba-glass.js` | دکمه‌ی تم (روشن/تیره/خودکار) رو به هدر اضافه، `Glass.init` رو صدا می‌زنه، URL عکس هیرو رو برای پس‌زمینه‌ی شیشه می‌خونه و رندر نرم‌افزاری رو تشخیص می‌ده |

## ترتیب لود (بعد از فایل‌های گزینه A: `dba-overrides.css`، glide، site-ui)
```html
<!-- بلافاصله بعد از <head>: جلوگیری از فلش تم -->
<script>(function(){try{var p=localStorage.getItem('gl-theme');var d=p?p==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.setAttribute('data-theme',d?'dark':'light')}catch(e){document.documentElement.setAttribute('data-theme','dark')}})();</script>
<!-- آخر <head>، بعد از dba-overrides.css -->
<link rel="stylesheet" href="glass/glass.css"><link rel="stylesheet" href="dba-glass.css">
<!-- آخر <body>، بعد از اسکریپت‌های glide و site-ui -->
<script src="glass/glass.js" data-gl-manual></script><script src="dba-glass.js"></script>
```

## هزینه‌ها و محدودیت‌ها (صادقانه)
- ۴ فایل اضافه (~۴۵KB CSS، ~۸KB JS) و یک دکمه‌ی جدید در هدر (JS اضافه‌ش می‌کنه؛ در سورس باید markup بشه).
- کیت فقط **LTR** ـه و تصویر پس‌زمینه‌ی رنگی لازم داره؛ برای نسخه فارسی/RTL سایت باید جدا بررسی بشه.
- blur همیشه روشنه (دور چهارم: حالت «blur فقط در سکون» حذف شد). فقط وقتی مرورگر **نرم‌افزاری** رندر کنه (SwiftShader/llvmpipe: مرورگرهای headless و ماشین‌های بدون شتاب‌دهنده) `dba-glass.js` کلاس `html.gl-lite` می‌ذاره و blur خاموش + بدنه‌ها کدرتر می‌شه (چون ده‌ها لایه‌ی blur در رندر نرم‌افزاری رویدادهای چرخ رو دیر می‌رسونه و glide رو خراب می‌کنه). `?gl-live` در URL blur رو اجبار روشن می‌کنه، `?gl-lite` اجبار خاموش. روی GPU واقعی اسکرول رو در دستگاه ضعیف تست کنید.
- بودجه‌ی blur: کیت می‌گه حداکثر ~۸ لایه blur. اینجا فقط هیرو، سکشن About، فوتر و دیالوگ blur واقعی دارن؛ هدر، فیلترها، کارت‌ها، چیپ‌ها و دکمه‌ها همون tint/specular/rim رو بدون `backdrop-filter` دارن. (با blur روی همه، رویدادهای چرخ در مرورگر بدون GPU >۲۰۰ms دیر می‌رسید و glide خراب می‌شد.)
- دراپلت (گزینه انتخاب‌شده Buy/Dubai) ثابته و نمی‌لغزه؛ برای لغزش، markup کیت (`gl-seg`) لازمه.
- اعداد کنتراست و تست‌ها: `sites/dubai-best-agency/CHANGES.md` بند ۱۸.
- **پس‌زمینه (دور چهارم):** عکس هیرو (مارینا) با blur ۶۴px روی یک لایه‌ی ثابت `html::after` (جایگزین دیسک‌های رنگی)؛ یک تصویر بزرگ blur‌شده = یک بار رستر، هزینه‌ی اسکرول ندارد. اگه تیم عکس هیرو رو عوض کنه، پس‌زمینه خودش عوض می‌شه.
- پنل نقشه و پاپ‌آپ راهنما هم شیشه‌ای‌اند (`dba-glass.css` بلوک ۱۳؛ دو لایه‌ی blur دیگه فقط وقتی باز هستن).
