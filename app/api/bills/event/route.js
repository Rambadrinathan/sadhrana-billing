import { createBill } from "@/lib/bills";
import { buildEventLines } from "@/lib/event-invoice";
import { generateAndStoreInvoicePdf } from "@/lib/invoice-store";
import { isAuthed, getStaffName } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Event invoice — one charge, SAC 997212 at 18%, stay series VJD/2026_27.
 *
 * GET  ?amount=&description=  price it without saving.
 * POST issue the invoice. The GST rate is set here, not by the browser.
 */
export async function GET(request) {
  try {
    if (!isAuthed()) {
      return Response.json({ error: "Login required" }, { status: 401 });
    }
    const p = new URL(request.url).searchParams;
    const quote = buildEventLines({
      amount: p.get("amount"),
      description: p.get("description") || "",
    });
    return Response.json(quote);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}

export async function POST(request) {
  try {
    if (!isAuthed()) {
      return Response.json({ error: "Login required" }, { status: 401 });
    }
    const body = await request.json();
    const guest = String(body.guest_name || "").trim();
    if (!guest) {
      return Response.json({ error: "Guest name is required" }, { status: 400 });
    }

    // The amount he typed is the taxable charge. GST is 18% on top of it.
    const event = buildEventLines({
      amount: body.amount,
      description: body.description || "",
    });

    const bill = await createBill({
      villa: body.villa,
      guest_name: guest,
      guest_phone: body.guest_phone || null,
      guest_email: body.guest_email || null,
      notes: [event.notes, String(body.notes || "").trim()].filter(Boolean).join(" | "),
      lines: event.lines,
      source: body.source || "web",
      gst_applied: true,
      created_by: body.created_by || getStaffName() || null,
      amount_paid: Number(body.amount_paid) || 0,
      buyer_company: body.buyer_company || null,
      buyer_gstin: body.buyer_gstin || null,
      buyer_address: body.buyer_address || null,
      invoice_kind: "accommodation",
    });

    let stored = { bill, pdfUrl: null };
    try {
      stored = await generateAndStoreInvoicePdf(bill);
    } catch (e) {
      console.error("event pdf store", e);
    }

    return Response.json({
      bill: stored.bill,
      pdf_url: stored.pdfUrl || stored.bill?.pdf_url || null,
      event: {
        description: event.description,
        taxableValue: event.taxableValue,
        taxTotal: event.taxTotal,
        grandTotal: event.grandTotal,
      },
    });
  } catch (e) {
    const msg = e.message || "Failed";
    const isInput = /GSTIN|company name|guest name|Event amount/i.test(msg);
    return Response.json({ error: msg }, { status: isInput ? 400 : 500 });
  }
}
