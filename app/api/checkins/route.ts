import { db, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, body } from "@/lib/http";
export async function GET() { return ok({ checkins: db.checkins }); }
export async function POST(req: Request) {
  const b = await body(req);
  const checkin = {
    id: newId("checkin"), owner: DEFAULT_USER, goalId: b.goalId ?? null,
    lookingFor: b.lookingFor, found: b.found, createdAt: stamp(),
  };
  db.checkins.push(checkin);
  return ok(checkin, 201);
}
