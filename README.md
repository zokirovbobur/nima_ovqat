# Nima ovqat 🍲

Ishxonada yoki oilada har kuni takrorlanadigan "nima yeymiz?" muhokamasini
qisqartirish uchun Telegram bot. Guruhga qo'shib qo'yasiz — u o'zi kunlik
so'rovnoma (poll) o'tkazadi, guruh a'zolari ovoz beradi, va bir necha daqiqadan
so'ng g'olib taom avtomatik e'lon qilinadi.

## Qanday ishlaydi

1. Botni ishxona yoki oilaviy guruhingizga qo'shing.
2. Guruhda `/sozlash lunch 11:00` (tushlik uchun) yoki `/sozlash dinner 12:00`
   (kechki ovqat uchun) deb yozing — bu guruh uchun so'rovnoma turi va vaqtini
   belgilaydi.
3. Belgilangan vaqtda bot avtomatik so'rovnoma yuboradi: "Bugun tushlikka
   qayerga chiqamiz / nima yeymiz?" yoki "Bugun kechqurunga nima
   tayyorlaymiz?" kabi savol bilan, bir nechta taom variantlari orasidan
   tanlash uchun.
4. Guruh a'zolari ovoz beradi. Agar ro'yxatda yo'q taom istasangiz, "➕ Boshqa"
   variantini tanlang — bot sizdan taom nomini so'raydi, shunchaki javob
   qiling (reply), u darhol keyingi so'rovnomaga qo'shiladi.
5. ~30 daqiqadan so'ng so'rovnoma avtomatik yopiladi va eng ko'p ovoz olgan
   taom e'lon qilinadi.

## Foydali buyruqlar

- `/sozlash lunch 11:00` — tushlik turidagi kunlik so'rovnoma, soat 11:00 da (Toshkent vaqti)
- `/sozlash dinner 12:00` — kechki ovqat turidagi so'rovnoma
- `/holat` — guruhning joriy sozlamalarini ko'rish
- `/toxtat` — kunlik so'rovnomalarni to'xtatish
- `/taklif <taom nomi>` — yangi taom taklif qilish, masalan `/taklif lag'mon`
- `/royxat` — hozirgi taomlar ro'yxatini ko'rish
- `/kirish` — (botga shaxsiy xabarda) o'zingiz sozlagan guruhlarni veb admin
  panel orqali boshqarish uchun bir martalik kirish kodi olish

Vaqt eng yaqin 15 daqiqaga yaxlitlanadi. Oxirgi 3 kunda g'olib bo'lgan taom
keyingi so'rovnomalarda takrorlanmaydi — shunday qilib doim yangi variantlar
taklif etiladi.
