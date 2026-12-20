import { snapshot, insertCheckin, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, body } from "@/lib/http";
export async function GET() { const s = await snapshot(); return ok({ checkins: s.checkins }); }
export async function POST(req: Request) {
  const b = await body(req);
  const checkin = {
    id: newId("checkin"), owner: DEFAULT_USER, goalId: b.goalId ?? null,
    lookingFor: b.lookingFor ? String(b.lookingFor) : undefined,
    found: b.found ? String(b.found) : undefined, createdAt: stamp(),
  };
  await insertCheckin(checkin);
  return ok(checkin, 201);
}
