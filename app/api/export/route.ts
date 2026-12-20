import { snapshot, DEFAULT_USER } from "@/lib/store";
import { ok } from "@/lib/http";

// Your data is yours: full export, day one.
export async function GET() {
  const s = await snapshot();
  return ok({ exportedAt: new Date().toISOString(), user: DEFAULT_USER, ...s });
}
