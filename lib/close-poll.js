import { stopPoll, sendMessage } from "./telegram.js";
import { getOpenPoll, clearOpenPoll, pushHistory, appendPollLog } from "./store.js";
import { pickWinners } from "./poll.js";

export async function closePollForChat(chat) {
  const open = await getOpenPoll(chat.chatId);
  if (!open) return;

  const stopped = await stopPoll(open.chatId, open.messageId);
  const votersPerOption = stopped.options.map((o) => o.voter_count);
  const optionTexts = stopped.options.map((o) => o.text);
  const winners = pickWinners(optionTexts, votersPerOption);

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

  await appendPollLog({
    chatId: chat.chatId,
    chatTitle: chat.title,
    type: chat.type,
    question: open.question,
    options: optionTexts,
    voterCounts: votersPerOption,
    winners,
    sentAt: open.sentAt,
    closedAt: Date.now(),
  });

  await pushHistory(chat.chatId, winners.length > 0 ? winners : []);
  await clearOpenPoll(chat.chatId);
}
