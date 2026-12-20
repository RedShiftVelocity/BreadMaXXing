import { snapshot, goalView, connectionsOf } from "@/lib/store";
import { ok, err } from "@/lib/http";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await snapshot();
  const goal = s.goals.find((g) => g.id === id);
  if (!goal) return err("goal not found", 404);
  return ok({ ...goalView(s, goal), connections: connectionsOf(s, goal.parentId ? "subgoal" : "goal", id) });
}
