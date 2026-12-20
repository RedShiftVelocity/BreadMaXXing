import { snapshot, deleteAttachment } from "@/lib/store";
import { ok, err } from "@/lib/http";
export async function GET() { const s = await snapshot(); return ok({ attachments: s.attachments }); }
export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return (await deleteAttachment(id)) ? ok({ deleted: id }) : err("attachment not found", 404);
}
