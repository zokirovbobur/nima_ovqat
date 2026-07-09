import { sendPoll, sendMessage } from "./telegram.js";
import {
  getFoods,
  getRecentHistory,
  setOpenPoll,
  getOpenPoll,
  popPending,
  setPollChatIndex,
} from "./store.js";
import { buildPollOptions, OTHER_OPTION } from "./poll.js";
import { DEFAULT_FOODS, QUESTIONS } from "./foods.js";

const MAX_PENDING_PER_POLL = 3;
const POLL_INDEX_TTL_SECONDS = 6 * 60 * 60; // generous buffer past closeAfterMinutes

export async function sendPollForChat(chat) {
  const existing = await getOpenPoll(chat.chatId);
  if (existing) {
    console.warn(`[${chat.chatId}] avval ochilgan poll hali yopilmagan, o'tkazib yuborildi.`);
    return;
  }

  const defaults = DEFAULT_FOODS[chat.type] || DEFAULT_FOODS.lunch;
  const foods = await getFoods(chat.chatId, defaults);
  const history = await getRecentHistory(chat.chatId);
  const pending = await popPending(chat.chatId, MAX_PENDING_PER_POLL);
  const options = buildPollOptions(foods, history, pending);

  if (options.length < 2) {
    await sendMessage(
      chat.chatId,
      "Taomlar ro'yxati juda qisqa, /taklif buyrug'i orqali yangi taom qo'shing."
    );
    return;
  }

  const question = chat.question || QUESTIONS[chat.type] || QUESTIONS.lunch;
  const telegramOptions = [...options, OTHER_OPTION];
  const poll = await sendPoll(chat.chatId, question, telegramOptions);

  await setOpenPoll(chat.chatId, {
    pollId: poll.poll.id,
    messageId: poll.message_id,
    chatId: chat.chatId,
    question,
    options,
    sentAt: Date.now(),
  });
  await setPollChatIndex(poll.poll.id, chat.chatId, POLL_INDEX_TTL_SECONDS);
}
