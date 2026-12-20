import { snapshot, insertTask, patchTask, insertRelation, deleteTask, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET() { const s = await snapshot(); return ok({ tasks: s.tasks }); }
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.title) return err("title is required");
  const task = { id: newId("task"), owner: DEFAULT_USER, title: String(b.title), goalId: b.goalId ?? null, done: false, createdAt: stamp() };
  await insertTask(task);
  if (b.tracksMetricId) await insertRelation({ id: newId("rel"), fromType: "task", fromId: task.id, toType: "metric", toId: b.tracksMetricId, type: "tracks" });
  return ok(task, 201);
}
export async function PATCH(req: Request) {
  const b = await body(req);
  const task = await patchTask(String(b.id ?? ""), { done: typeof b.done === "boolean" ? b.done : undefined, title: b.title ? String(b.title) : undefined });
  return task ? ok(task) : err("task not found", 404);
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return (await deleteTask(id)) ? ok({ deleted: id }) : err("task not found", 404);
}
