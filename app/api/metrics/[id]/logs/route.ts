import { db, stamp, progress } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const metric = db.metrics.find((m) => m.id === id);
  if (!metric) return err("metric not found", 404);
  const b = await body(req);
  if (b.value === undefined || Number.isNaN(Number(b.value))) return err("value is required");
  metric.current = Number(b.value);
  metric.logs.push({ at: stamp(), value: metric.current, note: b.note });
  return ok({ ...metric, progress: progress(metric) }, 201);
}
