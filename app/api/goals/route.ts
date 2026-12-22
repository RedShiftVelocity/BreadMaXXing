import { snapshot, goalView, insertGoal, insertMetric, insertRelation, newId, stamp, DEFAULT_USER, usingNeon } from "@/lib/store";
import { ok, err, body } from "@/lib/http";

export async function GET() {
  const s = await snapshot();
  return ok({ user: DEFAULT_USER, storage: usingNeon() ? "neon" : "memory", goals: s.goals.map((g) => goalView(s, g)) });
}
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.title) return err("title is required");
  const goal = {
    id: newId("goal"), owner: DEFAULT_USER, title: String(b.title),
    why: b.why ? String(b.why) : undefined,
    parentId: b.parentId ?? null, status: "active" as const, createdAt: stamp(),
    deadline: b.deadline ? String(b.deadline) : null,
    importance: ['low','medium','high'].includes(b.importance) ? b.importance : 'medium',
    color: b.color ? String(b.color) : null,
    years: Array.isArray(b.years) ? b.years.map(Number).filter(Boolean) : [],
    perpetual: Boolean(b.perpetual),
    targetValue: b.targetValue != null && b.targetValue !== "" ? Number(b.targetValue) : null,
    targetMetricId: b.targetMetricId ? String(b.targetMetricId) : null,
    targetDirection: b.targetDirection ? String(b.targetDirection) : null,
  };
  await insertGoal(goal);
  if (b.parentId) await insertRelation({ id: newId("rel"), fromType: "subgoal", fromId: goal.id, toType: "goal", toId: b.parentId, type: "part-of" });
  const mk = (m: any, role: "primary" | "secondary") => ({
    id: newId("metric"), goalId: goal.id, role,
    name: String(m.name), unit: String(m.unit ?? ""),
    start: Number(m.start ?? 0), current: Number(m.current ?? m.start ?? 0),
    target: Number.isFinite(Number(m.target)) && m.target !== "" && m.target != null ? Number(m.target) : 0, logs: [],
  });
  if (b.primaryMetric?.name) await insertMetric(mk(b.primaryMetric, "primary"));
  for (const m of b.secondaryMetrics ?? []) if (m?.name) await insertMetric(mk(m, "secondary"));
  const s = await snapshot();
  return ok(goalView(s, s.goals.find((x) => x.id === goal.id) ?? goal), 201);
}
