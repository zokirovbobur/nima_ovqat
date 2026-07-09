import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv({ automaticDeserialization: false });

const KEY_PREFIX = "nima_ovqat:";
const HISTORY_LIMIT = 14;
const HISTORY_AVOID_DAYS = 3;

function key(name) {
  return `${KEY_PREFIX}${name}`;
}

export async function getFoods(groupKey, defaults) {
  const [suggested, excluded] = await Promise.all([
    redis.smembers(key(`foods:${groupKey}`)),
    redis.smembers(key(`excluded:${groupKey}`)),
  ]);
  const excludedSet = new Set(excluded || []);
  return Array.from(new Set([...defaults, ...(suggested || [])])).filter(
    (f) => !excludedSet.has(f)
  );
}

export async function addFood(groupKey, name) {
  await redis.sadd(key(`foods:${groupKey}`), name);
  await redis.srem(key(`excluded:${groupKey}`), name);
}

export async function removeFood(groupKey, name) {
  // Suggested foods are removed outright; built-in defaults are hidden via
  // the exclusion set instead, since they live in code, not Redis.
  await redis.srem(key(`foods:${groupKey}`), name);
  await redis.sadd(key(`excluded:${groupKey}`), name);
}

export async function renameFood(groupKey, oldName, newName, wasDefault) {
  if (wasDefault) {
    // Built-in defaults live in code, not Redis: "renaming" one means
    // hiding the old default and suggesting the new name in its place.
    await redis.sadd(key(`excluded:${groupKey}`), oldName);
  } else {
    await redis.srem(key(`foods:${groupKey}`), oldName);
  }
  await redis.sadd(key(`foods:${groupKey}`), newName);
  await redis.srem(key(`excluded:${groupKey}`), newName);

  const score = await redis.zscore(key(`scores:${groupKey}`), oldName);
  if (score !== null) {
    await redis.zrem(key(`scores:${groupKey}`), oldName);
    await redis.zadd(key(`scores:${groupKey}`), { score: Number(score), member: newName });
  }
}

export async function getRawFoodSets(groupKey) {
  const [suggested, excluded] = await Promise.all([
    redis.smembers(key(`foods:${groupKey}`)),
    redis.smembers(key(`excluded:${groupKey}`)),
  ]);
  return { suggested: suggested || [], excluded: excluded || [] };
}

export async function getRecentHistory(groupKey) {
  const raw = (await redis.lrange(key(`history:${groupKey}`), 0, HISTORY_LIMIT - 1)) || [];
  const cutoff = Date.now() - HISTORY_AVOID_DAYS * 24 * 60 * 60 * 1000;
  return raw
    .map((item) => (typeof item === "string" ? JSON.parse(item) : item))
    .filter((item) => item.at >= cutoff)
    .map((item) => item.food);
}

export async function pushHistory(groupKey, foods) {
  const at = Date.now();
  const entries = foods.map((food) => JSON.stringify({ food, at }));
  if (entries.length === 0) return;
  await redis.lpush(key(`history:${groupKey}`), ...entries);
  await redis.ltrim(key(`history:${groupKey}`), 0, HISTORY_LIMIT - 1);
}

export async function setOpenPoll(groupKey, data) {
  await redis.set(key(`openpoll:${groupKey}`), JSON.stringify(data));
}

export async function getOpenPoll(groupKey) {
  const raw = await redis.get(key(`openpoll:${groupKey}`));
  if (!raw) return null;
  return typeof raw === "string" ? JSON.parse(raw) : raw;
}

export async function clearOpenPoll(groupKey) {
  await redis.del(key(`openpoll:${groupKey}`));
}

const LOG_LIMIT = 5000;

export async function appendPollLog(entry) {
  await redis.lpush(key("log:polls"), JSON.stringify(entry));
  await redis.ltrim(key("log:polls"), 0, LOG_LIMIT - 1);
}

export async function getPollLog(limit = 100) {
  const raw = (await redis.lrange(key("log:polls"), 0, limit - 1)) || [];
  return raw.map((item) => (typeof item === "string" ? JSON.parse(item) : item));
}

// Foods suggested via /taklif (or the admin panel) jump the queue: they are
// guaranteed a slot in the next poll instead of waiting for random selection.
export async function pushPending(groupKey, food) {
  await redis.lpush(key(`pending:${groupKey}`), food);
}

export async function popPending(groupKey, max) {
  const items = [];
  for (let i = 0; i < max; i++) {
    const item = await redis.rpop(key(`pending:${groupKey}`));
    if (!item) break;
    items.push(item);
  }
  return items;
}

// Score = cumulative votes a food has received, plus a +1 baseline the
// moment it's suggested. Used for admin-panel analytics/ranking.
export async function incrScore(groupKey, food, by = 1) {
  await redis.zincrby(key(`scores:${groupKey}`), by, food);
}

export async function getScores(groupKey) {
  const raw = (await redis.zrange(key(`scores:${groupKey}`), 0, -1, { withScores: true, rev: true })) || [];
  const result = [];
  for (let i = 0; i < raw.length; i += 2) {
    result.push({ food: raw[i], score: Number(raw[i + 1]) });
  }
  return result;
}

export async function setPollChatIndex(pollId, chatId, ttlSeconds) {
  await redis.set(key(`pollchat:${pollId}`), String(chatId), { ex: ttlSeconds });
}

export async function getChatIdByPollId(pollId) {
  return redis.get(key(`pollchat:${pollId}`));
}
