import { snapshot, insertRelation, newId } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function GET() { const s = await snapshot(); return ok({ relations: s.relations }); }
export async function POST(req: Request) {
  const b = await body(req);
  if (!b.fromType || !b.fromId || !b.toType || !b.toId || !b.type)
    return err("fromType, fromId, toType, toId, type are required");
  const relation = { id: newId("rel"), fromType: b.fromType, fromId: b.fromId, toType: b.toType, toId: b.toId, type: b.type, note: b.note };
  await insertRelation(relation);
  return ok(relation, 201);
}
