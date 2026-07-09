import { listChatIds, getChat } from "../../lib/chats.js";
import { getOpenPoll } from "../../lib/store.js";
import { sendPollForChat } from "../../lib/send-poll.js";
import { closePollForChat } from "../../lib/close-poll.js";
import { isAuthorizedCron } from "../../lib/cron-auth.js";

const TICK_WINDOW_MINUTES = 15;

function tashkentMinuteOfDay(date = new Date()) {
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  return (utcMinutes + 5 * 60) % 1440;
}

export default async function handler(req, res) {
  if (!isAuthorizedCron(req)) return res.status(401).json({ error: "unauthorized" });

  const chatIds = await listChatIds();
  const now = tashkentMinuteOfDay();
  const results = [];

  for (const chatId of chatIds) {
    const chat = await getChat(chatId);
    if (!chat) continue;

    try {
      const open = await getOpenPoll(chatId);
      if (open && Date.now() - open.sentAt >= chat.closeAfterMinutes * 60 * 1000) {
        await closePollForChat(chat);
        results.push({ chatId, action: "closed" });
        continue;
      }

      if (!open) {
        const diff = ((now - chat.time) % 1440 + 1440) % 1440;
        if (diff < TICK_WINDOW_MINUTES) {
          await sendPollForChat(chat);
          results.push({ chatId, action: "sent" });
        }
      }
    } catch (err) {
      console.error(`[${chatId}] tick xatosi:`, err);
      results.push({ chatId, action: "error", message: err.message });
    }
  }

  res.status(200).json({ ok: true, checked: chatIds.length, results });
}
