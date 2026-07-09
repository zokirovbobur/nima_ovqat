import { sendMessage } from "../lib/telegram.js";
import { findGroupByChatId } from "../lib/groups.js";
import { addFood, getFoods } from "../lib/store.js";

const HELP_TEXT = `Salom! Men *Nima ovqat* botiman 🍲

Buyruqlar:
/taklif <taom nomi> — yangi taom taklif qilish (masalan: /taklif lag'mon)
/royxat — hozirgi taomlar ro'yxatini ko'rish
/chatid — shu guruhning chat id raqamini ko'rsatadi (sozlash uchun kerak)

Men har kuni belgilangan vaqtda so'rovnoma (poll) yuboraman, siz ovoz berasiz, biroz vaqtdan so'ng g'olib taomni e'lon qilaman.`;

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
  const text = message.text.trim();

  try {
    if (text === "/start" || text === "/help") {
      await sendMessage(chatId, HELP_TEXT, { parse_mode: "Markdown" });
    } else if (text === "/chatid") {
      await sendMessage(chatId, `Bu guruhning chat id: \`${chatId}\``, { parse_mode: "Markdown" });
    } else if (text.startsWith("/taklif")) {
      const group = findGroupByChatId(chatId);
      if (!group) {
        await sendMessage(chatId, "Bu guruh hali sozlanmagan. /chatid orqali id oling va env sozlamalariga qo'shing.");
      } else {
        const food = text.replace("/taklif", "").trim();
        if (!food) {
          await sendMessage(chatId, "Taom nomini yozing, masalan: /taklif lag'mon");
        } else {
          await addFood(group.key, food);
          await sendMessage(chatId, `✅ "${food}" ro'yxatga qo'shildi.`);
        }
      }
    } else if (text === "/royxat") {
      const group = findGroupByChatId(chatId);
      if (!group) {
        await sendMessage(chatId, "Bu guruh hali sozlanmagan.");
      } else {
        const foods = await getFoods(group.key, group.defaults);
        await sendMessage(chatId, `Taomlar ro'yxati:\n${foods.map((f) => `• ${f}`).join("\n")}`);
      }
    }
  } catch (err) {
    console.error(err);
  }

  res.status(200).json({ ok: true });
}
