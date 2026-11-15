/** Validation of Czech bank account numbers ("19-123457/0800") and IBANs. */

function mod11(digits: string, weights: number[]) {
  const padded = digits.padStart(weights.length, "0");
  let sum = 0;
  for (let i = 0; i < weights.length; i++) sum += Number(padded[i]) * weights[i]!;
  return sum % 11 === 0;
}

function validCzech(value: string) {
  const m = /^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/.exec(value);
  if (!m) return false;
  const [, prefix, number] = m;
  if (prefix && !mod11(prefix, [10, 5, 8, 4, 2, 1])) return false;
  return mod11(number!, [6, 3, 7, 9, 10, 5, 8, 4, 2, 1]);
}

function validIban(value: string) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(value)) return false;
  const rearranged = value.slice(4) + value.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rem = 0;
  for (const ch of numeric) rem = (rem * 10 + Number(ch)) % 97;
  return rem === 1;
}

export function normalizeAccount(input: string) {
  const v = input.trim().replace(/\s+/g, "");
  return /^[a-z]{2}\d{2}/i.test(v) ? v.toUpperCase() : v;
}

export function isValidAccount(input: string) {
  const v = normalizeAccount(input);
  return validCzech(v) || validIban(v);
}
