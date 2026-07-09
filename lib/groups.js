import { DEFAULT_FOODS } from "./foods.js";

export const GROUPS = {
  office: {
    key: "office",
    chatId: process.env.OFFICE_CHAT_ID,
    question: "Bugun tushlikka qayerga chiqamiz / nima yeymiz? 🍽",
    defaults: DEFAULT_FOODS.office,
  },
  family: {
    key: "family",
    chatId: process.env.FAMILY_CHAT_ID,
    question: "Bugun kechqurunga nima tayyorlaymiz? 🍲",
    defaults: DEFAULT_FOODS.family,
  },
};

export function findGroupByChatId(chatId) {
  return Object.values(GROUPS).find(
    (g) => String(g.chatId) === String(chatId)
  );
}
