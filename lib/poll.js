const MAX_OPTIONS = 10;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildPollOptions(allFoods, recentHistory) {
  const fresh = allFoods.filter((f) => !recentHistory.includes(f));
  const pool = fresh.length >= 2 ? fresh : allFoods;
  return shuffle(pool).slice(0, MAX_OPTIONS);
}

export function pickWinners(options, votersPerOption) {
  const max = Math.max(...votersPerOption);
  if (max === 0) return [];
  return options.filter((_, i) => votersPerOption[i] === max);
}
