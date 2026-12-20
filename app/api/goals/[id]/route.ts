import { snapshot, goalView, connectionsOf, patchGoal } from "@/lib/store";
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
  const goal = await patchGoal(id, { checkinCadence: cadence, status: b.status ? String(b.status) : undefined });
  if (!goal) return err("goal not found", 404);
  const s = await snapshot();
  return ok(goalView(s, goal));
}
