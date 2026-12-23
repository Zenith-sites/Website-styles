# ایده‌پردازی هیروی B2B4C (دور دوم)

مشاهده: `index.html` (سرور محلی لازم است: `python3 -m http.server` در همین پوشه).

## ساخته‌شده (نمونه‌ی قابل‌لمس)
| فایل | مفهوم | پیام | تعامل |
|---|---|---|---|
| `angle.html` | **زاویه‌ی خریدار** (آنامورفیک سه‌بعدی) | همکاری فقط از نگاه خریدار معنا پیدا می‌کند | ماوس / کشیدن / درجه |
| `build.html` | **از زمین تا کلید** | از سازنده تا چراغ خانه | اسکرول، دوربین، شهر پارالکس |
| `wall.html` | **پشت دیوار** | خریدار نتیجه را می‌بیند؛ همکاری پشت آن است | ذره‌بین |

## ایده‌های ساخته‌نشده
- **دو جرثقیل:** سازنده و فروشنده دو نیمه‌ی یک پل را می‌آورند؛ پل فقط وقتی کامل می‌شود که خریدار قدم بگذارد.
- **شهر حروف:** B2B4C به‌شکل پنج برج؛ دوربین میان آن‌ها پرواز می‌کند.
- **دو نخ:** نخ آبی و نارنجی در هم می‌تنند و نقشه‌ی خانه را می‌کشند.

## وضعیت
این‌ها **نمونه‌ی مفهوم** هستند، نه بسته‌ی تحویلی: هنوز منو/CTA، اسکرول نرم، رول متن و `site-ui.js` ندارند و بعد از انتخاب اضافه می‌شوند. متن‌های تازه پیشنهادی‌اند. برچسب‌های «پشت دیوار» (عایق، برق، …) نمونه‌اند.

کتابخانه: three.js 0.188 (MIT)، کوچک‌شده و میزبانی‌شده در `vendor/` (حدود ۷۶۰KB، فشرده حدود ۲۰۰KB).

## منابع الهام
- [Turning Names Into Digital Architecture (Codrops)](https://tympanus.net/codrops/2026/09/09/turning-names-into-digital-architecture-with-three-js/)
- [Where You Stand: Anamorphic Projection](https://www-artificialnoodles-com.pages.dev/blog/the-sweet-spot)
- [Scroll-driven 3D world (Codrops)](https://tympanus.net/codrops/2026/04/28/more-than-a-portfolio-building-a-scroll-driven-3d-world-with-something-to-say/)
