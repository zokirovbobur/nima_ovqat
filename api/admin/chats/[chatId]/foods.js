import { requireManager } from "../../../../lib/admin-auth.js";
import { getChat } from "../../../../lib/chats.js";
import { DEFAULT_FOODS } from "../../../../lib/foods.js";
import { addFood, removeFood, renameFood, getScores, getRawFoodSets } from "../../../../lib/store.js";

export default async function handler(req, res) {
  const { chatId } = req.query;
  const userId = await requireManager(req, res, chatId);
  if (!userId) return;

  const chat = await getChat(chatId);
  if (!chat) {
    res.status(404).json({ error: "chat_not_found" });
    return;
  }

  if (req.method === "GET") {
    const defaults = DEFAULT_FOODS[chat.type] || DEFAULT_FOODS.lunch;
    const [{ suggested, excluded }, scores] = await Promise.all([
      getRawFoodSets(chatId),
      getScores(chatId),
    ]);
    const scoreMap = Object.fromEntries(scores.map((s) => [s.food, s.score]));
    const excludedSet = new Set(excluded);

    const items = Array.from(new Set([...defaults, ...suggested])).map((food) => ({
      food,
      source: defaults.includes(food) ? "default" : "suggested",
      excluded: excludedSet.has(food),
      score: scoreMap[food] || 0,
    }));

    res.status(200).json({ ok: true, foods: items });
    return;
  }

  if (req.method === "POST") {
    const { food } = req.body || {};
    if (!food || !food.trim()) {
      res.status(400).json({ error: "food_required" });
      return;
    }
    await addFood(chatId, food.trim());
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method === "PATCH") {
    const { oldFood, newFood } = req.body || {};
    if (!oldFood || !newFood || !newFood.trim()) {
      res.status(400).json({ error: "old_and_new_food_required" });
      return;
    }
    const defaults = DEFAULT_FOODS[chat.type] || DEFAULT_FOODS.lunch;
    await renameFood(chatId, oldFood, newFood.trim(), defaults.includes(oldFood));
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method === "DELETE") {
    const food = req.query.food || (req.body || {}).food;
    if (!food) {
      res.status(400).json({ error: "food_required" });
      return;
    }
    await removeFood(chatId, food);
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: "method_not_allowed" });
}
