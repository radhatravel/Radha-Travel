import { randomBytes } from "crypto";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { requireCrmAdminIfConfigured } from "../middleware/auth";
import { dataStore, type InvoiceLineItem } from "../services/dataStore";
import { enqueueWhatsappMessage } from "../services/whatsappBridge";
import { normalizePhone } from "../utils/phone";

export const invoicesRouter = Router();

const lineItemSchema = z.object({
  description: z.string().min(1).max(200),
  hsnSac: z.string().default("9964"),
  quantity: z.number().int().min(1).max(10000),
  unitPriceRupees: z.number().min(0),
  gstRatePercent: z.number().min(0).max(28).default(5),
});

const createInvoiceSchema = z.object({
  customerName: z.string().min(1).max(120),
  customerPhone: z.string().min(8),
  customerEmail: z.string().email().optional().nullable(),
  customerGstin: z.string().max(20).optional().nullable(),
  route: z.string().max(180).optional().nullable(),
  travelDate: z.string().max(40).optional().nullable(),
  isGst: z.boolean().default(true),
  isInterState: z.boolean().default(false),
  paidRupees: z.number().min(0).default(0),
  notes: z.string().max(500).optional().nullable(),
  lineItems: z.array(lineItemSchema).min(1),
});

/**
 * POST /api/invoices
 * Zero-storage printable E-Bill generator:
 * - Stores ONLY compact structured JSON in MongoDB with integer paise math
 * - NO PDF generated or stored on disk/server
 * - Customer views printable page at /bill/:shareToken (Print / Save as PDF / Share)
 */
invoicesRouter.post("/", requireCrmAdminIfConfigured, async (req, res) => {
  const parsed = createInvoiceSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: "Invalid invoice payload",
      details: parsed.error.flatten(),
    });
    return;
  }

  const data = parsed.data;
  const phone = normalizePhone(data.customerPhone);
  if (!phone) {
    res.status(400).json({ ok: false, error: "Invalid customer phone number" });
    return;
  }

  let subtotalPaise = 0;
  let totalTaxPaise = 0;

  const lineItems: InvoiceLineItem[] = data.lineItems.map((item) => {
    const unitPricePaise = Math.round(item.unitPriceRupees * 100);
    const basePaise = unitPricePaise * item.quantity;
    const taxPaise = data.isGst
      ? Math.round((basePaise * item.gstRatePercent) / 100)
      : 0;
    subtotalPaise += basePaise;
    totalTaxPaise += taxPaise;
    return {
      description: item.description,
      hsnSac: item.hsnSac,
      quantity: item.quantity,
      unitPricePaise,
      gstRatePercent: data.isGst ? item.gstRatePercent : 0,
      lineTotalPaise: basePaise + taxPaise,
    };
  });

  const igstPaise = data.isGst && data.isInterState ? totalTaxPaise : 0;
  const cgstPaise =
    data.isGst && !data.isInterState ? Math.floor(totalTaxPaise / 2) : 0;
  const sgstPaise =
    data.isGst && !data.isInterState ? totalTaxPaise - cgstPaise : 0;
  const grandTotalPaise = subtotalPaise + totalTaxPaise;
  const paidPaise = Math.min(grandTotalPaise, Math.round(data.paidRupees * 100));

  const status =
    paidPaise >= grandTotalPaise && grandTotalPaise > 0
      ? "PAID"
      : paidPaise > 0
        ? "PARTIAL"
        : "ISSUED";

  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  const invoiceNumber = `RT-${ym}-${suffix}`;
  const shareToken = randomBytes(12).toString("base64url");

  const invoice = await dataStore.createInvoice({
    invoiceNumber,
    shareToken,
    customerName: data.customerName,
    customerPhone: phone,
    customerEmail: data.customerEmail ?? null,
    customerGstin: data.customerGstin ?? null,
    route: data.route ?? null,
    travelDate: data.travelDate ?? null,
    isGst: data.isGst,
    isInterState: data.isInterState,
    lineItems,
    subtotalPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    grandTotalPaise,
    paidPaise,
    status,
    notes: data.notes ?? null,
  });

  res.status(201).json({
    ok: true,
    invoice,
    sharePath: `/bill/${shareToken}`,
    shareUrl: `${env.businessWebsite.replace(/\/+$/, "")}/bill/${shareToken}`,
  });
});

invoicesRouter.get("/", requireCrmAdminIfConfigured, async (_req, res) => {
  const items = await dataStore.listInvoices();
  res.json({ ok: true, items });
});

/**
 * GET /api/invoices/public/:shareToken
 * Public endpoint backing the printable /bill/:shareToken web page (Print / Save PDF / Share).
 */
invoicesRouter.get("/public/:shareToken", async (req, res) => {
  const invoice = await dataStore.findInvoiceByShareToken(
    String(req.params.shareToken)
  );
  if (!invoice) {
    res.status(404).json({ ok: false, error: "Invoice not found" });
    return;
  }

  res.json({
    ok: true,
    business: {
      name: env.businessName,
      phone: env.businessPhone,
      website: env.businessWebsite,
      gstin: env.businessGstin || null,
    },
    invoice,
  });
});

/**
 * POST /api/invoices/:shareToken/share-whatsapp
 * Sends the printable E-Bill web link to the customer via Render #2 (zero PDF storage/attachment overhead).
 */
invoicesRouter.post(
  "/:shareToken/share-whatsapp",
  requireCrmAdminIfConfigured,
  async (req, res) => {
    const invoice = await dataStore.findInvoiceByShareToken(
      String(req.params.shareToken)
    );
    if (!invoice) {
      res.status(404).json({ ok: false, error: "Invoice not found" });
      return;
    }

    const billUrl = `${env.businessWebsite.replace(/\/+$/, "")}/bill/${invoice.shareToken}`;
    const totalRupees = (invoice.grandTotalPaise / 100).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const message = [
      `Hi ${invoice.customerName}!`,
      `Your ${invoice.isGst ? "GST Tax Invoice" : "E-Bill"} *${invoice.invoiceNumber}* from *${env.businessName}* is ready.`,
      `Total Amount: ₹${totalRupees}`,
      `View / Print / Save PDF:\n${billUrl}`,
      `Thank you for travelling with us! 🙏`,
    ].join("\n\n");

    const result = await enqueueWhatsappMessage({
      to: invoice.customerPhone,
      message,
      category: "EBILL_DELIVERY",
      skipCooldown: true,
      priority: "high",
    });

    await dataStore.createMessageLog({
      customerId: null,
      callLogId: null,
      toPhone: invoice.customerPhone,
      category: "EBILL_DELIVERY",
      body: message,
      status: result.status,
      agentQueueId: result.queueId ?? null,
      errorMessage: result.error ?? result.reason ?? null,
    });

    res.status(result.ok ? 200 : 502).json({ ok: result.ok, result, billUrl });
  }
);
