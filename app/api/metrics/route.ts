import { db, newId, progress } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET() {
  return ok({ metrics: db.metrics.map((m) => ({ ...m, progress: progress(m) })) });
}
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.goalId || !b.name) return err("goalId and name are required");
  if (!db.goals.some((g) => g.id === b.goalId)) return err("goal not found", 404);
  const role = b.role === "primary" ? "primary" : "secondary";
  if (role === "primary" && db.metrics.some((m) => m.goalId === b.goalId && m.role === "primary"))
    return err("goal already has a primary metric; promote instead", 409);
  const metric = {
    id: newId("metric"), goalId: b.goalId, role: role as "primary" | "secondary",
    name: String(b.name), unit: String(b.unit ?? ""),
    start: Number(b.start ?? 0), current: Number(b.current ?? b.start ?? 0),
    target: Number(b.target ?? 100), logs: [],
  };
  db.metrics.push(metric);
  return ok({ ...metric, progress: progress(metric) }, 201);
}
