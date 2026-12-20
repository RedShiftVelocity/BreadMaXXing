import { snapshot, setVision, LIFE_AREAS } from "@/lib/store";
import { ok, body } from "@/lib/http";
export async function GET() { const s = await snapshot(); return ok({ vision: s.vision, lifeAreas: LIFE_AREAS }); }
export async function PUT(req: Request) {
  const b = await body(req);
  return ok({ vision: await setVision(String(b.vision ?? "")) });
}
