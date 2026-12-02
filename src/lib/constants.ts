export const APP_NAME = "FirstStep";

export const CATEGORIES = [
  { id: "banks", label: "Banky a účty", short: "Banky", emoji: "🏦" },
  { id: "invest", label: "Investice a krypto", short: "Investice", emoji: "📈" },
  { id: "mobility", label: "Doprava a jídlo", short: "Doprava", emoji: "🚕" },
  { id: "travel", label: "Cestování", short: "Cestování", emoji: "✈️" },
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

/** One-time bonus for activating the wallet (adding a payout account), in haléře. */
export const WALLET_ACTIVATION_BONUS = num(process.env.WALLET_ACTIVATION_BONUS_CZK, 50) * 100;

/** The three ways the app helps: save money, protect yourself, earn rewards. */
export const PILLARS = [
  { id: "save", label: "Ušetřit", categories: ["energy", "telco", "mobility", "travel"] },
  { id: "protect", label: "Chránit se", categories: ["insurance"] },
  { id: "earn", label: "Vydělat", categories: ["banks", "invest", "shopping", "apps"] },
] as const;

export type PillarId = (typeof PILLARS)[number]["id"];

export function pillarOf(categoryId: string): PillarId {
  return PILLARS.find((p) => (p.categories as readonly string[]).includes(categoryId))?.id ?? "earn";
}
