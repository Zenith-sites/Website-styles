# گزینه B (شیشه‌ای) — اختیاری و جایگزین ظاهر فعلی

این بسته **به‌جای** نسخه معمولی نیست، **روی** اون سوار می‌شه. فقط اگه تیم این سبک رو انتخاب کرد نصب کنید؛ حذفش = برداشتن ۴ فایل و تکه‌ی `<head>` پایین.

## فایل‌ها
| فایل | چیه |
|---|---|
| `glass/glass.css`, `glass/glass.js` | Glass Style Kit کاربر، **بدون تغییر** (توکن‌ها + منطق تم روشن/تیره) |
| `dba-glass.css` | پوسته‌ی گزینه B: کلاس‌های `zen-*`/`dba-*` سایت رو با دستور ساخت کیت (tint + specular + rim + blur) می‌پوشونه |
| `dba-glass.js` | دکمه‌ی تم (روشن/تیره/خودکار) رو به هدر اضافه و `Glass.init` رو صدا می‌زنه |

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
- blur فقط در حالت سکون: `dba-glass.js` موقع اسکرول (چرخ/کیبورد/لمس/glide) کلاس `gl-moving` رو روی `<html>` می‌ذاره و blur موقتاً خاموش می‌شه (~۲۲۰ms بعد از توقف برمی‌گرده)؛ بدون این، اسکرول روی دستگاه‌های ضعیف سنگین می‌شه.
- بودجه‌ی blur: کیت می‌گه حداکثر ~۸ لایه blur. اینجا فقط هیرو، سکشن About، فوتر و دیالوگ blur واقعی دارن؛ هدر، فیلترها، کارت‌ها، چیپ‌ها و دکمه‌ها همون tint/specular/rim رو بدون `backdrop-filter` دارن. (با blur روی همه، رویدادهای چرخ در مرورگر بدون GPU >۲۰۰ms دیر می‌رسید و glide خراب می‌شد.)
- دراپلت (گزینه انتخاب‌شده Buy/Dubai) ثابته و نمی‌لغزه؛ برای لغزش، markup کیت (`gl-seg`) لازمه.
- اعداد کنتراست و تست‌ها: `sites/dubai-best-agency/CHANGES.md` بند ۱۸.
