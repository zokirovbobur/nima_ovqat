import { sendMessage } from "../lib/telegram.js";
import { registerChat, getChat, unregisterChat, parseHHMM, formatMinuteOfDay } from "../lib/chats.js";
import { addFood, getFoods, pushPending, incrScore, getOpenPoll, getChatIdByPollId } from "../lib/store.js";
import { DEFAULT_FOODS } from "../lib/foods.js";
import { addManager } from "../lib/managers.js";
import { generateOtp } from "../lib/otp.js";

const FOOD_PROMPT_MARKER = "🍽 Taom nomini shu xabarga javob (reply) qilib yozing:";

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
/kirish — (shaxsiy chatda) admin panelga kirish uchun bir martalik kod olish

Vaqt eng yaqin 15 daqiqaga yaxlitlanadi. So'rovnoma yuborilgach ~30 daqiqadan so'ng avtomatik yopiladi va g'olib taom e'lon qilinadi.`;

async function submitFood(chatId, food) {
  await addFood(chatId, food);
  await pushPending(chatId, food);
  await incrScore(chatId, food, 1);
  await sendMessage(chatId, `✅ "${food}" ro'yxatga qo'shildi va keyingi so'rovnomada albatta ko'rinadi.`);
}

async function handleCommand(message) {
  const chatId = message.chat.id;
  const chatTitle = message.chat.title || message.chat.username || "shaxsiy chat";
  const text = message.text.trim();

  if (text === "/start" || text === "/help") {
    await sendMessage(chatId, HELP_TEXT, { parse_mode: "Markdown" });
  } else if (text === "/kirish") {
    if (message.chat.type !== "private") {
      await sendMessage(chatId, "Bu buyruq faqat botga shaxsiy xabarda ishlaydi. Botga DM yozing: /kirish");
      return;
    }
    const code = await generateOtp(message.from.id, {
      firstName: message.from.first_name,
      username: message.from.username,
    });
    await sendMessage(
      chatId,
      `Admin panelga kirish kodi: \`${code}\`\n\nBu kod 15 daqiqa amal qiladi.`,
      { parse_mode: "Markdown" }
    );
  } else if (text === "/chatid") {
    await sendMessage(chatId, `Bu guruhning chat id: \`${chatId}\``, { parse_mode: "Markdown" });
  } else if (text.startsWith("/sozlash")) {
    const parts = text.split(/\s+/).slice(1);
    const type = parts[0];
    const timeStr = parts[1];
    if (!["lunch", "dinner"].includes(type) || !timeStr) {
      await sendMessage(chatId, "To'g'ri format: /sozlash lunch 11:00 yoki /sozlash dinner 12:00");
    } else {
      const minuteOfDay = parseHHMM(timeStr);
      if (minuteOfDay === null) {
        await sendMessage(chatId, "Vaqt formati noto'g'ri. Masalan: 11:00");
      } else {
        const chat = await registerChat(chatId, chatTitle, type, minuteOfDay);
        await addManager(chatId, message.from);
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
      await submitFood(chatId, food);
    }
  } else if (text === "/royxat") {
    const chat = await getChat(chatId);
    const defaults = DEFAULT_FOODS[chat?.type] || DEFAULT_FOODS.lunch;
    const foods = await getFoods(chatId, defaults);
    await sendMessage(chatId, `Taomlar ro'yxati:\n${foods.map((f) => `• ${f}`).join("\n")}`);
  }
}

// True when this message is a reply to our own "type the food" force-reply
// prompt, meaning its text should be treated as a food suggestion rather
// than a normal chat message or command.
function isFoodPromptReply(message) {
  const replied = message.reply_to_message;
  return Boolean(replied?.text?.startsWith(FOOD_PROMPT_MARKER));
}

async function handlePollAnswer(pollAnswer) {
  const chatId = await getChatIdByPollId(pollAnswer.poll_id);
  if (!chatId) return;

  const open = await getOpenPoll(chatId);
  if (!open) return;

  const otherIndex = open.options.length; // OTHER_OPTION is always appended last
  if (!pollAnswer.option_ids.includes(otherIndex)) return;

  const voter = pollAnswer.user;
  const mention = voter?.username ? `@${voter.username}` : voter?.first_name || "Foydalanuvchi";
  await sendMessage(chatId, `${FOOD_PROMPT_MARKER} (${mention})`, {
    reply_markup: { force_reply: true, selective: true },
  });
}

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

  try {
    if (update.message?.text) {
      if (isFoodPromptReply(update.message)) {
        await submitFood(update.message.chat.id, update.message.text.trim());
      } else {
        await handleCommand(update.message);
      }
    } else if (update.poll_answer) {
      await handlePollAnswer(update.poll_answer);
    }
  } catch (err) {
    console.error(err);
  }

  res.status(200).json({ ok: true });
}
