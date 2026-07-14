# AM Gallery QR Menu

منيو QR مبني بـ React + Vite مع باك إند Node.js/Express، قاعدة بيانات PostgreSQL، تسجيل دخول أدمن محمي، ورفع صور حقيقي عبر Supabase Storage.

## المزايا

- إضافة وتعديل وحذف المنتجات والكاتيجوري.
- تغيير الأسعار، الوصف، الترتيب، الظهور والتوصيات.
- رفع صور المنتجات والكاتيجوري من الجهاز.
- حفظ مركزي: التعديلات تظهر لكل الزوار وليست مرتبطة بجهاز الأدمن.
- تسجيل دخول أدمن باستخدام PIN وتوكن ينتهي تلقائيًا.
- قاعدة PostgreSQL تُنشأ وتُعبأ بالمنيو الافتراضي تلقائيًا عند أول تشغيل.
- نسخة تخزين JSON محلية للتطوير فقط عند عدم وضع `DATABASE_URL`.
- الواجهة والـAPI يعملان من نفس الدومين عند النشر.
- صور المشروبات محسّنة إلى WebP لتسريع فتح المنيو على الهاتف.

## التشغيل محليًا

1. ثبّت Node.js 22.
2. انسخ ملف البيئة:

```bash
cp .env.example .env
```

3. ضع على الأقل:

```env
JWT_SECRET=ضع-هنا-نص-طويل-وعشوائي
ADMIN_PIN=7391
```

4. ثبّت وشغّل:

```bash
npm install
npm run dev
```

- الموقع: `http://localhost:5173`
- الأدمن: `http://localhost:5173/admin`
- الـAPI: `http://localhost:8787/api/health`

في التطوير، إن لم تضف Supabase، سيستخدم السيرفر ملف JSON محلي ورفع الصور داخل `server/uploads`. لا تعتمد على هذا الوضع في النشر.

## إعداد Supabase للإنتاج

أنشئ مشروع Supabase واحد لاستخدامه لقاعدتي البيانات والتخزين.

### قاعدة البيانات

من لوحة Supabase افتح **Connect** وانسخ رابط PostgreSQL المناسب لخادم Node طويل التشغيل، ثم ضعه في:

```env
DATABASE_URL=postgresql://...
DATABASE_SSL=true
```

السيرفر ينشئ الجداول والفهارس والمنيو الافتراضي تلقائيًا، لذلك لا تحتاج لتشغيل SQL يدويًا.

### تخزين الصور

ضع القيم التالية من إعدادات Supabase:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_SECRET_KEY
SUPABASE_STORAGE_BUCKET=menu-images
```

المفتاح السري يبقى في السيرفر فقط ولا يوضع داخل متغير يبدأ بـ `VITE_`. عند أول تشغيل، يحاول السيرفر إنشاء Bucket عام باسم `menu-images` إن لم يكن موجودًا.

## حماية الأدمن

الأفضل في الإنتاج استخدام PIN مشفّر بدل حفظه كنص. ولّد الـHash:

```bash
npm run generate:pin -- 7391
```

انسخ النتيجة إلى:

```env
ADMIN_PIN_HASH=$2b$12$...
```

ولا تضع `ADMIN_PIN` عند استخدام `ADMIN_PIN_HASH`.

## النشر على Render

المشروع يحتوي `render.yaml` جاهزًا.

1. ارفع ملفات المشروع إلى GitHub، بدون `node_modules` وبدون ملف `.env`.
2. في Render اختر **New Blueprint** واربط المستودع.
3. سيطلب منك القيم السرية التالية:
   - `ADMIN_PIN_HASH`
   - `DATABASE_URL`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. بعد النشر افتح رابط الموقع، ثم `/admin` للإدارة.
5. يمكن ربط الدومين من إعدادات الخدمة في Render.

إعدادات الخدمة المضمّنة:

```text
Build: npm ci --include=dev && npm run build
Start: npm start
Health check: /api/health
```

## أوامر المشروع

```bash
npm run dev       # الواجهة والسيرفر معًا
npm run build     # بناء نسخة الإنتاج
npm start         # تشغيل نسخة الإنتاج بعد البناء
npm run lint      # فحص الكود
npm run check     # فحص + بناء
```

## ملفات مهمة

```text
src/                    واجهة React
server/index.js         API ومسارات السيرفر
server/repository.js    PostgreSQL والتخزين المحلي للتطوير
server/storage.js       رفع وحذف الصور
server/auth.js          حماية الأدمن
server/data/default-menu.json  البيانات الافتراضية
.env.example            جميع متغيرات البيئة المطلوبة
render.yaml             إعداد النشر
```

## ملاحظات أمنية

- لا ترفع `.env` إلى GitHub.
- لا تضع مفتاح Supabase السري داخل كود الواجهة.
- غيّر PIN الافتراضي قبل النشر.
- حد الصور 5 MB، والأنواع المقبولة PNG وJPG وWebP، مع SVG للكاتيجوري فقط.

## Render npm "Exit handler never called" fix

This project pins Node.js 20.19.5 because Vite 8 requires Node.js 20.19+ and some newer Node/npm combinations can fail during dependency installation on CI.

Render settings:

- Build command: `npm install --include=dev --no-audit --no-fund --cache /tmp/npm-cache && npm run build`
- Start command: `npm start`
- `NODE_VERSION=20.19.5`
- `NODE_MODULES_CACHE=false`

After changing these values, use **Clear build cache & deploy**.
