# Nima ovqat 🍲

Har qanday Telegram guruhiga qo'shib ishlatsa bo'ladigan bot: guruh o'zi
so'rovnoma turini (tushlik / kechki ovqat) va vaqtini sozlaydi, bot shu vaqtda
kunlik poll yuboradi, ~30 daqiqadan so'ng yopib g'olib taomni e'lon qiladi.
Har bir yopilgan poll natijasi (savol, variantlar, ovozlar, g'olib) keyinchalik
tahlil qilish uchun bazaga yoziladi.

## Guruhda sozlash

- `/sozlash lunch 11:00` — "tushlikka nima yeymiz" turidagi kunlik so'rovnoma, soat 11:00 da (Toshkent vaqti)
- `/sozlash dinner 12:00` — "kechqurunga nima tayyorlaymiz" turidagi so'rovnoma
- `/holat` — joriy sozlamalarni ko'rish
- `/toxtat` — kunlik so'rovnomalarni to'xtatish
- `/taklif <taom nomi>` — yangi taom qo'shish, masalan `/taklif lag'mon`. Bu
  taom **keyingi so'rovnomada albatta variant sifatida chiqadi** (navbatni
  kutmaydi) va darhol 1 ballik boshlang'ich reyting oladi.
- `/royxat` — hozirgi taomlar ro'yxati
- `/chatid` — shu guruhning chat id'si (ixtiyoriy, debug uchun)
- `/kirish` — (botga shaxsiy xabarda) admin panelga kirish uchun 15 daqiqalik
  bir martalik kod oladi

Vaqt eng yaqin 15 daqiqaga yaxlitlanadi. Oxirgi 3 kunda g'olib bo'lgan taom
keyingi pollarda takrorlanmaydi. Poll'ning oxirgi varianti doim
**"➕ Boshqa (yozing /taklif orqali)"** bo'ladi — Telegram poll'lari erkin matn
qabul qila olmaydi, shuning uchun buni tanlagan odamga bot "javob bering"
(force-reply) rejimida xabar yuboradi: odam shunchaki taom nomini **yozib
javob** qiladi (reply), `/taklif` buyrug'ini qo'lda yozish shart emas — bot
avtomatik ravishda uni ro'yxatga qo'shadi.

Poll savolining matni ham sozlanadi — standart holda turi bo'yicha
("tushlik" / "kechki ovqat") tayyor matn ishlatiladi, lekin admin panel
orqali har bir guruh uchun alohida matn yozib qo'yish mumkin.

## Arxitektura

- **Har bir guruh o'zi mustaqil** — botni istalgan odam istalgan guruhga
  qo'shib, `/sozlash` bilan yoqishi mumkin. Chat id'larni oldindan sozlash
  shart emas.
- **`/api/cron/tick`** — har 15 daqiqada chaqiriladigan yagona endpoint.
  Har bir ro'yxatdan o'tgan guruh uchun: agar poll ochish vaqti kelgan bo'lsa
  poll yuboradi, agar ochiq poll 30 daqiqadan oshgan bo'lsa uni yopib natijani
  e'lon qiladi.
- **Analitika**: har bir yopilgan poll `nima_ovqat:log:polls` ro'yxatiga
  (chat id, savol, variantlar, ovozlar, g'olib, vaqt) yoziladi — kelajakda bu
  ma'lumotni eksport qilib tahlil qilish yoki boshqa tizim (masalan foodtech
  integratsiya) bilan ishlatish mumkin. Hajm kattalashsa, bu logni to'liq
  SQL bazaga (masalan Postgres) ko'chirish tavsiya etiladi — Redis bu yerda
  faqat operatsion holat va oddiy log uchun ishlatilmoqda.

## Admin panel (`/admin`)

Har bir guruhni sozlagan odam (kim `/sozlash` buyrug'ini yuborgan bo'lsa) shu
guruhni veb orqali boshqarishi mumkin:

1. Botga (Telegram'da, guruhda emas — **shaxsiy chatda**) `/kirish` deb yozing
   → bot 15 daqiqalik bir martalik kod beradi.
2. `https://<vercel-domeningiz>/admin` sahifasini oching, kodni kiriting.
3. Kirgach — sozlagan barcha guruhlaringiz ro'yxati, har birining sozlamalari
   (turi/vaqti), taomlar ro'yxati (qo'shish/o'chirish — standart taomlarni
   ham "o'chirish" mumkin, ular butunlay o'chmaydi, faqat shu guruh uchun
   yashiriladi), va so'nggi natijalar tarixi/reytingi ko'rinadi.

