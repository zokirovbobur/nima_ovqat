import { sendPoll, sendMessage } from "./telegram.js";
import { getFoods, getRecentHistory, setOpenPoll, getOpenPoll } from "./store.js";
import { buildPollOptions } from "./poll.js";
import { DEFAULT_FOODS, QUESTIONS } from "./foods.js";

export async function sendPollForChat(chat) {
  const existing = await getOpenPoll(chat.chatId);
  if (existing) {
    console.warn(`[${chat.chatId}] avval ochilgan poll hali yopilmagan, o'tkazib yuborildi.`);
    return;
  }

  const defaults = DEFAULT_FOODS[chat.type] || DEFAULT_FOODS.lunch;
  const foods = await getFoods(chat.chatId, defaults);
  const history = await getRecentHistory(chat.chatId);
  const options = buildPollOptions(foods, history);

  if (options.length < 2) {
    await sendMessage(
      chat.chatId,
      "Taomlar ro'yxati juda qisqa, /taklif buyrug'i orqali yangi taom qo'shing."
    );
    return;
  }

  const question = QUESTIONS[chat.type] || QUESTIONS.lunch;
  const poll = await sendPoll(chat.chatId, question, options);

  await setOpenPoll(chat.chatId, {
    pollId: poll.poll.id,
    messageId: poll.message_id,
    chatId: chat.chatId,
    question,
    options,
    sentAt: Date.now(),
  });
}
