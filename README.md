# Solana Radar X — Mongo Bridge

خدمة صغيرة جدًا، بلا أي منطق أعمال، مهمتها الوحيدة تنفيذ 4 عمليات على MongoDB
(insertOne, updateOne, findOne, find) نيابة عن Cloudflare Worker — لأن Data API
التابعة لـ MongoDB نفسها أُوقفت نهائيًا في 30 سبتمبر 2025.

## التشغيل

```bash
cp .env.example .env
# عدّل MONGO_URI و BRIDGE_API_KEY داخل .env
npm install
npm start
```

## النشر على Render

1. ارفع هذا المجلد كـ repo على GitHub.
2. Render → New → Web Service → اختر الـ repo.
3. Build Command: `npm install` — Start Command: `npm start`
4. أضف متغيرات البيئة: `MONGO_URI`, `MONGO_DATABASE`, `BRIDGE_API_KEY`.
5. بعد النشر، تحقق: `curl https://<اسم-الخدمة>.onrender.com/health`

القيمة التي تختارها لـ `BRIDGE_API_KEY` يجب أن تُستخدم بالضبط نفسها لاحقًا
كـ `MONGO_BRIDGE_API_KEY` في مشروع Cloudflare.
