import { snapshot, insertHabit, toggleHabitDay, setImportance, deleteHabit, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET() { const s = await snapshot(); return ok({ habits: s.habits }); }
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.title) return err("title is required");
  const habit = { id: newId("habit"), owner: DEFAULT_USER, title: String(b.title), goalId: b.goalId ?? null, days: [], createdAt: stamp(), importance: ['low','medium','high'].includes(b.importance) ? b.importance : 'medium' };
  await insertHabit(habit);
  return ok(habit, 201);
}
export async function PATCH(req: Request) {
  const b = await body(req);
  if (b.importance && ['low','medium','high'].includes(b.importance)) {
    const h = await setImportance("habit", String(b.id ?? ""), b.importance);
    return h ? ok(h) : err("habit not found", 404);
  }
  const day = b.day ? String(b.day) : new Date().toISOString().slice(0, 10);
  const habit = await toggleHabitDay(String(b.id ?? ""), day);
  return habit ? ok(habit) : err("habit not found", 404);
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return (await deleteHabit(id)) ? ok({ deleted: id }) : err("habit not found", 404);
}
