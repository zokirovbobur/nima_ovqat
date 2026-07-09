import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();
const KEY_PREFIX = "nima_ovqat:";

function key(name) {
  return `${KEY_PREFIX}${name}`;
}

export async function addManager(chatId, user) {
  const userId = String(user.id);
  await Promise.all([
    redis.sadd(key(`managers:${chatId}`), userId),
    redis.sadd(key(`managed_chats:${userId}`), String(chatId)),
    redis.set(
      key(`userinfo:${userId}`),
      JSON.stringify({ firstName: user.first_name, username: user.username })
    ),
  ]);
}

export async function listManagedChatIds(userId) {
  return (await redis.smembers(key(`managed_chats:${userId}`))) || [];
}

export async function isManager(chatId, userId) {
  const members = (await redis.smembers(key(`managers:${chatId}`))) || [];
  return members.includes(String(userId));
}

// TEMP debug helper: remove once the manager-check mismatch is diagnosed.
export async function debugManagers(chatId) {
  return (await redis.smembers(key(`managers:${chatId}`))) || [];
}
