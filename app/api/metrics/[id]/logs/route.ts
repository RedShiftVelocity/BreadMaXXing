import { logMetric, progress } from "@/lib/store";
import { ok, err, body } from "@/lib/http";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await body(req);
  if (b.value === undefined || Number.isNaN(Number(b.value))) return err("value is required");
  const metric = await logMetric(id, Number(b.value), b.note ? String(b.note) : undefined);
  if (!metric) return err("metric not found", 404);
  return ok({ ...metric, progress: progress(metric) }, 201);
}
