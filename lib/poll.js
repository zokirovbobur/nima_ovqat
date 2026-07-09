// Telegram polls cap at 10 options; one slot is reserved for the
// "suggest your own" option appended in send-poll.js.
const MAX_OPTIONS = 9;

export const OTHER_OPTION = "➕ Boshqa (yozing /taklif orqali)";

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildPollOptions(allFoods, recentHistory, pending = []) {
  const pendingUnique = pending.filter((f) => !recentHistory.includes(f));
  const remainingSlots = Math.max(MAX_OPTIONS - pendingUnique.length, 0);

  const fresh = allFoods.filter(
    (f) => !recentHistory.includes(f) && !pendingUnique.includes(f)
  );
  const pool = fresh.length >= 2 ? fresh : allFoods.filter((f) => !pendingUnique.includes(f));

  return [...pendingUnique, ...shuffle(pool).slice(0, remainingSlots)];
}

export function pickWinners(options, votersPerOption) {
  const max = Math.max(...votersPerOption);
  if (max === 0) return [];
  return options.filter((_, i) => votersPerOption[i] === max);
}
