import { parseCookies, verifySessionToken, SESSION_COOKIE_NAME } from "./session.js";
import { isManager, debugManagers } from "./managers.js";

export function getSessionUserId(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

export function requireSession(req, res) {
  const userId = getSessionUserId(req);
  if (!userId) {
    res.status(401).json({ error: "unauthorized" });
    return null;
  }
  return userId;
}

export async function requireManager(req, res, chatId) {
  const userId = requireSession(req, res);
  if (!userId) return null;
  const ok = await isManager(chatId, userId);
  if (!ok) {
    // TEMP debug: remove once the manager-check mismatch is diagnosed.
    const members = await debugManagers(chatId);
    res.status(403).json({ error: "forbidden", debug: { chatId, userId, members } });
    return null;
  }
  return userId;
}
