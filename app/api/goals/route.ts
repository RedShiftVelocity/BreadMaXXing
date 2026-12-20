import { db, goalView, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, err, body } from "@/lib/http";

export async function GET() {
  return ok({ user: DEFAULT_USER, goals: db.goals.map(goalView) });
}
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.title) return err("title is required");
  const goal = {
    id: newId("goal"), owner: DEFAULT_USER, title: String(b.title),
    why: b.why ? String(b.why) : undefined,
    parentId: b.parentId ?? null, status: "active" as const, createdAt: stamp(),
  };
  db.goals.push(goal);
  if (b.parentId) db.relations.push({ id: newId("rel"), fromType: "subgoal", fromId: goal.id, toType: "goal", toId: b.parentId, type: "part-of" });
  if (b.primaryMetric?.name) {
    db.metrics.push({
      id: newId("metric"), goalId: goal.id, role: "primary",
      name: String(b.primaryMetric.name), unit: String(b.primaryMetric.unit ?? ""),
      start: Number(b.primaryMetric.start ?? 0), current: Number(b.primaryMetric.current ?? b.primaryMetric.start ?? 0),
      target: Number(b.primaryMetric.target ?? 100), logs: [],
    });
  }
  for (const m of b.secondaryMetrics ?? []) {
    if (!m?.name) continue;
    db.metrics.push({
      id: newId("metric"), goalId: goal.id, role: "secondary",
      name: String(m.name), unit: String(m.unit ?? ""),
      start: Number(m.start ?? 0), current: Number(m.current ?? m.start ?? 0),
      target: Number(m.target ?? 100), logs: [],
    });
  }
  return ok(goalView(goal), 201);
}
