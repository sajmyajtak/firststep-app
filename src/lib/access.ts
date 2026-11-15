import type { Membership, PostAccess } from "./db/schema";

export type ViewerMembership = Pick<
  Membership,
  "id" | "tierId" | "status" | "cancelAtPeriodEnd" | "currentPeriodEnd" | "provider"
> & { tierPrice: number | null; tierName: string | null };

/** Price of the tier that currently grants access (null = free member / no paid access). */
export function effectiveTierPrice(m: ViewerMembership | null | undefined): number | null {
  if (!m || m.status !== "active" || !m.tierId || m.tierPrice == null) return null;
  if (m.cancelAtPeriodEnd && m.currentPeriodEnd && m.currentPeriodEnd.getTime() < Date.now()) {
    return null;
  }
  return m.tierPrice;
}

export function isActiveMember(m: ViewerMembership | null | undefined) {
  return !!m && m.status === "active";
}

export function isPaidMember(m: ViewerMembership | null | undefined) {
  return effectiveTierPrice(m) != null;
}

export function canAccessPost(opts: {
  access: PostAccess;
  minTierPrice: number | null;
  membership: ViewerMembership | null | undefined;
  isOwner: boolean;
}) {
  const { access, minTierPrice, membership, isOwner } = opts;
  if (isOwner || access === "public") return true;
  if (!isActiveMember(membership)) return false;
  if (access === "members") return true;
  const price = effectiveTierPrice(membership);
  if (price == null) return false;
  return minTierPrice == null || price >= minTierPrice;
}
