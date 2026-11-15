const czk = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 });
const czkPrecise = new Intl.NumberFormat("cs-CZ", {
  style: "currency",
  currency: "CZK",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const number = new Intl.NumberFormat("cs-CZ");

/** Format an amount stored in minor units (haléře). Whole crowns unless the amount has haléře. */
export function formatMoney(minor: number) {
  return (minor % 100 === 0 ? czk : czkPrecise).format(minor / 100);
}

/** "+1 500 Kč" / "−200 Kč" */
export function formatSigned(minor: number) {
  return (minor >= 0 ? "+" : "−") + formatMoney(Math.abs(minor));
}

export function formatNumber(n: number) {
  return number.format(n);
}

const rtf = new Intl.RelativeTimeFormat("cs", { numeric: "auto" });
const dateFmt = new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(d: Date) {
  return dateFmt.format(d);
}

export function formatDateTime(d: Date) {
  return dateTimeFmt.format(d);
}

export function timeAgo(d: Date) {
  const diff = (d.getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return "právě teď";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / (86400 * 7)), "week");
  return formatDate(d);
}

export function daysLeft(d: Date) {
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.round(minutes / 60);
  return `${h} h`;
}

/** Czech plural helper: plural(3, ["den", "dny", "dní"]) */
export function plural(n: number, forms: [string, string, string]) {
  const abs = Math.abs(n);
  if (abs === 1) return forms[0];
  if (abs >= 2 && abs <= 4) return forms[1];
  return forms[2];
}

/** Today's date in Prague as YYYY-MM-DD. */
export function pragueDate(d = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague" }).format(d);
}
