export const APP_NAME = "FirstStep";

export const CATEGORIES = [
  { id: "banks", label: "Banky a účty", short: "Banky", emoji: "🏦" },
  { id: "invest", label: "Spoření a investice", short: "Investice", emoji: "📈" },
  { id: "energy", label: "Energie", short: "Energie", emoji: "⚡" },
  { id: "telco", label: "Tarify a internet", short: "Tarify", emoji: "📱" },
  { id: "insurance", label: "Pojištění", short: "Pojištění", emoji: "🛡️" },
  { id: "shopping", label: "Nákupy a cashback", short: "Nákupy", emoji: "🛍️" },
  { id: "apps", label: "Aplikace a předplatné", short: "Aplikace", emoji: "✨" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function category(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? { id, label: "Ostatní", short: "Ostatní", emoji: "🎁" };
}

export const DIFFICULTY_LABEL = {
  easy: "Snadné",
  medium: "Střední",
  hard: "Náročnější",
} as const;

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** Minimum wallet balance for a payout, in haléře. */
export const MIN_PAYOUT = num(process.env.MIN_PAYOUT_CZK, 200) * 100;
/** Bonus for both the inviter and the invited friend, in haléře. */
export const REFERRAL_BONUS = num(process.env.REFERRAL_BONUS_CZK, 100) * 100;
/** Daily bonus for streak day 1–7 (cycles), in haléře. */
export const DAILY_BONUS_SCHEDULE = [100, 100, 200, 200, 300, 300, 1000];
