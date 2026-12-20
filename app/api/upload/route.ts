import { put } from "@vercel/blob";
import { insertAttachment, newId, stamp, DEFAULT_USER, type EntityType } from "@/lib/store";
import { ok, err } from "@/lib/http";

export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return err("Blob store not provisioned yet", 501);
  const form = await req.formData();
  const file = form.get("file") as File | null;
  const entityType = String(form.get("entityType") ?? "goal") as EntityType;
  const entityId = String(form.get("entityId") ?? "");
  if (!file || !entityId) return err("file and entityId are required");
  if (file.size > 25 * 1024 * 1024) return err("file too large (25 MB max)", 413);
  const blob = await put(`attachments/${entityId}/${file.name}`, file, { access: "public" });
  const attachment = {
    id: newId("att"), owner: DEFAULT_USER, entityType, entityId,
    url: blob.url, name: file.name, createdAt: stamp(),
  };
  await insertAttachment(attachment);
  return ok(attachment, 201);
}
