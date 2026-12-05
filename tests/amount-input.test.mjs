/**
 * Typed rupee amounts on the room invoice. Imports the real modules.
 * Run: node --import ./tests/register-alias.mjs tests/amount-input.test.mjs
 *
 * The bug: "80,000" in the agreed-rate box read as NaN, was treated as blank,
 * and the invoice used the rate card (69,300 for a Beri House weekday night).
 */
import assert from "node:assert/strict";
import { parseAmount, amountProblem } from "../lib/amount-input.js";
import { buildStayLines } from "../lib/stay-invoice.js";

assert.equal(parseAmount("80000"), 80000);
assert.equal(parseAmount("80,000"), 80000);
assert.equal(parseAmount("1,00,000"), 100000);
assert.equal(parseAmount("₹ 1,25,000"), 125000);
assert.equal(parseAmount("Rs. 95,000/-"), 95000);
assert.equal(parseAmount("Rs 95000"), 95000);
assert.equal(parseAmount("72500.50"), 72500.5);
assert.equal(parseAmount(150000), 150000);
assert.equal(parseAmount(""), null);
assert.equal(parseAmount("   "), null);
assert.equal(parseAmount(null), null);
assert.equal(parseAmount("abc"), null);
assert.equal(parseAmount("-5000"), null);
assert.equal(parseAmount("80k"), null);

assert.equal(amountProblem(""), "");
assert.equal(amountProblem("1,00,000"), "");
assert.match(amountProblem("80k"), /Can't read/);

// One weekday night at Beri House: rack is 69,300. Any agreed figure wins,
// above or below the card, with GST on top.
const stay = { villa: "Beri House", checkIn: "2026-08-03", checkOut: "2026-08-04" };
assert.equal(buildStayLines(stay).roomTotal, 69300);

const above = buildStayLines({ ...stay, nightlyRate: "1,00,000" });
assert.equal(above.roomTotal, 100000);
assert.equal(above.lines[0].rate_inr, 100000);
assert.equal(above.taxTotal, 18000);
assert.equal(above.grandTotal, 118000);
assert.equal(above.negotiated, true);
assert.equal(above.discount, 0);

const below = buildStayLines({ ...stay, totalOverride: "₹50,000" });
assert.equal(below.roomTotal, 50000);
assert.equal(below.grandTotal, 59000);
assert.equal(below.discount, 19300);

const big = buildStayLines({ ...stay, totalOverride: 250000 });
assert.equal(big.lines[0].rate_inr, 250000);
assert.equal(big.grandTotal, 295000);

const extras = buildStayLines({ ...stay, extraBedAmount: "4,000", extraCharges: "12,500" });
assert.equal(extras.extraBedTotal, 4000);
assert.equal(extras.extraCharges, 12500);

console.log("amount-input: all passed");
