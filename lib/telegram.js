const BOT_TOKEN = process.env.BOT_TOKEN;
const API_BASE = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function callTelegram(method, payload) {
  const res = await fetch(`${API_BASE}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(`Telegram API xatosi (${method}): ${data.description}`);
  }
  return data.result;
}

export function sendMessage(chatId, text, extra = {}) {
  return callTelegram("sendMessage", { chat_id: chatId, text, ...extra });
}

export function sendPoll(chatId, question, options, extra = {}) {
  return callTelegram("sendPoll", {
    chat_id: chatId,
    question,
    options,
    is_anonymous: false,
    allows_multiple_answers: true,
    ...extra,
  });
}

export function stopPoll(chatId, messageId) {
  return callTelegram("stopPoll", { chat_id: chatId, message_id: messageId });
}
