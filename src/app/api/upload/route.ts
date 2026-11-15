import { mkdir, writeFile } from "node:fs/promises";
import { getCurrentUser } from "@/lib/auth";
import { ALLOWED_TYPES, MAX_UPLOAD_BYTES, sniffImageType, UPLOAD_DIR, uploadPath } from "@/lib/uploads";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Nejsi přihlášený" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Chybí soubor" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) {
    return Response.json({ error: "Soubor je větší než 6 MB" }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  const ext = type ? ALLOWED_TYPES[type] : undefined;
  if (!ext) {
    return Response.json({ error: "Podporované formáty: PNG, JPG, WEBP, GIF, AVIF" }, { status: 415 });
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}.${ext}`;
  await writeFile(uploadPath(name), bytes);
  return Response.json({ url: `/api/files/${name}` });
}
