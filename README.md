# Nima ovqat 🍲

Ishxona guruhida "bugun tushlikka nima yeymiz" va oilaviy guruhda "kechqurunga nima
tayyorlaymiz" degan savollarga har kuni avtomatik so'rovnoma (poll) o'tkazadigan
Telegram bot. Guruh a'zolari ovoz beradi, bot belgilangan vaqtdan so'ng pollni
yopib, g'olib taomni e'lon qiladi — shu bilan ovqat tanlashga ketadigan vaqt
qisqaradi.

## Qanday ishlaydi

- Har kuni **11:00** (Toshkent vaqti) ishxona guruhiga tushlik bo'yicha poll yuboriladi.
- Har kuni **11:30** o'sha poll yopiladi va g'olib taom e'lon qilinadi.
- Har kuni **12:00** oilaviy guruhga kechki ovqat bo'yicha poll yuboriladi.
- Har kuni **12:30** o'sha poll yopiladi va g'olib taom e'lon qilinadi.
- Guruh a'zolari `/taklif <taom nomi>` orqali istalgan vaqtda yangi taom qo'shishi
  mumkin — u keyingi pollarda variant sifatida chiqadi.
- Oxirgi 3 kun ichida g'olib bo'lgan taomlar keyingi pollarda takrorlanmaydi
  (bir xillikdan qochish uchun).

Yuqoridagi vaqtlarni `vercel.json` faylidagi `crons` bo'limida o'zgartirishingiz
mumkin (vaqtlar UTC bo'yicha, Toshkent = UTC+5).

## Buyruqlar

- `/start`, `/help` — yordam matni
- `/chatid` — shu guruhning chat id'sini ko'rsatadi (sozlash uchun kerak)
- `/taklif <taom nomi>` — yangi taom qo'shish, masalan `/taklif lag'mon`
- `/royxat` — hozirgi taomlar ro'yxatini ko'rsatish

## Sozlash bosqichlari

### 1. Bot yaratish
Telegramda [@BotFather](https://t.me/BotFather) bilan gaplashib `/newbot` buyrug'i
orqali bot yarating va tokenni saqlab qo'ying.

Botni guruhlarga qo'shganda xabarlarni o'qiy olishi uchun BotFather'da
`/setprivacy` → `Disable` qilib qo'ying (aks holda bot faqat `/` bilan boshlangan
buyruqlarni ko'radi, bu bizga yetarli, lekin kelajakda kerak bo'lsa moslashuvchan
bo'ladi).

### 2. Upstash Redis (bepul)
[upstash.com](https://upstash.com) saytida ro'yxatdan o'ting, yangi Redis
database yarating (region: istalgan) va **REST URL** hamda **REST TOKEN**
qiymatlarini nusxalab oling.

### 3. Loyihani Vercel'ga deploy qilish
Bu repo'ni Vercel'ga ulang (Vercel dashboard → Add New Project → GitHub repo
tanlang). Environment Variables bo'limiga quyidagilarni kiriting
(`.env.example` faylidagi ro'yxat bo'yicha):

- `BOT_TOKEN`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `CRON_SECRET` — o'zingiz o'ylab topgan istalgan uzun tasodifiy satr
- `WEBHOOK_SECRET` — o'zingiz o'ylab topgan istalgan uzun tasodifiy satr
- `OFFICE_CHAT_ID`, `FAMILY_CHAT_ID` — hozircha bo'sh qoldiring, 4-qadamda to'ldiramiz

Deploy qiling.

### 4. Guruh chat id'larini olish
Botni ishxona guruhiga admin sifatida qo'shing, guruhda `/chatid` deb yozing —
bot chat id'ni javob qiladi (odatda manfiy son, masalan `-1001234567890`). Xuddi
shu narsani oilaviy guruhda ham qiling.

Olingan id'larni Vercel'dagi `OFFICE_CHAT_ID` va `FAMILY_CHAT_ID` o'zgaruvchilariga
qo'ying va qayta deploy qiling (yoki "Redeploy" tugmasini bosing).

### 5. Telegram webhook'ni o'rnatish
Terminalda (o'z qiymatlaringiz bilan almashtiring):

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d "url=https://<vercel-domeningiz>/api/webhook" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

Muvaffaqiyatli bo'lsa `{"ok":true,"result":true,...}` qaytadi.

### 6. Tayyor!
Endi bot belgilangan vaqtlarda avtomatik poll yuboradi. Vaqtlarni o'zgartirish
uchun `vercel.json` dagi `crons` qiymatlarini tahrirlab, qayta deploy qiling.

## Loyihaning tuzilishi

```
api/
  webhook.js          — Telegram yangiliklari (buyruqlar)
  cron/
    office-poll.js    — ishxonaga poll yuborish
    office-close.js   — ishxona pollini yopish va g'olibni e'lon qilish
    family-poll.js    — oilaga poll yuborish
    family-close.js   — oila pollini yopish va g'olibni e'lon qilish
lib/
  telegram.js         — Telegram Bot API bilan ishlash
  store.js            — Upstash Redis orqali ma'lumotlarni saqlash
  foods.js            — standart taomlar ro'yxati
  groups.js           — guruhlar konfiguratsiyasi
  poll.js             — poll variantlarini tanlash va g'olibni aniqlash
  send-poll.js        — poll yuborish logikasi
  close-poll.js        — poll yopish va e'lon qilish logikasi
```
