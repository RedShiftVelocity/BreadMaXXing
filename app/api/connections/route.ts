import { connections, type EntityType } from "@/lib/store";
import { ok, err } from "@/lib/http";
export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") as EntityType | null;
  const id = url.searchParams.get("id");
  if (!type || !id) return err("type and id query params are required");
  return ok({ type, id, connections: connections(type, id) });
}
