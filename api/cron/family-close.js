import { GROUPS } from "../../lib/groups.js";
import { closePollForGroup } from "../../lib/close-poll.js";
import { isAuthorizedCron } from "../../lib/cron-auth.js";

export default async function handler(req, res) {
  if (!isAuthorizedCron(req)) return res.status(401).json({ error: "unauthorized" });
  await closePollForGroup(GROUPS.family);
  res.status(200).json({ ok: true });
}
