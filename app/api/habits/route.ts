import { snapshot, insertHabit, toggleHabitDay, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET() { const s = await snapshot(); return ok({ habits: s.habits }); }
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.title) return err("title is required");
  const habit = { id: newId("habit"), owner: DEFAULT_USER, title: String(b.title), goalId: b.goalId ?? null, days: [], createdAt: stamp() };
  await insertHabit(habit);
  return ok(habit, 201);
}
export async function PATCH(req: Request) {
  const b = await body(req);
  const day = b.day ? String(b.day) : new Date().toISOString().slice(0, 10);
  const habit = await toggleHabitDay(String(b.id ?? ""), day);
  return habit ? ok(habit) : err("habit not found", 404);
}
