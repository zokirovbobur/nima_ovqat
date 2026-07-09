import { sendMessage } from "../lib/telegram.js";
import { registerChat, getChat, unregisterChat, parseHHMM, formatMinuteOfDay } from "../lib/chats.js";
import { addFood, getFoods } from "../lib/store.js";
import { DEFAULT_FOODS } from "../lib/foods.js";

const HELP_TEXT = `Salom! Men *Nima ovqat* botiman 🍲 — istalgan guruhga qo'shib ishlatishingiz mumkin.

Sozlash:
/sozlash lunch 11:00 — "tushlikka nima yeymiz" turidagi kunlik so'rovnoma, soat 11:00 da (Toshkent vaqti)
/sozlash dinner 12:00 — "kechqurunga nima tayyorlaymiz" turidagi so'rovnoma
/holat — shu guruhning joriy sozlamalari
/toxtat — kunlik so'rovnomalarni to'xtatish

Boshqa buyruqlar:
/taklif <taom nomi> — yangi taom taklif qilish (masalan: /taklif lag'mon)
/royxat — hozirgi taomlar ro'yxatini ko'rish
/chatid — shu guruhning chat id raqami

Vaqt eng yaqin 15 daqiqaga yaxlitlanadi. So'rovnoma yuborilgach ~30 daqiqadan so'ng avtomatik yopiladi va g'olib taom e'lon qilinadi.`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(200).json({ ok: true });
    return;
  }

  if (
    process.env.WEBHOOK_SECRET &&
    req.headers["x-telegram-bot-api-secret-token"] !== process.env.WEBHOOK_SECRET
  ) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }

  const update = req.body;
  const message = update.message;
  if (!message || !message.text) {
    res.status(200).json({ ok: true });
    return;
  }

  const chatId = message.chat.id;
  const chatTitle = message.chat.title || message.chat.username || "shaxsiy chat";
  const text = message.text.trim();

  try {
    if (text === "/start" || text === "/help") {
      await sendMessage(chatId, HELP_TEXT, { parse_mode: "Markdown" });
    } else if (text === "/chatid") {
      await sendMessage(chatId, `Bu guruhning chat id: \`${chatId}\``, { parse_mode: "Markdown" });
    } else if (text.startsWith("/sozlash")) {
      const parts = text.split(/\s+/).slice(1);
      const type = parts[0];
      const timeStr = parts[1];
      if (!["lunch", "dinner"].includes(type) || !timeStr) {
        await sendMessage(
          chatId,
          "To'g'ri format: /sozlash lunch 11:00 yoki /sozlash dinner 12:00"
        );
      } else {
        const minuteOfDay = parseHHMM(timeStr);
        if (minuteOfDay === null) {
          await sendMessage(chatId, "Vaqt formati noto'g'ri. Masalan: 11:00");
        } else {
          const chat = await registerChat(chatId, chatTitle, type, minuteOfDay);
          await sendMessage(
            chatId,
            `✅ Sozlandi! Turi: ${type === "lunch" ? "tushlik" : "kechki ovqat"}, vaqti: ${formatMinuteOfDay(chat.time)} (Toshkent).`
          );
        }
      }
    } else if (text === "/holat") {
      const chat = await getChat(chatId);
      if (!chat) {
        await sendMessage(chatId, "Bu guruh hali sozlanmagan. /sozlash lunch 11:00 kabi buyruq bilan sozlang.");
      } else {
        await sendMessage(
          chatId,
          `Joriy sozlama:\nTuri: ${chat.type === "lunch" ? "tushlik" : "kechki ovqat"}\nVaqti: ${formatMinuteOfDay(chat.time)} (Toshkent)\nPoll yopilishi: ${chat.closeAfterMinutes} daqiqadan so'ng`
        );
      }
    } else if (text === "/toxtat") {
      await unregisterChat(chatId);
      await sendMessage(chatId, "Kunlik so'rovnomalar to'xtatildi. Qayta yoqish uchun /sozlash buyrug'ini yuboring.");
    } else if (text.startsWith("/taklif")) {
      const food = text.replace("/taklif", "").trim();
      if (!food) {
        await sendMessage(chatId, "Taom nomini yozing, masalan: /taklif lag'mon");
      } else {
        await addFood(chatId, food);
        await sendMessage(chatId, `✅ "${food}" ro'yxatga qo'shildi.`);
      }
    } else if (text === "/royxat") {
      const chat = await getChat(chatId);
      const defaults = DEFAULT_FOODS[chat?.type] || DEFAULT_FOODS.lunch;
      const foods = await getFoods(chatId, defaults);
      await sendMessage(chatId, `Taomlar ro'yxati:\n${foods.map((f) => `• ${f}`).join("\n")}`);
    }
  } catch (err) {
    console.error(err);
  }

  res.status(200).json({ ok: true });
}
