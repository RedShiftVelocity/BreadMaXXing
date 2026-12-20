import { snapshot, insertGoal, insertMetric, insertTask, insertCheckin, insertRelation, DEFAULT_USER } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function POST(req: Request) {
  const b = await body(req);
  if (!Array.isArray(b.goals)) return err("expected an export file with goals[]");
  const s = await snapshot();
  const have = new Set([...s.goals.map((g) => g.id), ...s.metrics.map((m) => m.id), ...s.tasks.map((t) => t.id)]);
  let added = 0;
  for (const g of b.goals) if (!have.has(g.id)) { await insertGoal({ ...g, owner: DEFAULT_USER }); added++; }
  for (const m of b.metrics ?? []) if (!have.has(m.id)) { await insertMetric(m); added++; }
  for (const t of b.tasks ?? []) if (!have.has(t.id)) { await insertTask({ ...t, owner: DEFAULT_USER }); added++; }
  for (const c of b.checkins ?? []) if (!s.checkins.some((x) => x.id === c.id)) { await insertCheckin({ ...c, owner: DEFAULT_USER }); added++; }
  for (const r of b.relations ?? []) if (!s.relations.some((x) => x.id === r.id)) { await insertRelation(r); added++; }
  return ok({ added });
}
