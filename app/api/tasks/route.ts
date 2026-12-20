import { db, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET() { return ok({ tasks: db.tasks }); }
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.title) return err("title is required");
  const task = { id: newId("task"), owner: DEFAULT_USER, title: String(b.title), goalId: b.goalId ?? null, done: false, createdAt: stamp() };
  db.tasks.push(task);
  if (b.tracksMetricId) db.relations.push({ id: newId("rel"), fromType: "task", fromId: task.id, toType: "metric", toId: b.tracksMetricId, type: "tracks" });
  return ok(task, 201);
}
export async function PATCH(req: Request) {
  const b = await body(req);
  const task = db.tasks.find((t) => t.id === b.id);
  if (!task) return err("task not found", 404);
  if (typeof b.done === "boolean") task.done = b.done;
  if (b.title) task.title = String(b.title);
  return ok(task);
}
