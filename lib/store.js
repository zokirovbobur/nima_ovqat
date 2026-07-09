import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

const KEY_PREFIX = "nima_ovqat:";
const HISTORY_LIMIT = 14;
const HISTORY_AVOID_DAYS = 3;

function key(name) {
  return `${KEY_PREFIX}${name}`;
}

export async function getFoods(groupKey, defaults) {
  const suggested = (await redis.smembers(key(`foods:${groupKey}`))) || [];
  return Array.from(new Set([...defaults, ...suggested]));
}

export async function addFood(groupKey, name) {
  await redis.sadd(key(`foods:${groupKey}`), name);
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
