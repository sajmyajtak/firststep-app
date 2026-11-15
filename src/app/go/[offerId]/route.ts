import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { claims, offers } from "@/lib/db/schema";

/**
 * Outbound click tracker: records that the user started the offer and
 * redirects to the partner with a unique click id for postback matching.
 */
export async function GET(request: Request, ctx: RouteContext<"/go/[offerId]">) {
  const { offerId } = await ctx.params;
  const origin = new URL(request.url).origin;
  const offer = await db.query.offers.findFirst({ where: eq(offers.id, offerId) });
  if (!offer || !offer.isActive || (offer.endsAt && offer.endsAt < new Date())) {
    return Response.redirect(`${origin}/nabidky`, 302);
  }
  const user = await getCurrentUser();
  if (!user) {
    return Response.redirect(`${origin}/login?next=${encodeURIComponent(`/nabidky/${offer.slug}`)}`, 302);
  }

  let claim = await db.query.claims.findFirst({
    where: and(eq(claims.userId, user.id), eq(claims.offerId, offer.id)),
  });
  if (!claim) {
    [claim] = await db
      .insert(claims)
      .values({
        userId: user.id,
        offerId: offer.id,
        clickId: randomBytes(12).toString("hex"),
        reward: offer.reward,
      })
      .onConflictDoNothing()
      .returning();
    claim ??= await db.query.claims.findFirst({
      where: and(eq(claims.userId, user.id), eq(claims.offerId, offer.id)),
    });
  }

  const target = offer.url.replaceAll("{click_id}", encodeURIComponent(claim!.clickId));
  return Response.redirect(target, 302);
}
