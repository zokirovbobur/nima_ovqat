import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv({ automaticDeserialization: false });
const KEY_PREFIX = "nima_ovqat:";
const OTP_TTL_SECONDS = 15 * 60;

function key(code) {
  return `${KEY_PREFIX}otp:${code}`;
}

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function generateOtp(userId, userInfo) {
  const code = randomCode();
  await redis.set(key(code), JSON.stringify({ userId: String(userId), ...userInfo }), {
    ex: OTP_TTL_SECONDS,
  });
  return code;
}

// One-time use: the code is deleted as soon as it's verified.
export async function verifyAndConsumeOtp(code) {
  const raw = await redis.get(key(code));
  if (!raw) return null;
  await redis.del(key(code));
  return typeof raw === "string" ? JSON.parse(raw) : raw;
}
