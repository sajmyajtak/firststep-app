const currency = new Intl.NumberFormat("cs-CZ", {
  style: "currency",
  currency: "CZK",
  maximumFractionDigits: 0,
});

const currencyPrecise = new Intl.NumberFormat("cs-CZ", {
  style: "currency",
  currency: "CZK",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const number = new Intl.NumberFormat("cs-CZ");
const compact = new Intl.NumberFormat("cs-CZ", { notation: "compact", maximumFractionDigits: 1 });

/** Format an amount stored in minor units (haléře). */
export function formatPrice(minor: number, precise = false) {
  return (precise ? currencyPrecise : currency).format(minor / 100);
}

export function formatNumber(n: number) {
  return number.format(n);
}

export function formatCompact(n: number) {
  return compact.format(n);
}

const rtf = new Intl.RelativeTimeFormat("cs", { numeric: "auto" });
const dateFmt = new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
const shortDate = new Intl.DateTimeFormat("cs-CZ", { day: "numeric", month: "short" });
const monthFmt = new Intl.DateTimeFormat("cs-CZ", { month: "short" });

export function formatDate(d: Date) {
  return dateFmt.format(d);
}

export function formatShortDate(d: Date) {
  return shortDate.format(d);
}

export function formatMonth(d: Date) {
  return monthFmt.format(d).replace(".", "");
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

/** Czech plural helper: plural(3, ["člen", "členové", "členů"]) */
export function plural(n: number, forms: [string, string, string]) {
  const abs = Math.abs(n);
  if (abs === 1) return forms[0];
  if (abs >= 2 && abs <= 4) return forms[1];
  return forms[2];
}
