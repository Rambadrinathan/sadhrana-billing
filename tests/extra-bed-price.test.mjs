/**
 * Extra-bed pricing on a room invoice. Imports the real module.
 * Run: node --import ./tests/register-alias.mjs tests/extra-bed-price.test.mjs
 */
import assert from "node:assert/strict";
import { buildStayLines } from "../lib/stay-invoice.js";

const stay = {
  villa: "Kerala House",
  checkIn: "2026-08-03",
  checkOut: "2026-08-05",
};

const card = buildStayLines({ ...stay, extraBeds: 2 });
assert.equal(card.extraBedAgreed, false);
assert.equal(card.extraBedTotal, 3800 * 2 * 2);
assert.equal(card.lines[0].description, "SALE OF RENTAL SERVICES ON IMMOVABLE PROPERTY");
assert.equal(card.lines[0].rate_inr, 20900 * 2);
assert.equal(card.lines[1].description, "EXTRA BED");
assert.equal(card.lines[1].gst_pct, 18);
assert.equal(card.lines[1].hsn_sac, "997212");

const agreed = buildStayLines({ ...stay, extraBeds: 2, extraBedAmount: 3272 });
assert.equal(agreed.extraBedAgreed, true);
assert.equal(agreed.extraBedTotal, 3272);
assert.equal(agreed.extraBedTax, 588.96);
assert.equal(agreed.lines[1].rate_inr, 3272);
assert.equal(agreed.taxableValue, 41800 + 3272);
assert.equal(agreed.grandTotal, 41800 + 3272 + Math.round(41800 * 0.18 * 100) / 100 + 588.96);
assert.match(agreed.notes, /Extra bed: Rs 3,272 before GST/);

const blank = buildStayLines({ ...stay, extraBedAmount: 0 });
assert.equal(blank.lines.length, 1);
assert.equal(blank.extraBedTotal, 0);

const junk = buildStayLines({ ...stay, extraBedAmount: -50, extraBeds: 1 });
assert.equal(junk.extraBedTotal, 3800 * 2);

console.log("extra-bed price: ok");
