import { sendPoll, sendMessage } from "./telegram.js";
import { getFoods, getRecentHistory, setOpenPoll, getOpenPoll } from "./store.js";
import { buildPollOptions } from "./poll.js";

export async function sendPollForGroup(group) {
  if (!group.chatId) {
    console.warn(`[${group.key}] chatId sozlanmagan, poll yuborilmadi.`);
    return;
  }

  const existing = await getOpenPoll(group.key);
  if (existing) {
    console.warn(`[${group.key}] avval ochilgan poll hali yopilmagan, o'tkazib yuborildi.`);
    return;
  }

  const foods = await getFoods(group.key, group.defaults);
  const history = await getRecentHistory(group.key);
  const options = buildPollOptions(foods, history);

  if (options.length < 2) {
    await sendMessage(
      group.chatId,
      "Taomlar ro'yxati juda qisqa, /taklif buyrug'i orqali yangi taom qo'shing."
    );
    return;
  }

  const poll = await sendPoll(group.chatId, group.question, options);

  await setOpenPoll(group.key, {
    pollId: poll.poll.id,
    messageId: poll.message_id,
    chatId: group.chatId,
    options,
  });
}
