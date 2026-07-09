import { stopPoll, sendMessage } from "./telegram.js";
import { getOpenPoll, clearOpenPoll, pushHistory, appendPollLog, incrScore } from "./store.js";
import { pickWinners, OTHER_OPTION } from "./poll.js";

export async function closePollForChat(chat) {
  const open = await getOpenPoll(chat.chatId);
  if (!open) return;

  const stopped = await stopPoll(open.chatId, open.messageId);
  const allTexts = stopped.options.map((o) => o.text);
  const allVotes = stopped.options.map((o) => o.voter_count);

  const foodTexts = [];
  const foodVotes = [];
  allTexts.forEach((text, i) => {
    if (text === OTHER_OPTION) return;
    foodTexts.push(text);
    foodVotes.push(allVotes[i]);
  });

  const winners = pickWinners(foodTexts, foodVotes);

  if (winners.length === 0) {
    await sendMessage(chat.chatId, "Hech kim ovoz bermadi 🙈 Ertaga qayta urinamiz.");
  } else if (winners.length === 1) {
    await sendMessage(chat.chatId, `🏆 Tanlov: *${winners[0]}*`, { parse_mode: "Markdown" });
  } else {
    await sendMessage(
      chat.chatId,
      `🏆 Bir nechta variant teng keldi: ${winners.join(", ")}. O'zingiz birini tanlang! 😄`
    );
  }

  await Promise.all(
    foodTexts.map((text, i) => (foodVotes[i] > 0 ? incrScore(chat.chatId, text, foodVotes[i]) : null))
  );

  await appendPollLog({
    chatId: chat.chatId,
    chatTitle: chat.title,
    type: chat.type,
    question: open.question,
    options: foodTexts,
    voterCounts: foodVotes,
    winners,
    sentAt: open.sentAt,
    closedAt: Date.now(),
  });

  await pushHistory(chat.chatId, winners.length > 0 ? winners : []);
  await clearOpenPoll(chat.chatId);
}
