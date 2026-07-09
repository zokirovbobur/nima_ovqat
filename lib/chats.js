import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv({ automaticDeserialization: false });
const KEY_PREFIX = "nima_ovqat:";

function key(name) {
  return `${KEY_PREFIX}${name}`;
}

function roundTo15(minuteOfDay) {
  return Math.round(minuteOfDay / 15) * 15 % 1440;
}

export function parseHHMM(str) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(str.trim());
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (hours > 23 || minutes > 59) return null;
  return roundTo15(hours * 60 + minutes);
}

export function formatMinuteOfDay(minuteOfDay) {
  const h = Math.floor(minuteOfDay / 60);
  const m = minuteOfDay % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function registerChat(chatId, title, type, timeMinuteOfDay, question) {
  const existing = await getChat(chatId);
  const chat = {
    chatId: String(chatId),
    title,
    type,
    time: timeMinuteOfDay,
    question: question !== undefined ? question || null : existing?.question || null,
    closeAfterMinutes: 30,
    createdAt: existing?.createdAt || Date.now(),
  };
  await redis.set(key(`chat:${chatId}`), JSON.stringify(chat));
  await redis.sadd(key("chats"), String(chatId));
  return chat;
}

export async function getChat(chatId) {
  const raw = await redis.get(key(`chat:${chatId}`));
  if (!raw) return null;
  return typeof raw === "string" ? JSON.parse(raw) : raw;
}

export async function unregisterChat(chatId) {
  await redis.del(key(`chat:${chatId}`));
  await redis.srem(key("chats"), String(chatId));
}

export async function listChatIds() {
  return (await redis.smembers(key("chats"))) || [];
}
