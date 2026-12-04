/**
 * Event charge on a tax invoice.
 *
 * Munish adds this from the event bill, or as Other charges on a room bill.
 * It is the same 18% property supply as the room (SAC 997212, CGST + SGST).
 * It is not a restaurant line: the food bill is 5% and SAC 996331.
 *
 * The browser sends the amount and the words. This file sets the rate.
 * The amount is the whole taxable charge. It is not multiplied by guests,
 * hours, or nights. A blank description prints as EVENT, because the PDF
 * does not print the bill notes.
 */
import { INVOICE_KINDS } from "@/lib/config";

const RENTAL = INVOICE_KINDS.accommodation.particulars;

/** Words that will be printed on the invoice line. */
export function eventLineDescription(note) {
  const raw = String(note || "").replace(/\s+/g, " ").trim();
  if (!raw) return "EVENT";
  const upper = raw.toUpperCase();
  // The rental ledger wording belongs only on the room line.
  if (upper === RENTAL) return "EVENT";
  const clean = upper.replace(/[^A-Z0-9 .,&/()'+-]/g, "").replace(/\s+/g, " ").trim();
  if (!clean) return "EVENT";
  // One line on the PDF. Longer text is cut with an ellipsis.
  return clean.slice(0, 42);
}

/**
 * One invoice line for an event that is not a room night.
 * Throws when the amount is missing or not above zero.
 */
export function buildEventLines({ amount, description = "" } = {}) {
  const kindCfg = INVOICE_KINDS.accommodation;
  const base = round2(Number(amount));
  if (!(base > 0)) {
    throw new Error("Event amount must be more than zero, before GST");
  }
  const desc = eventLineDescription(description);
  const tax = lineTax(base, kindCfg.gstPct);
  return {
    lines: [
      {
        description: desc,
        category: "stay",
        qty: 1,
        rate_inr: base,
        gst_pct: kindCfg.gstPct,
        hsn_sac: kindCfg.hsnSac,
      },
    ],
    notes: `${desc}: Rs ${base.toLocaleString("en-IN")} before GST`,
    description: desc,
    taxableValue: base,
    gstPct: kindCfg.gstPct,
    taxTotal: tax,
    grandTotal: round2(base + tax),
  };
}

function lineTax(base, pct) {
  return Math.round(((base * pct) / 100) * 100) / 100;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}
