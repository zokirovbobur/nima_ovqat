import { requireManager } from "../../../../lib/admin-auth.js";
import { getChat, registerChat, unregisterChat, parseHHMM, formatMinuteOfDay } from "../../../../lib/chats.js";

export default async function handler(req, res) {
  const { chatId } = req.query;
  const userId = await requireManager(req, res, chatId);
  if (!userId) return;

  const chat = await getChat(chatId);
  if (!chat) {
    res.status(404).json({ error: "chat_not_found" });
    return;
  }

  if (req.method === "GET") {
    res.status(200).json({ ok: true, chat: { ...chat, timeLabel: formatMinuteOfDay(chat.time) } });
    return;
  }

  if (req.method === "PATCH") {
    const { type, time, question } = req.body || {};
    const newType = ["lunch", "dinner"].includes(type) ? type : chat.type;
    const newTime = time ? parseHHMM(time) : chat.time;
    if (newTime === null) {
      res.status(400).json({ error: "invalid_time" });
      return;
    }
    const newQuestion = question === undefined ? undefined : question.trim() || null;
    const updated = await registerChat(chatId, chat.title, newType, newTime, newQuestion);
    res.status(200).json({ ok: true, chat: { ...updated, timeLabel: formatMinuteOfDay(updated.time) } });
    return;
  }

  if (req.method === "DELETE") {
    await unregisterChat(chatId);
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: "method_not_allowed" });
}
