import { stopPoll, sendMessage } from "./telegram.js";
import { getOpenPoll, clearOpenPoll, pushHistory } from "./store.js";
import { pickWinners } from "./poll.js";

export async function closePollForGroup(group) {
  const open = await getOpenPoll(group.key);
  if (!open) return;

  const stopped = await stopPoll(open.chatId, open.messageId);
  const votersPerOption = stopped.options.map((o) => o.voter_count);
  const optionTexts = stopped.options.map((o) => o.text);
  const winners = pickWinners(optionTexts, votersPerOption);

  if (winners.length === 0) {
    await sendMessage(group.chatId, "Hech kim ovoz bermadi 🙈 Ertaga qayta urinamiz.");
  } else if (winners.length === 1) {
    await sendMessage(group.chatId, `🏆 Tanlov: *${winners[0]}*`, { parse_mode: "Markdown" });
  } else {
    await sendMessage(
      group.chatId,
      `🏆 Bir nechta variant teng keldi: ${winners.join(", ")}. O'zingiz birini tanlang! 😄`
    );
  }

  await pushHistory(group.key, winners.length > 0 ? winners : []);
  await clearOpenPoll(group.key);
}
