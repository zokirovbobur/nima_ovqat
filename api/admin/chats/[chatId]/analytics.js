import { requireManager } from "../../../../lib/admin-auth.js";
import { getPollLog, getScores } from "../../../../lib/store.js";

export default async function handler(req, res) {
  const { chatId } = req.query;
  const userId = await requireManager(req, res, chatId);
  if (!userId) return;

  const [fullLog, scores] = await Promise.all([getPollLog(500), getScores(chatId)]);
  const history = fullLog.filter((entry) => String(entry.chatId) === String(chatId));

  res.status(200).json({ ok: true, history, scores });
}
