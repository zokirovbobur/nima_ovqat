import { requireSession } from "../../lib/admin-auth.js";
import { listManagedChatIds } from "../../lib/managers.js";
import { getChat, formatMinuteOfDay } from "../../lib/chats.js";

export default async function handler(req, res) {
  const userId = requireSession(req, res);
  if (!userId) return;

  const chatIds = await listManagedChatIds(userId);
  const chats = (
    await Promise.all(
      chatIds.map(async (chatId) => {
        const chat = await getChat(chatId);
        if (!chat) return null;
        return { ...chat, timeLabel: formatMinuteOfDay(chat.time) };
      })
    )
  ).filter(Boolean);

  res.status(200).json({ ok: true, userId, chats });
}
