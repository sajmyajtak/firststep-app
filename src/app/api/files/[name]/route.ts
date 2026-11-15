import { readFile } from "node:fs/promises";
import { MIME_BY_EXT, uploadPath } from "@/lib/uploads";

export async function GET(_req: Request, ctx: RouteContext<"/api/files/[name]">) {
  const { name } = await ctx.params;
  const match = /^[a-f0-9-]{36}\.([a-z]+)$/.exec(name);
  const mime = match ? MIME_BY_EXT[match[1]!] : undefined;
  if (!match || !mime) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(uploadPath(name));
    return new Response(data, {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
