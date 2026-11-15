import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { claims } from "@/lib/db/schema";
import { approveClaim, rejectClaim } from "@/lib/wallet";

/**
 * Conversion postback for partners / affiliate networks.
 *
 *   GET or POST /api/postback?click_id=…&status=approved&secret=…
 *   status: approved | rejected | pending  (optional: reason=…)
 *   The secret can also be sent in the `x-postback-secret` header.
 */
async function handle(request: Request) {
  const expected = process.env.POSTBACK_SECRET;
  if (!expected) return Response.json({ error: "Postback není nakonfigurovaný" }, { status: 503 });

  const url = new URL(request.url);
  const params = new URLSearchParams(url.search);
  if (request.method === "POST") {
    const type = request.headers.get("content-type") ?? "";
    if (type.includes("application/json")) {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      for (const [k, v] of Object.entries(body)) if (typeof v === "string") params.set(k, v);
    } else {
      const form = await request.formData().catch(() => null);
      form?.forEach((v, k) => typeof v === "string" && params.set(k, v));
    }
  }

  const secret = request.headers.get("x-postback-secret") ?? params.get("secret") ?? "";
  const a = Buffer.from(secret);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "Neplatný secret" }, { status: 401 });
  }

  const clickId = params.get("click_id") ?? params.get("subid") ?? "";
  const status = (params.get("status") ?? "approved").toLowerCase();
  const claim = clickId ? await db.query.claims.findFirst({ where: eq(claims.clickId, clickId) }) : null;
  if (!claim) return Response.json({ error: "Neznámé click_id" }, { status: 404 });

  if (status === "approved" || status === "confirmed") {
    const res = await approveClaim(claim.id, "Potvrzeno partnerem (postback)");
    return Response.json({ ok: true, result: res });
  }
  if (status === "rejected" || status === "declined") {
    const res = await rejectClaim(claim.id, params.get("reason") || "Partner splnění nepotvrdil.");
    return Response.json({ ok: !("error" in res), result: res });
  }
  if (status === "pending" && claim.status === "started") {
    await db.update(claims).set({ status: "submitted", submittedAt: new Date() }).where(eq(claims.id, claim.id));
    return Response.json({ ok: true, result: "pending" });
  }
  return Response.json({ ok: true, result: "ignored" });
}

export const GET = handle;
export const POST = handle;
