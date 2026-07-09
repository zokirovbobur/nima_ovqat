import { verifyAndConsumeOtp } from "../../lib/otp.js";
import { createSessionToken, setSessionCookie } from "../../lib/session.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const { code } = req.body || {};
  if (!code) {
    res.status(400).json({ error: "code_required" });
    return;
  }

  const data = await verifyAndConsumeOtp(String(code).trim());
  if (!data) {
    res.status(401).json({ error: "invalid_or_expired_code" });
    return;
  }

  const token = createSessionToken(data.userId);
  setSessionCookie(res, token);
  res.status(200).json({ ok: true, userId: data.userId });
}
