import { db, goalView } from "@/lib/store";
import { ok, err } from "@/lib/http";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const goal = db.goals.find((g) => g.id === id);
  return goal ? ok(goalView(goal)) : err("goal not found", 404);
}
