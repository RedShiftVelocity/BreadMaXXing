import { snapshot, goalView, connectionsOf, patchGoal, deleteGoal } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await snapshot();
  const goal = s.goals.find((g) => g.id === id);
  if (!goal) return err("goal not found", 404);
  return ok({ ...goalView(s, goal), connections: connectionsOf(s, goal.parentId ? "subgoal" : "goal", id) });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await body(req);
  const cadence = b.checkinCadence === null || ["daily", "weekly", "monthly"].includes(b.checkinCadence) ? b.checkinCadence : undefined;
  const goal = await patchGoal(id, {
    checkinCadence: cadence,
    status: b.status ? String(b.status) : undefined,
    title: b.title ? String(b.title) : undefined,
    why: b.why !== undefined ? String(b.why) : undefined,
    area: b.area !== undefined ? (b.area ? String(b.area) : null) : undefined,
    tags: Array.isArray(b.tags) ? b.tags.map(String) : undefined,
    favorite: typeof b.favorite === "boolean" ? b.favorite : undefined,
    deadline: b.deadline !== undefined ? (b.deadline ? String(b.deadline) : null) : undefined,
    importance: ['low','medium','high'].includes(b.importance) ? b.importance : undefined,
    color: b.color !== undefined ? (b.color ? String(b.color) : null) : undefined,
    years: Array.isArray(b.years) ? b.years.map(Number).filter(Boolean) : undefined,
    perpetual: typeof b.perpetual === 'boolean' ? b.perpetual : undefined,
    targetValue: b.targetValue !== undefined ? (b.targetValue === null || b.targetValue === "" ? null : Number(b.targetValue)) : undefined,
    targetMetricId: b.targetMetricId !== undefined ? (b.targetMetricId ? String(b.targetMetricId) : null) : undefined,
    targetDirection: b.targetDirection !== undefined ? (b.targetDirection ? String(b.targetDirection) : null) : undefined,
  });
  if (!goal) return err("goal not found", 404);
  const s = await snapshot();
  return ok(goalView(s, goal));
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (await deleteGoal(id)) ? ok({ deleted: id }) : err("goal not found", 404);
}
