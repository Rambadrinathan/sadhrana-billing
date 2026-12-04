/**
 * Event charge. Imports the real modules.
 * Run: node --import ./tests/register-alias.mjs tests/event-invoice.test.mjs
 */
import assert from "node:assert/strict";
import { buildEventLines, eventLineDescription } from "../lib/event-invoice.js";
import { buildStayLines } from "../lib/stay-invoice.js";

const tax = (base) => Math.round(((base * 18) / 100) * 100) / 100;

const plain = buildEventLines({ amount: 10000 });
assert.equal(plain.lines.length, 1);
assert.equal(plain.lines[0].description, "EVENT");
assert.equal(plain.lines[0].qty, 1);
assert.equal(plain.lines[0].rate_inr, 10000);
assert.equal(plain.lines[0].gst_pct, 18);
assert.equal(plain.lines[0].hsn_sac, "997212");
assert.equal(plain.taxTotal, 1800);
assert.equal(plain.grandTotal, 11800);

const agreed = buildEventLines({ amount: 3272, description: "event" });
assert.equal(agreed.lines[0].rate_inr, 3272);
assert.equal(agreed.lines[0].description, "EVENT");
assert.equal(agreed.taxTotal, 588.96);
assert.equal(agreed.grandTotal, 3860.96);

const named = buildEventLines({ amount: 5000, description: "  bonfire  " });
assert.equal(named.description, "BONFIRE");
assert.equal(named.taxTotal, 900);

assert.equal(eventLineDescription(""), "EVENT");
assert.equal(eventLineDescription("   "), "EVENT");
assert.equal(
  eventLineDescription("SALE OF RENTAL SERVICES ON IMMOVABLE PROPERTY"),
  "EVENT"
);
assert.equal(eventLineDescription("a".repeat(80)).length, 42);

assert.throws(() => buildEventLines({ amount: 0 }), /more than zero/);
assert.throws(() => buildEventLines({ amount: -50 }), /more than zero/);
assert.throws(() => buildEventLines({}), /more than zero/);

const stay = {
  villa: "Beri House",
  checkIn: "2026-08-06",
  checkOut: "2026-08-09",
  nightlyRate: 60000,
  extraCharges: 5000,
};
const folded = buildStayLines(stay);
assert.equal(folded.lines[0].description, "SALE OF RENTAL SERVICES ON IMMOVABLE PROPERTY");
assert.equal(folded.lines[0].rate_inr, 180000);
assert.equal(folded.lines[1].description, "EVENT");
assert.equal(folded.lines[1].rate_inr, 5000);
assert.equal(folded.lines[1].gst_pct, 18);
assert.equal(folded.lines[1].hsn_sac, "997212");
assert.equal(folded.taxableValue, 185000);
assert.equal(folded.taxTotal, 33300);
assert.equal(folded.extraChargesTax, 900);
assert.equal(folded.grandTotal, 185000 + 33300);

const labelled = buildStayLines({ ...stay, extraChargesNote: "transport" });
assert.equal(labelled.lines[1].description, "TRANSPORT");

const none = buildStayLines({ ...stay, extraCharges: 0 });
assert.equal(none.lines.length, 1);
assert.equal(none.taxableValue, 180000);

const negative = buildStayLines({ ...stay, extraCharges: -9999 });
assert.equal(negative.lines.length, 1);
assert.equal(negative.taxableValue, 180000);

const both = buildStayLines({
  villa: "Kerala House",
  checkIn: "2026-08-03",
  checkOut: "2026-08-05",
  extraBeds: 1,
  extraBedAmount: 3272,
  extraCharges: 1500,
  extraChargesNote: "event charge",
});
assert.equal(both.lines.length, 3);
assert.equal(both.lines[0].rate_inr, 20900 * 2);
assert.equal(both.lines[1].description, "EXTRA BED");
assert.equal(both.lines[1].rate_inr, 3272);
assert.equal(both.lines[2].description, "EVENT CHARGE");
assert.equal(both.lines[2].rate_inr, 1500);
assert.equal(both.taxableValue, 41800 + 3272 + 1500);
assert.equal(both.taxTotal, tax(41800) + tax(3272) + tax(1500));

console.log("event invoice: ok");
