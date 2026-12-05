/**
 * Read a rupee amount the way a person types it.
 *
 * Munish writes prices the Indian way, "80,000" or "1,00,000", sometimes with
 * "₹" or "Rs" in front. Plain Number() turns all of those into NaN, and the
 * room form then treated the field as blank and silently used the rate card,
 * so an agreed Rs 80,000 printed as Rs 69,300 (Beri House, one weekday night).
 *
 * parseAmount  -> a non-negative number, or null when blank or unreadable.
 * amountProblem -> a short message when something was typed but is not a
 *                  usable amount, so the form can say so instead of quietly
 *                  falling back to the rate card. Empty string when fine.
 *
 * Pure, no imports, so it runs in the browser, the API and the tests alike.
 */
function clean(value) {
  if (typeof value === "number") return String(value);
  return String(value ?? "")
    .replace(/₹|\binr\b|\brs\.?/gi, "")
    .replace(/\/-\s*$/, "") // "80,000/-"
    .replace(/[,\s]/g, "")
    .trim();
}

export function parseAmount(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  const s = clean(value);
  if (!s) return null;
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function amountProblem(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  return parseAmount(raw) === null
    ? `Can't read "${raw}" as an amount. Type digits only, like 80000 or 80,000.`
    : "";
}