Sessiya cookie 7 kun amal qiladi (kirish kodi esa faqat 15 daqiqa va bir marta
ishlatiladi). Buning uchun `ADMIN_SESSION_SECRET` environment variable kerak
(quyida).

## Muhim: Vercel Cron va tashqi scheduler

Vercel'ning **Hobby (bepul) tarifida** o'z Cron Jobs funksiyasi kuniga bir
marta ishga tushishga cheklangan, biroq bizga har 15 daqiqada tekshirish
kerak (chunki har bir guruh o'z vaqtini tanlaydi). Shuning uchun Vercel'ning
o'z cron funksiyasi o'rniga **tashqi bepul scheduler** ishlatiladi:

1. [cron-job.org](https://cron-job.org) da bepul ro'yxatdan o'ting
2. Yangi cron job yarating:
   - URL: `https://<vercel-domeningiz>/api/cron/tick`
   - Method: `POST`
   - Header: `Authorization: Bearer <CRON_SECRET>`
   - Interval: har 15 daqiqada
3. Saqlang — shu bilan tick avtomatik ishlab turadi.

## Sozlash bosqichlari

### 1. Bot yaratish
[@BotFather](https://t.me/BotFather) orqali `/newbot` bilan bot yarating,
tokenni saqlang.

### 2. Upstash Redis
Vercel loyihasida **Storage → Connect Database** orqali mavjud Upstash
Redis'ni ulang (yoki yangisini yarating) — `UPSTASH_REDIS_REST_URL` va
`UPSTASH_REDIS_REST_TOKEN` avtomatik qo'shiladi.

Barcha kalitlar `nima_ovqat:` prefiksi bilan saqlanadi, shuning uchun bir
Redis bazasini boshqa loyihalar bilan baham ko'rish xavfsiz.

### 3. Environment Variables
Vercel **Settings → Environment Variables** bo'limiga qo'shing:

- `BOT_TOKEN`
- `CRON_SECRET` — uzun tasodifiy satr
- `WEBHOOK_SECRET` — yana bir uzun tasodifiy satr
- `ADMIN_SESSION_SECRET` — admin panel sessiyalarini imzolash uchun uzun tasodifiy satr

Qo'shgandan so'ng **Redeploy** qiling.

### 4. Telegram webhook'ni o'rnatish

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -d "url=https://<vercel-domeningiz>/api/webhook" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

### 5. cron-job.org sozlash
Yuqoridagi "Muhim: Vercel Cron va tashqi scheduler" bo'limidagi qadamlarni
bajaring.

### 6. Guruhda sinash
Botni istalgan Telegram guruhiga admin sifatida qo'shing va guruhda
`/sozlash lunch 11:00` deb yozing. Shu bilan tayyor.

## Loyihaning tuzilishi

```
api/
  webhook.js          — Telegram yangiliklari (buyruqlar)
  cron/
    tick.js           — barcha ro'yxatdan o'tgan chatlarni tekshiradi:
                         poll yuborish / yopish
  admin/
    login.js, logout.js, me.js
    chats/[chatId]/foods.js       — taomlar CRUD
    chats/[chatId]/settings.js    — turi/vaqti, to'xtatish
    chats/[chatId]/analytics.js   — tarix va reyting
lib/
  telegram.js         — Telegram Bot API bilan ishlash
  store.js            — Upstash Redis: taomlar, tarix, ochiq poll, analitika logi, reyting
  chats.js            — guruhlarni ro'yxatdan o'tkazish/sozlash
  foods.js            — standart taomlar ro'yxati va savollar (lunch/dinner)
  poll.js             — poll variantlarini tanlash va g'olibni aniqlash
  send-poll.js        — poll yuborish logikasi
  close-poll.js       — poll yopish, e'lon qilish va logga yozish
  cron-auth.js        — /api/cron/tick uchun Bearer token tekshiruvi
  otp.js              — admin panel uchun bir martalik kod
  session.js          — admin panel sessiya cookie'lari
  managers.js         — qaysi foydalanuvchi qaysi guruhni boshqara oladi
  admin-auth.js        — admin API route'lari uchun autentifikatsiya helperi
public/
  admin/              — admin panel (statik HTML/CSS/JS, framework yo'q)
```
