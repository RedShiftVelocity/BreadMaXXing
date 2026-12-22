import { snapshot, insertMetric, deleteMetric, promoteMetric, setImportance, newId, progress } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET() {
  const s = await snapshot();
  return ok({ metrics: s.metrics.map((m) => ({ ...m, progress: progress(m) })) });
}
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.goalId || !b.name) return err("goalId and name are required");
  const s = await snapshot();
  if (!s.goals.some((g) => g.id === b.goalId)) return err("goal not found", 404);
  const role = b.role === "primary" ? "primary" : "secondary";
  if (role === "primary" && s.metrics.some((m) => m.goalId === b.goalId && m.role === "primary"))
    return err("goal already has a primary metric; promote instead", 409);
  const metric = {
    id: newId("metric"), goalId: b.goalId, role: role as "primary" | "secondary",
    name: String(b.name), unit: String(b.unit ?? ""),
    start: Number(b.start ?? 0), current: Number(b.current ?? b.start ?? 0),
    target: Number.isFinite(Number(b.target)) && b.target !== "" && b.target != null ? Number(b.target) : 0, logs: [], importance: ['low','medium','high'].includes(b.importance) ? b.importance : 'medium',
  };
  await insertMetric(metric);
  return ok({ ...metric, progress: progress(metric) }, 201);
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return (await deleteMetric(id)) ? ok({ deleted: id }) : err("metric not found", 404);
}
export async function PATCH(req: Request) {
  const b = await body(req);
  if (b.importance && b.id && ['low','medium','high'].includes(b.importance)) {
    const m = await setImportance("metric", String(b.id), b.importance);
    return m ? ok(m) : err("metric not found", 404);
  }
  if (b.promote && b.id) {
    const m = await promoteMetric(String(b.id));
    return m ? ok({ ...m, progress: progress(m) }) : err("metric not found", 404);
  }
  if (b.goalId && b.id) {
    const { moveMetric } = await import("@/lib/store");
    const m = await moveMetric(String(b.id), String(b.goalId));
    return m ? ok({ ...m, progress: progress(m) }) : err("metric not found", 404);
  }
  return err("nothing to patch");
}
