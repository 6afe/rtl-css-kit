# rtl-css-kit

أدوات CSS بدون أي اعتماديات لدعم الاتجاه من اليمين لليسار (RTL)
والتدويل: تحويل الخصائص الفيزيائية إلى خصائص منطقية، وفحص ملفات
CSS بحثًا عن مشاكل RTL، وعكس الاتجاه يمين ↔ يسار عند الحاجة.

الخصائص المنطقية مثل `margin-inline-start` و `text-align: start`
تتبع اتجاه الصفحة تلقائيًا، فيخدم ملف واحد اللغات العربية والإنجليزية
معًا دون نسخة معكوسة.

## التثبيت

```bash
npm install rtl-css-kit
```

## مثال

```js
import { toLogicalCss, auditRtlCss, flipCss, cssDirectionForLocale }
  from "rtl-css-kit";

toLogicalCss(".card { margin-left: 1rem; text-align: left; }");
// ".card { margin-inline-start: 1rem; text-align: start; }"

auditRtlCss(css); // قائمة بالمشاكل مع رقم السطر والاقتراح
flipCss(css);     // عكس يمين/يسار لملف RTL يدوي
cssDirectionForLocale("ar-SA"); // "rtl"
```

لا يتم تعديل النصوص داخل السلاسل أو التعليقات أو `url(...)` أبدًا.
التحويل يفترض أن الملف مكتوب أصلًا لاتجاه LTR.

## سطر الأوامر

```bash
npx rtl-css-kit convert styles.css > styles.logical.css
npx rtl-css-kit audit styles.css
npx rtl-css-kit flip styles.css > styles.rtl.css
```

## الترخيص

[MIT](LICENSE)
