import { put } from "@vercel/blob";
import { db, newId, stamp, DEFAULT_USER } from "@/lib/store";
import { ok, err } from "@/lib/http";

// Large photos upload direct-to-Blob from the client once a Blob store is
// provisioned; this route is the small-file path and records metadata.
export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return err("Blob store not provisioned yet", 501);
  const form = await req.formData();
  const file = form.get("file") as File | null;
  const entityType = String(form.get("entityType") ?? "goal");
  const entityId = String(form.get("entityId") ?? "");
  if (!file || !entityId) return err("file and entityId are required");
  const blob = await put(`attachments/${entityId}/${file.name}`, file, { access: "public" });
  const attachment = {
    id: newId("att"), owner: DEFAULT_USER,
    entityType: entityType as never, entityId,
    url: blob.url, name: file.name, createdAt: stamp(),
  };
  db.attachments.push(attachment);
  return ok(attachment, 201);
}
