"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RATE_CARD, formatInr } from "@/lib/config";
import { validateGstin } from "@/lib/gstin";
import BrandHeader from "@/components/BrandHeader";

const VILLA_KEYS = ["Other / shared", "Entire property", ...Object.keys(RATE_CARD.villas)];

/**
 * Event invoice — one charge at 18%, no room night required.
 * The server prices it. The browser never posts the GST rate or the total.
 */
export default function EventInvoicePage() {
  const router = useRouter();
  const [villa, setVilla] = useState(VILLA_KEYS[0]);
  const [description, setDescription] = useState("EVENT");
  const [amount, setAmount] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [advance, setAdvance] = useState("");
  const [notes, setNotes] = useState("");
  const [isB2b, setIsB2b] = useState(false);
  const [buyerCompany, setBuyerCompany] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteErr, setQuoteErr] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const gstinCheck = useMemo(() => {
    const raw = buyerGstin.trim();
    if (!raw) return { bad: false, message: "" };
    if (raw.length < 15) return { bad: false, message: `${raw.length}/15 characters` };
    const v = validateGstin(raw);
    if (!v.ok) return { bad: true, message: v.error };
    return { bad: false, message: `✓ Valid · ${v.stateName}` };
  }, [buyerGstin]);

  const loadQuote = useCallback(async () => {
    const n = Number(amount);
    if (!(n > 0)) {
      setQuote(null);
      setQuoteErr("");
      return;
    }
    const p = new URLSearchParams({
      amount: String(n),
      description,
    });
    try {
      const res = await fetch(`/api/bills/event?${p}`);
      const d = await res.json();
      if (!res.ok) {
        setQuote(null);
        setQuoteErr(d.error || "Could not price this event");
        return;
      }
      setQuote(d);
      setQuoteErr("");
    } catch (e) {
      setQuoteErr(e.message || "Could not price this event");
    }
  }, [amount, description]);

  useEffect(() => {
    loadQuote();
  }, [loadQuote]);

  async function issue() {
    setError("");
    if (!guestName.trim()) return setError("Enter the guest name");
    if (!(Number(amount) > 0)) return setError("Enter the event amount, before GST");
    if (!quote) return setError(quoteErr || "Price the event first");
    if (isB2b) {
      if (!buyerCompany.trim()) {
        return setError("Company booking: enter the company name to bill to");
      }
      const v = validateGstin(buyerGstin);
      if (!v.ok || v.empty) {
        return setError(v.empty ? "Company booking: enter the customer GSTIN" : v.error);
      }
    }
    setSaving(true);
    try {
      const res = await fetch("/api/bills/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          villa,
          description: description.trim(),
          amount: Number(amount),
          guest_name: guestName.trim(),
          guest_phone: guestPhone.trim() || null,
          guest_email: guestEmail.trim() || null,
          notes: notes.trim() || null,
          amount_paid: Number(advance) > 0 ? Number(advance) : 0,
          buyer_company: isB2b ? buyerCompany.trim() || null : null,
          buyer_gstin: isB2b ? buyerGstin.trim() || null : null,
          buyer_address: isB2b ? buyerAddress.trim() || null : null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not issue the invoice");
        setSaving(false);
        return;
      }
      router.push(`/bills/${d.bill.id}?created=1`);
    } catch (e) {
      setError(e.message || "Failed");
      setSaving(false);
    }
  }

  return (
    <div className="app-shell">
      <BrandHeader
        title="Event bill"
        subtitle="One charge · GST 18% · money coming IN"
        right={
          <Link href="/" className="btn btn-ghost">
            Cancel
          </Link>
        }
      />
      <main className="page" style={{ paddingBottom: 140 }}>
        {error ? <div className="error">{error}</div> : null}

        <div className="card">
          <div className="field">
            <label>Where</label>
            <select value={villa} onChange={(e) => setVilla(e.target.value)}>
              {VILLA_KEYS.map((k) => (
                <option key={k} value={k}>
                  {RATE_CARD.villas[k]?.label || k}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Printed on the invoice as</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="EVENT"
            />
            <div className="muted" style={{ fontSize: "0.78rem", marginTop: 4 }}>
              Leave this blank and the line says EVENT. The GST stays 18%.
            </div>
          </div>
          <div className="field">
            <label>Event amount (₹ before GST) *</label>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
              placeholder="Amount you agreed"
            />
            <div className="muted" style={{ fontSize: "0.78rem", marginTop: 4 }}>
              This is the whole charge. GST 18% is added on it.
            </div>
          </div>
        </div>

        {quoteErr ? <div className="error">{quoteErr}</div> : null}
        {quote ? (
          <div className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.88rem",
                padding: "3px 0",
              }}
            >
              <span>{quote.description}</span>
              <span>{formatInr(quote.taxableValue)}</span>
            </div>
            <div className="muted" style={{ fontSize: "0.78rem", marginTop: 4 }}>
              SAC {quote.lines[0].hsn_sac}
            </div>
            <hr style={{ border: 0, borderTop: "1px solid #E6E9E3", margin: "8px 0" }} />
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Taxable value</span>
              <strong>{formatInr(quote.taxableValue)}</strong>
            </div>
            <div
              style={{ display: "flex", justifyContent: "space-between" }}
              className="muted"
            >
              <span>GST {quote.gstPct}% (CGST 9% + SGST 9%)</span>
              <span>{formatInr(quote.taxTotal)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 800,
                fontSize: "1.05rem",
                marginTop: 4,
              }}
            >
              <span>Grand total</span>
              <span>{formatInr(quote.grandTotal)}</span>
            </div>
          </div>
        ) : null}

        <div className="card">
          <div className="field">
            <label>Guest name *</label>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="As on booking"
            />
          </div>
          <div className="field">
            <label>Guest phone</label>
            <input
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              inputMode="tel"
            />
          </div>
          <div className="field">
            <label>Guest email (optional)</label>
            <input
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Advance / amount paid now (₹)</label>
            <input
              value={advance}
              onChange={(e) => setAdvance(e.target.value)}
              inputMode="decimal"
              placeholder="0"
            />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={isB2b}
                onChange={(e) => {
                  setIsB2b(e.target.checked);
                  if (!e.target.checked) {
                    setBuyerCompany("");
                    setBuyerGstin("");
                    setBuyerAddress("");
                  }
                }}
                style={{ width: 18, height: 18 }}
              />
              <span>Company booking — bill to a company with GSTIN</span>
            </label>
          </div>
          {isB2b ? (
            <>
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label>Company name (Buyer — Bill to) *</label>
                <input
                  value={buyerCompany}
                  onChange={(e) => setBuyerCompany(e.target.value)}
                  placeholder="Registered name, as on their GST certificate"
                />
              </div>
              <div className="field">
                <label>Customer GSTIN *</label>
                <input
                  value={buyerGstin}
                  onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                  maxLength={15}
                  placeholder="07AABCU9603R1ZP"
                  style={{
                    textTransform: "uppercase",
                    borderColor: gstinCheck.bad ? "#C2562A" : undefined,
                  }}
                />
                {gstinCheck.message ? (
                  <span
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      color: gstinCheck.bad ? "#C2562A" : "#1F4B43",
                    }}
                  >
                    {gstinCheck.message}
                  </span>
                ) : null}
              </div>
              <div className="field">
                <label>Company address (optional)</label>
                <input
                  value={buyerAddress}
                  onChange={(e) => setBuyerAddress(e.target.value)}
                />
              </div>
            </>
          ) : null}

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Notes (optional)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Booking reference, payment details…"
            />
          </div>
        </div>

        <button
          type="button"
          className="btn"
          onClick={issue}
          disabled={saving || !quote}
          style={{ width: "100%", minHeight: 52, fontSize: "1.05rem" }}
        >
          {saving
            ? "Issuing…"
            : quote
              ? `Issue invoice · ${formatInr(quote.grandTotal)}`
              : "Enter the amount to price the event"}
        </button>
      </main>
    </div>
  );
}
