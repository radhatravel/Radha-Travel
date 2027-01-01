import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { env } from "../config/env";
import { isMongoConnected } from "../db/mongo";
import { getRedisValue, setRedisValue } from "../db/redis";
import {
  CallLogModel,
  CustomerModel,
  InvoiceModel,
  LeadModel,
  MediaAssetModel,
  MessageLogModel,
  NotificationModel,
  PackageModel,
  WhatsappBotSessionModel,
} from "../db/models";

export type CallStatus = "MISSED" | "ANSWERED" | "REJECTED";
export type CallSource = "MACRODROID" | "CLOUD_TELEPHONY" | "SIMULATOR";
export type MessageCategory =
  | "CUSTOMER_MISSED_CALL"
  | "CUSTOMER_ANSWERED_CALL"
  | "OWNER_MISSED_ALERT"
  | "EBILL_DELIVERY"
  | "MANUAL_TEST"
  | "WEBHOOK_RECEIVED"
  | "WEBHOOK_SENT";
export type MessageStatus =
  | "QUEUED"
  | "SENT"
  | "SKIPPED_COOLDOWN"
  | "SKIPPED_DEDUP"
  | "FAILED";
export type NotificationType =
  | "MISSED_CALL"
  | "NEW_LEAD"
  | "WHATSAPP_STATUS"
  | "SYSTEM";

export type PackageCategory =
  | "Pilgrim"
  | "Konkan"
  | "Leisure"
  | "Monsoon Trip";

export interface PackagePricingTier {
  label: string;
  price: string;
  note?: string;
}

export interface PackageItineraryDay {
  day: string;
  title: string;
  points: string[];
}

export interface PackagePickupScheduleGroup {
  vehicleLabel: string;
  points: string[];
}

export interface PackageRecord {
  id: string;
  slug: string;
  title: string;
  locationName: string;
  slogan: string;
  seoTitle: string;
  seoDescription: string;
  category: PackageCategory;
  fromCity: string;
  toCity: string;
  duration: string;
  vehicle: string;
  priceLabel: string;
  advanceLabel?: string;
  pricingTiers: PackagePricingTier[];
  routeStops: string[];
  pickupPoints?: string[];
  pickupSchedules?: PackagePickupScheduleGroup[];
  image: string;
  benefits: string[];
  exclusions: string[];
  guidelines: string[];
  itinerary: PackageItineraryDay[];
  contactNumbers: string[];
  publishedOnGrid: boolean;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  city?: string | null;
  notes?: string | null;
  source: string;
  totalCalls: number;
  missedCalls: number;
  lastCallAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadRecord {
  id: string;
  customerId: string;
  title: string;
  route?: string | null;
  passengers: number;
  status: string;
  source: string;
  priority: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CallLogRecord {
  id: string;
  customerId: string | null;
  callerPhone: string;
  callerName: string | null;
  calledNumber: string | null;
  status: CallStatus;
  source: CallSource;
  durationSec: number;
  needsCallback: boolean;
  callbackDone: boolean;
  callbackDoneAt: string | null;
  callbackNote: string | null;
  occurredAt: string;
  createdAt: string;
}

export interface MessageLogRecord {
  id: string;
  customerId: string | null;
  callLogId: string | null;
  toPhone: string;
  direction: "OUTBOUND" | "INBOUND";
  category: MessageCategory;
  body: string;
  status: MessageStatus;
  agentQueueId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  callerPhone: string | null;
  callLogId: string | null;
  read: boolean;
  createdAt: string;
}

export interface MediaAssetRecord {
  id: string;
  publicId: string;
  secureUrl: string;
  folder: string;
  resourceType: string;
  category: "package" | "vehicle" | "gallery" | "blog" | "offer" | "misc";
  caption: string;
  width: number | null;
  height: number | null;
  bytes: number | null;
  createdAt: string;
}

export interface InvoiceLineItem {
  description: string;
  hsnSac: string;
  quantity: number;
  unitPricePaise: number;
  gstRatePercent: number;
  lineTotalPaise: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  shareToken: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  customerGstin: string | null;
  route: string | null;
  travelDate: string | null;
  isGst: boolean;
  isInterState: boolean;
  lineItems: InvoiceLineItem[];
  subtotalPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  status: "ISSUED" | "PARTIAL" | "PAID" | "CANCELLED";
  notes: string | null;
  createdAt: string;
}

export interface WhatsappBotSessionRecord {
  id: string;
  sessionName: string;
  sessionId: string | null;
  apiKey: string;
  openwaUrl: string;
  webhookId: string | null;
  webhookUrl: string | null;
  webhookEvents: string[];
  webhookSecret: string | null;
  status: string;
  phone: string | null;
  pushName: string | null;
  autoRestart: boolean;
  lastConnectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface LocalSnapshot {
  packages: PackageRecord[];
  customers: CustomerRecord[];
  leads: LeadRecord[];
  callLogs: CallLogRecord[];
  messageLogs: MessageLogRecord[];
  notifications: NotificationRecord[];
  mediaAssets: MediaAssetRecord[];
  invoices: InvoiceRecord[];
  whatsappSessions: WhatsappBotSessionRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");
const MAX_LOCAL_ITEMS = 500;

// Deterministic shard key builders (`shk`)
function monthShardKey(dateLike?: Date | string | number): string {
  const d = dateLike ? new Date(dateLike) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  return `${valid.getUTCFullYear()}${String(valid.getUTCMonth() + 1).padStart(2, "0")}`;
}

function phoneShardKey(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.slice(0, 6) || "000000";
}

function categoryShardKey(category: string): string {
  return category.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "general";
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value) return value;
  return new Date().toISOString();
}

function toId(doc: { _id?: unknown; id?: unknown }): string {
  if (doc.id) return String(doc.id);
  if (doc._id) return String(doc._id);
  return "";
}

function maybeObjectId(
  id: string | null | undefined
): mongoose.Types.ObjectId | null {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
  return new mongoose.Types.ObjectId(id);
}

// BSON <-> DTO mappers for compact short keys
function mapPackageFromDoc(d: Record<string, unknown>): PackageRecord {
  const tierRaw = Array.isArray(d.tier)
    ? (d.tier as Array<Record<string, unknown>>)
    : [];
  const itinRaw = Array.isArray(d.itin)
    ? (d.itin as Array<Record<string, unknown>>)
    : [];
  const pschRaw = Array.isArray(d.psch)
    ? (d.psch as Array<Record<string, unknown>>)
    : null;

  return {
    id: String(d.pid),
    slug: String(d.slg),
    title: String(d.titl),
    locationName: String(d.loc),
    slogan: String(d.slgn),
    seoTitle: String(d.seot),
    seoDescription: String(d.seod),
    category: d.cat as PackageCategory,
    fromCity: String(d.from),
    toCity: String(d.toci),
    duration: String(d.dura),
    vehicle: String(d.vehi),
    priceLabel: String(d.prcl),
    ...(d.advl ? { advanceLabel: String(d.advl) } : {}),
    pricingTiers: tierRaw.map((t) => ({
      label: String(t.lbl),
      price: String(t.prc),
      ...(t.not ? { note: String(t.not) } : {}),
    })),
    routeStops: Array.isArray(d.stop) ? d.stop.map(String) : [],
    ...(Array.isArray(d.pick) ? { pickupPoints: d.pick.map(String) } : {}),
    ...(pschRaw
      ? {
          pickupSchedules: pschRaw.map((g) => ({
            vehicleLabel: String(g.lbl),
            points: Array.isArray(g.pts) ? g.pts.map(String) : [],
          })),
        }
      : {}),
    image: String(d.img),
    benefits: Array.isArray(d.bene) ? d.bene.map(String) : [],
    exclusions: Array.isArray(d.excl) ? d.excl.map(String) : [],
    guidelines: Array.isArray(d.guid) ? d.guid.map(String) : [],
    itinerary: itinRaw.map((day) => ({
      day: String(day.day),
      title: String(day.titl),
      points: Array.isArray(day.pts) ? day.pts.map(String) : [],
    })),
    contactNumbers: Array.isArray(d.cons) ? d.cons.map(String) : [],
    publishedOnGrid: d.pblg !== false,
  };
}

export function mapPackageToBson(pkg: PackageRecord): Record<string, unknown> {
  return {
    shk: categoryShardKey(pkg.category),
    pid: pkg.id,
    slg: pkg.slug,
    titl: pkg.title,
    loc: pkg.locationName,
    slgn: pkg.slogan,
    seot: pkg.seoTitle,
    seod: pkg.seoDescription,
    cat: pkg.category,
    from: pkg.fromCity,
    toci: pkg.toCity,
    dura: pkg.duration,
    vehi: pkg.vehicle,
    prcl: pkg.priceLabel,
    ...(pkg.advanceLabel !== undefined ? { advl: pkg.advanceLabel } : {}),
    tier: (pkg.pricingTiers ?? []).map((t) => ({
      lbl: t.label,
      prc: t.price,
      ...(t.note !== undefined ? { not: t.note } : {}),
    })),
    stop: pkg.routeStops ?? [],
    ...(pkg.pickupPoints !== undefined ? { pick: pkg.pickupPoints } : {}),
    ...(pkg.pickupSchedules !== undefined
      ? {
          psch: pkg.pickupSchedules.map((g) => ({
            lbl: g.vehicleLabel,
            pts: g.points ?? [],
          })),
        }
      : {}),
    img: pkg.image,
    bene: pkg.benefits ?? [],
    excl: pkg.exclusions ?? [],
    guid: pkg.guidelines ?? [],
    itin: (pkg.itinerary ?? []).map((day) => ({
      day: day.day,
      titl: day.title,
      pts: day.points ?? [],
    })),
    cons: pkg.contactNumbers ?? [],
    pblg: pkg.publishedOnGrid !== false,
  };
}

function mapCustomerFromDoc(d: Record<string, unknown>): CustomerRecord {
  return {
    id: toId(d),
    name: String(d.nam),
    phone: String(d.con),
    email: (d.eml as string) ?? null,
    city: (d.cit as string) ?? null,
    notes: (d.not as string) ?? null,
    source: String(d.src ?? "CALL"),
    totalCalls: Number(d.tcal ?? 0),
    missedCalls: Number(d.mcal ?? 0),
    lastCallAt: d.lcal ? toIso(d.lcal) : null,
    createdAt: toIso(d.crt),
    updatedAt: toIso(d.upd),
  };
}

function mapCallFromDoc(d: Record<string, unknown>): CallLogRecord {
  return {
    id: toId(d),
    customerId: d.cid ? String(d.cid) : null,
    callerPhone: String(d.con),
    callerName: (d.cnam as string) ?? null,
    calledNumber: (d.ccon as string) ?? null,
    status: d.sta as CallStatus,
    source: d.src as CallSource,
    durationSec: Number(d.dur ?? 0),
    needsCallback: Boolean(d.ncb),
    callbackDone: Boolean(d.cbd),
    callbackDoneAt: d.cbat ? toIso(d.cbat) : null,
    callbackNote: (d.cbnt as string) ?? null,
    occurredAt: toIso(d.occ),
    createdAt: toIso(d.crt),
  };
}

function mapMessageFromDoc(d: Record<string, unknown>): MessageLogRecord {
  return {
    id: toId(d),
    customerId: d.cid ? String(d.cid) : null,
    callLogId: d.clid ? String(d.clid) : null,
    toPhone: String(d.con),
    direction: d.dir === "INBOUND" ? "INBOUND" : "OUTBOUND",
    category: d.cat as MessageCategory,
    body: String(d.bdy),
    status: d.sta as MessageStatus,
    agentQueueId: (d.aqid as string) ?? null,
    errorMessage: (d.err as string) ?? null,
    createdAt: toIso(d.crt),
    updatedAt: toIso(d.upd),
  };
}

function mapInvoiceFromDoc(d: Record<string, unknown>): InvoiceRecord {
  const itmsRaw = Array.isArray(d.itms)
    ? (d.itms as Array<Record<string, unknown>>)
    : [];
  return {
    id: toId(d),
    invoiceNumber: String(d.invn),
    shareToken: String(d.tok),
    customerName: String(d.nam),
    customerPhone: String(d.con),
    customerEmail: (d.eml as string) ?? null,
    customerGstin: (d.gstn as string) ?? null,
    route: (d.rte as string) ?? null,
    travelDate: (d.tdt as string) ?? null,
    isGst: Boolean(d.gst),
    isInterState: Boolean(d.ints),
    lineItems: itmsRaw.map((item) => ({
      description: String(item.desc),
      hsnSac: String(item.hsn ?? "9964"),
      quantity: Number(item.qty ?? 1),
      unitPricePaise: Number(item.uprc ?? 0),
      gstRatePercent: Number(item.gstr ?? 0),
      lineTotalPaise: Number(item.ltot ?? 0),
    })),
    subtotalPaise: Number(d.subt ?? 0),
    cgstPaise: Number(d.cgst ?? 0),
    sgstPaise: Number(d.sgst ?? 0),
    igstPaise: Number(d.igst ?? 0),
    grandTotalPaise: Number(d.gtot ?? 0),
    paidPaise: Number(d.paid ?? 0),
    status: d.sta as InvoiceRecord["status"],
    notes: (d.not as string) ?? null,
    createdAt: toIso(d.crt),
  };
}

function mapWaSessionFromDoc(
  doc: Record<string, unknown>
): WhatsappBotSessionRecord {
  return {
    id: toId(doc),
    sessionName: String(doc.snam),
    sessionId: (doc.sid as string) ?? null,
    apiKey: String(doc.akey),
    openwaUrl: String(doc.ourl),
    webhookId: (doc.whid as string) ?? null,
    webhookUrl: (doc.wurl as string) ?? null,
    webhookEvents: Array.isArray(doc.wevt) ? doc.wevt.map(String) : [],
    webhookSecret: (doc.wsec as string) ?? null,
    status: String(doc.sta ?? "created"),
    phone: (doc.con as string) ?? null,
    pushName: (doc.pnam as string) ?? null,
    autoRestart: doc.auto !== false,
    lastConnectedAt: doc.lcon ? toIso(doc.lcon) : null,
    createdAt: toIso(doc.crt),
    updatedAt: toIso(doc.upd),
  };
}

/**
 * Dual-mode repository:
 * - Production: MongoDB Atlas via Mongoose with compact short-key BSON schemas (`pac`, `cus`, `led`, `cal`, `msg`, `ntf`, `med`, `inv`, `aud`, `was`)
 * - Local Dev without MONGODB_URI: JSON file fallback (data/store.json)
 */
class DataStore {
  private local: LocalSnapshot;
  private persistTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.local = this.loadLocal();
    this.pruneExpiredLocalLogs();
  }

  private pruneExpiredLocalLogs(): void {
    const now = Date.now();
    const callCutoff = now - Math.max(1, env.callLogTtlDays) * 86_400_000;
    const msgCutoff = now - Math.max(1, env.messageLogTtlDays) * 86_400_000;
    const notifCutoff =
      now - Math.max(1, env.notificationsTtlDays) * 86_400_000;

    const isFresh = (iso: string | undefined, cutoff: number) => {
      if (!iso) return true;
      const ms = Date.parse(iso);
      return Number.isNaN(ms) || ms >= cutoff;
    };

    this.local.callLogs = this.local.callLogs.filter((c) =>
      isFresh(c.occurredAt || c.createdAt, callCutoff)
    );
    this.local.messageLogs = this.local.messageLogs.filter((m) =>
      isFresh(m.createdAt, msgCutoff)
    );
    this.local.notifications = this.local.notifications.filter((n) =>
      isFresh(n.createdAt, notifCutoff)
    );
  }

  private loadLocal(): LocalSnapshot {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const parsed = JSON.parse(
          fs.readFileSync(STORE_FILE, "utf8")
        ) as Partial<LocalSnapshot>;
        return {
          packages: parsed.packages ?? [],
          customers: parsed.customers ?? [],
          leads: parsed.leads ?? [],
          callLogs: parsed.callLogs ?? [],
          messageLogs: parsed.messageLogs ?? [],
          notifications: parsed.notifications ?? [],
          mediaAssets: parsed.mediaAssets ?? [],
          invoices: parsed.invoices ?? [],
          whatsappSessions: parsed.whatsappSessions ?? [],
        };
      }
    } catch {
      // Ignore parse error and start clean
    }
    return {
      packages: [],
      customers: [],
      leads: [],
      callLogs: [],
      messageLogs: [],
      notifications: [],
      mediaAssets: [],
      invoices: [],
      whatsappSessions: [],
    };
  }

  private schedulePersist(): void {
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.pruneExpiredLocalLogs();
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(
          STORE_FILE,
          JSON.stringify(this.local, null, 2),
          "utf8"
        );
      } catch (err) {
        console.warn("[store] Failed to write local JSON store:", err);
      }
    }, 150);
  }

  // Packages (`pac`)
  async listPackages(filter?: {
    category?: string;
    publishedOnly?: boolean;
  }): Promise<PackageRecord[]> {
    if (isMongoConnected()) {
      const query: Record<string, unknown> = {};
      if (filter?.category) query.cat = filter.category;
      if (filter?.publishedOnly) query.pblg = true;
      const docs = await PackageModel.find(query)
        .sort({ crt: 1, pid: 1 })
        .lean<Record<string, unknown>[]>();
      return docs.map(mapPackageFromDoc);
    }

    let items = this.local.packages;
    if (filter?.category) {
      items = items.filter((p) => p.category === filter.category);
    }
    if (filter?.publishedOnly) {
      items = items.filter((p) => p.publishedOnGrid);
    }
    return items;
  }

  async getPackageBySlug(slug: string): Promise<PackageRecord | null> {
    if (isMongoConnected()) {
      const doc = await PackageModel.findOne({ slg: slug }).lean<Record<
        string,
        unknown
      > | null>();
      return doc ? mapPackageFromDoc(doc) : null;
    }
    return (
      this.local.packages.find((p) => p.slug === slug || p.id === slug) ?? null
    );
  }

  async upsertPackage(pkg: PackageRecord): Promise<PackageRecord> {
    if (isMongoConnected()) {
      const bson = mapPackageToBson(pkg);
      const doc = await PackageModel.findOneAndUpdate(
        { slg: pkg.slug },
        { $set: bson },
        { new: true, upsert: true }
      ).lean<Record<string, unknown> | null>();
      if (!doc) throw new Error("Failed to upsert package in MongoDB");
      return mapPackageFromDoc(doc);
    }

    const idx = this.local.packages.findIndex((p) => p.slug === pkg.slug);
    if (idx >= 0) this.local.packages[idx] = pkg;
    else this.local.packages.push(pkg);
    this.schedulePersist();
    return pkg;
  }

  async upsertCustomerFromCall(params: {
    phone: string;
    name?: string | null;
    status: CallStatus;
    occurredAt: string;
  }): Promise<{ customer: CustomerRecord; isNew: boolean }> {
    const isMissed = params.status === "MISSED" || params.status === "REJECTED";

    if (isMongoConnected()) {
      const existing = await CustomerModel.findOne({
        con: params.phone,
      }).lean<{ _id: unknown; nam: string }>();
      const shouldOverwriteDefaultName = Boolean(
        params.name?.trim() && existing && existing.nam.startsWith("Caller ")
      );
      const doc = await CustomerModel.findOneAndUpdate(
        { con: params.phone },
        {
          $setOnInsert: {
            shk: phoneShardKey(params.phone),
            con: params.phone,
            src: "CALL",
            nam: params.name?.trim() || `Caller ${params.phone.slice(-4)}`,
          },
          $inc: {
            tcal: 1,
            mcal: isMissed ? 1 : 0,
          },
          $set: {
            lcal: new Date(params.occurredAt),
            ...(shouldOverwriteDefaultName
              ? { nam: params.name!.trim() }
              : {}),
          },
        },
        { new: true, upsert: true }
      ).lean<Record<string, unknown> | null>();

      if (!doc) {
        throw new Error("Failed to upsert customer record in MongoDB");
      }

      return {
        isNew: !existing,
        customer: mapCustomerFromDoc(doc),
      };
    }

    const existing = this.local.customers.find((c) => c.phone === params.phone);
    const now = new Date().toISOString();
    if (existing) {
      existing.totalCalls += 1;
      if (isMissed) existing.missedCalls += 1;
      if (params.name?.trim() && existing.name.startsWith("Caller ")) {
        existing.name = params.name.trim();
      }
      existing.lastCallAt = params.occurredAt;
      existing.updatedAt = now;
      this.schedulePersist();
      return { customer: existing, isNew: false };
    }

    const created: CustomerRecord = {
      id: `cust_${randomUUID().slice(0, 8)}`,
      name: params.name?.trim() || `Caller ${params.phone.slice(-4)}`,
      phone: params.phone,
      source: "CALL",
      totalCalls: 1,
      missedCalls: isMissed ? 1 : 0,
      lastCallAt: params.occurredAt,
      createdAt: now,
      updatedAt: now,
    };
    this.local.customers.unshift(created);
    this.schedulePersist();
    return { customer: created, isNew: true };
  }

  async listCustomers(limit = 100): Promise<CustomerRecord[]> {
    if (isMongoConnected()) {
      const docs = await CustomerModel.find({})
        .sort({ lcal: -1, crt: -1 })
        .limit(limit)
        .lean<Record<string, unknown>[]>();
      return docs.map(mapCustomerFromDoc);
    }
    return this.local.customers.slice(0, limit);
  }

  async createLead(params: {
    customerId: string;
    title: string;
    source: string;
    priority: string;
    notes?: string;
  }): Promise<LeadRecord> {
    if (isMongoConnected()) {
      const doc = (
        await LeadModel.create({
          shk: monthShardKey(),
          cid: maybeObjectId(params.customerId) ?? params.customerId,
          titl: params.title,
          src: params.source,
          prio: params.priority,
          not: params.notes ?? null,
        })
      ).toObject() as Record<string, unknown>;
      return {
        id: toId(doc),
        customerId: String(doc.cid),
        title: String(doc.titl),
        route: (doc.rte as string) ?? null,
        passengers: Number(doc.pax ?? 1),
        status: String(doc.sta ?? "NEW"),
        source: String(doc.src ?? "CALL_MISSED"),
        priority: String(doc.prio ?? "HIGH"),
        notes: (doc.not as string) ?? null,
        createdAt: toIso(doc.crt),
        updatedAt: toIso(doc.upd),
      };
    }

    const now = new Date().toISOString();
    const record: LeadRecord = {
      id: `lead_${randomUUID().slice(0, 8)}`,
      customerId: params.customerId,
      title: params.title,
      passengers: 1,
      status: "NEW",
      source: params.source,
      priority: params.priority,
      notes: params.notes ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.local.leads.unshift(record);
    if (this.local.leads.length > MAX_LOCAL_ITEMS) {
      this.local.leads.length = MAX_LOCAL_ITEMS;
    }
    this.schedulePersist();
    return record;
  }

  async listLeads(limit = 100): Promise<LeadRecord[]> {
    if (isMongoConnected()) {
      const docs = await LeadModel.find({})
        .sort({ crt: -1 })
        .limit(limit)
        .lean<Record<string, unknown>[]>();
      return docs.map((d) => ({
        id: toId(d),
        customerId: String(d.cid),
        title: String(d.titl),
        route: (d.rte as string) ?? null,
        passengers: Number(d.pax ?? 1),
        status: String(d.sta ?? "NEW"),
        source: String(d.src ?? "CALL_MISSED"),
        priority: String(d.prio ?? "HIGH"),
        notes: (d.not as string) ?? null,
        createdAt: toIso(d.crt),
        updatedAt: toIso(d.upd),
      }));
    }
    return this.local.leads.slice(0, limit);
  }

  async findRecentDuplicateCall(
    callerPhone: string,
    status: CallStatus,
    windowMs: number
  ): Promise<CallLogRecord | null> {
    if (windowMs <= 0) return null;
    const dedupKey = `dedup:call:${status}:${callerPhone}`;
    const cached = await getRedisValue(dedupKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as CallLogRecord;
        const ts = new Date(parsed.createdAt || parsed.occurredAt).getTime();
        if (Date.now() - ts <= windowMs) {
          return parsed;
        }
      } catch {
        // Ignore malformed cache payload
      }
    }

    const cutoff = new Date(Date.now() - windowMs);
    if (isMongoConnected()) {
      const doc = await CallLogModel.findOne({
        con: callerPhone,
        sta: status,
        occ: { $gte: cutoff },
      })
        .sort({ occ: -1 })
        .lean<Record<string, unknown> | null>();
      return doc ? mapCallFromDoc(doc) : null;
    }

    return (
      this.local.callLogs.find(
        (c) =>
          c.callerPhone === callerPhone &&
          c.status === status &&
          new Date(c.createdAt).getTime() >= cutoff.getTime()
      ) ?? null
    );
  }

  async createCallLog(params: {
    customerId: string | null;
    callerPhone: string;
    callerName: string | null;
    calledNumber: string | null;
    status: CallStatus;
    source: CallSource;
    durationSec: number;
    occurredAt: string;
  }): Promise<CallLogRecord> {
    const needsCallback =
      params.status === "MISSED" || params.status === "REJECTED";

    if (isMongoConnected()) {
      const occDate = new Date(params.occurredAt);
      const doc = (
        await CallLogModel.create({
          shk: monthShardKey(occDate),
          cid: maybeObjectId(params.customerId),
          con: params.callerPhone,
          cnam: params.callerName,
          ccon: params.calledNumber,
          sta: params.status,
          src: params.source,
          dur: params.durationSec,
          ncb: needsCallback,
          cbd: false,
          occ: occDate,
        })
      ).toObject() as Record<string, unknown>;
      const record = mapCallFromDoc(doc);
      if (env.duplicateCallWindowMs > 0) {
        await setRedisValue(
          `dedup:call:${params.status}:${params.callerPhone}`,
          JSON.stringify(record),
          env.duplicateCallWindowMs
        );
      }
      return record;
    }

    const now = new Date().toISOString();
    const record: CallLogRecord = {
      id: `call_${randomUUID().slice(0, 8)}`,
      customerId: params.customerId,
      callerPhone: params.callerPhone,
      callerName: params.callerName,
      calledNumber: params.calledNumber,
      status: params.status,
      source: params.source,
      durationSec: params.durationSec,
      needsCallback,
      callbackDone: false,
      callbackDoneAt: null,
      callbackNote: null,
      occurredAt: params.occurredAt,
      createdAt: now,
    };
    this.local.callLogs.unshift(record);
    if (this.local.callLogs.length > MAX_LOCAL_ITEMS) {
      this.local.callLogs.length = MAX_LOCAL_ITEMS;
    }
    this.schedulePersist();
    if (env.duplicateCallWindowMs > 0) {
      await setRedisValue(
        `dedup:call:${params.status}:${params.callerPhone}`,
        JSON.stringify(record),
        env.duplicateCallWindowMs
      );
    }
    return record;
  }

  async listCallLogs(filter?: {
    status?: CallStatus;
    pendingCallback?: boolean;
    limit?: number;
  }): Promise<CallLogRecord[]> {
    const limit = filter?.limit ?? 100;
    if (isMongoConnected()) {
      const query: Record<string, unknown> = {};
      if (filter?.status) query.sta = filter.status;
      if (filter?.pendingCallback) {
        query.ncb = true;
        query.cbd = false;
      }
      const docs = await CallLogModel.find(query)
        .sort({ occ: -1 })
        .limit(limit)
        .lean<Record<string, unknown>[]>();
      return docs.map(mapCallFromDoc);
    }

    let items = this.local.callLogs;
    if (filter?.status) items = items.filter((c) => c.status === filter.status);
    if (filter?.pendingCallback) {
      items = items.filter((c) => c.needsCallback && !c.callbackDone);
    }
    return items.slice(0, limit);
  }

  async markCallbackDone(
    callId: string,
    done: boolean,
    note?: string
  ): Promise<CallLogRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(callId)) return null;
      const doc = await CallLogModel.findByIdAndUpdate(
        callId,
        {
          $set: {
            cbd: done,
            cbat: done ? new Date() : null,
            ...(typeof note === "string"
              ? { cbnt: note.trim() || null }
              : {}),
          },
        },
        { new: true }
      ).lean<Record<string, unknown> | null>();
      return doc ? mapCallFromDoc(doc) : null;
    }

    const item = this.local.callLogs.find((c) => c.id === callId);
    if (!item) return null;
    item.callbackDone = done;
    item.callbackDoneAt = done ? new Date().toISOString() : null;
    if (typeof note === "string") item.callbackNote = note.trim() || null;
    this.schedulePersist();
    return item;
  }

  async hasRecentOutboundMessage(
    toPhone: string,
    categories: MessageCategory[],
    windowMs: number
  ): Promise<boolean> {
    if (windowMs <= 0) return false;
    const nowMs = Date.now();
    for (const cat of categories) {
      const rawTs = await getRedisValue(`cd:msg:${cat}:${toPhone}`);
      const parsedTs = rawTs ? Number(rawTs) : 0;
      if (parsedTs > 0 && nowMs - parsedTs <= windowMs) {
        return true;
      }
    }

    const cutoff = new Date(nowMs - windowMs);
    const inFlightCutoff = new Date(nowMs - Math.min(windowMs, 60_000));
    if (isMongoConnected()) {
      const exists = await MessageLogModel.exists({
        con: toPhone,
        cat: { $in: categories },
        $or: [
          { sta: "SENT", crt: { $gte: cutoff } },
          { sta: "QUEUED", crt: { $gte: inFlightCutoff } },
        ],
      });
      return Boolean(exists);
    }

    return this.local.messageLogs.some(
      (m) =>
        m.toPhone === toPhone &&
        categories.includes(m.category) &&
        ((m.status === "SENT" &&
          new Date(m.createdAt).getTime() >= cutoff.getTime()) ||
          (m.status === "QUEUED" &&
            new Date(m.createdAt).getTime() >= inFlightCutoff.getTime()))
    );
  }

  async markLatestQueuedMessageSent(
    toPhone: string
  ): Promise<MessageLogRecord | null> {
    const cutoff = new Date(Date.now() - 15 * 60_000);
    if (isMongoConnected()) {
      const doc = await MessageLogModel.findOneAndUpdate(
        { con: toPhone, dir: "OUTBOUND", sta: "QUEUED", crt: { $gte: cutoff } },
        { $set: { sta: "SENT" } },
        { sort: { crt: -1 }, new: true }
      ).lean<Record<string, unknown> | null>();
      return doc ? mapMessageFromDoc(doc) : null;
    }

    const match = this.local.messageLogs.find(
      (m) =>
        m.toPhone === toPhone &&
        m.direction === "OUTBOUND" &&
        m.status === "QUEUED"
    );
    if (match) {
      match.status = "SENT";
      match.updatedAt = new Date().toISOString();
      this.schedulePersist();
      return match;
    }
    return null;
  }

  async createMessageLog(params: {
    customerId: string | null;
    callLogId: string | null;
    toPhone: string;
    direction?: "OUTBOUND" | "INBOUND";
    category: MessageCategory;
    body: string;
    status: MessageStatus;
    agentQueueId?: string | null;
    errorMessage?: string | null;
  }): Promise<MessageLogRecord> {
    const direction = params.direction ?? "OUTBOUND";
    const maxCooldownMs = Math.max(
      env.customerAutoReplyCooldownMs,
      env.ownerAlertDedupMs,
      60_000
    );
    const recordCooldown = async () => {
      if (
        direction === "OUTBOUND" &&
        (params.status === "SENT" || params.status === "QUEUED")
      ) {
        const ttl =
          params.status === "QUEUED"
            ? Math.min(maxCooldownMs, 60_000)
            : maxCooldownMs;
        await setRedisValue(
          `cd:msg:${params.category}:${params.toPhone}`,
          String(Date.now()),
          ttl
        );
      }
    };

    if (isMongoConnected()) {
      const doc = (
        await MessageLogModel.create({
          shk: monthShardKey(),
          cid: maybeObjectId(params.customerId),
          clid: maybeObjectId(params.callLogId),
          con: params.toPhone,
          dir: direction,
          cat: params.category,
          bdy: params.body,
          sta: params.status,
          aqid: params.agentQueueId ?? null,
          err: params.errorMessage ?? null,
        })
      ).toObject() as Record<string, unknown>;
      await recordCooldown();
      return mapMessageFromDoc(doc);
    }

    const now = new Date().toISOString();
    const record: MessageLogRecord = {
      id: `msg_${randomUUID().slice(0, 8)}`,
      customerId: params.customerId,
      callLogId: params.callLogId,
      toPhone: params.toPhone,
      direction,
      category: params.category,
      body: params.body,
      status: params.status,
      agentQueueId: params.agentQueueId ?? null,
      errorMessage: params.errorMessage ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.local.messageLogs.unshift(record);
    if (this.local.messageLogs.length > MAX_LOCAL_ITEMS) {
      this.local.messageLogs.length = MAX_LOCAL_ITEMS;
    }
    this.schedulePersist();
    await recordCooldown();
    return record;
  }

  async listMessageLogs(limit = 100): Promise<MessageLogRecord[]> {
    const excludedCategories = ["WEBHOOK_RECEIVED", "WEBHOOK_SENT"];
    if (isMongoConnected()) {
      const docs = await MessageLogModel.find({
        cat: { $nin: excludedCategories },
      })
        .sort({ crt: -1 })
        .limit(limit)
        .lean<Record<string, unknown>[]>();
      return docs.map(mapMessageFromDoc);
    }
    return this.local.messageLogs
      .filter((m) => !excludedCategories.includes(m.category))
      .slice(0, limit);
  }

  async createNotification(params: {
    type: NotificationType;
    title: string;
    message: string;
    callerPhone?: string | null;
    callLogId?: string | null;
  }): Promise<NotificationRecord> {
    if (isMongoConnected()) {
      const doc = (
        await NotificationModel.create({
          shk: monthShardKey(),
          typ: params.type,
          titl: params.title,
          bdy: params.message,
          con: params.callerPhone ?? null,
          clid: maybeObjectId(params.callLogId),
          red: false,
        })
      ).toObject() as Record<string, unknown>;
      return {
        id: toId(doc),
        type: doc.typ as NotificationType,
        title: String(doc.titl),
        message: String(doc.bdy),
        callerPhone: (doc.con as string) ?? null,
        callLogId: doc.clid ? String(doc.clid) : null,
        read: Boolean(doc.red),
        createdAt: toIso(doc.crt),
      };
    }

    const record: NotificationRecord = {
      id: `notif_${randomUUID().slice(0, 8)}`,
      type: params.type,
      title: params.title,
      message: params.message,
      callerPhone: params.callerPhone ?? null,
      callLogId: params.callLogId ?? null,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.local.notifications.unshift(record);
    if (this.local.notifications.length > MAX_LOCAL_ITEMS) {
      this.local.notifications.length = MAX_LOCAL_ITEMS;
    }
    this.schedulePersist();
    return record;
  }

  async listNotifications(limit = 50): Promise<{
    items: NotificationRecord[];
    unreadCount: number;
  }> {
    if (isMongoConnected()) {
      const [docs, unreadCount] = await Promise.all([
        NotificationModel.find({})
          .sort({ crt: -1 })
          .limit(limit)
          .lean<Record<string, unknown>[]>(),
        NotificationModel.countDocuments({ red: false }),
      ]);
      return {
        unreadCount,
        items: docs.map((d) => ({
          id: toId(d),
          type: d.typ as NotificationType,
          title: String(d.titl),
          message: String(d.bdy),
          callerPhone: (d.con as string) ?? null,
          callLogId: d.clid ? String(d.clid) : null,
          read: Boolean(d.red),
          createdAt: toIso(d.crt),
        })),
      };
    }

    const unreadCount = this.local.notifications.filter((n) => !n.read).length;
    return {
      items: this.local.notifications.slice(0, limit),
      unreadCount,
    };
  }

  async markNotificationRead(id: string): Promise<NotificationRecord | null> {
    if (isMongoConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await NotificationModel.findByIdAndUpdate(
        id,
        { $set: { red: true } },
        { new: true }
      ).lean<Record<string, unknown> | null>();
      if (!doc) return null;
      return {
        id: toId(doc),
        type: doc.typ as NotificationType,
        title: String(doc.titl),
        message: String(doc.bdy),
        callerPhone: (doc.con as string) ?? null,
        callLogId: doc.clid ? String(doc.clid) : null,
        read: true,
        createdAt: toIso(doc.crt),
      };
    }

    const item = this.local.notifications.find((n) => n.id === id);
    if (!item) return null;
    item.read = true;
    this.schedulePersist();
    return item;
  }

  async markAllNotificationsRead(): Promise<number> {
    if (isMongoConnected()) {
      const res = await NotificationModel.updateMany(
        { red: false },
        { $set: { red: true } }
      );
      return res.modifiedCount ?? 0;
    }

    let updated = 0;
    for (const n of this.local.notifications) {
      if (!n.read) {
        n.read = true;
        updated += 1;
      }
    }
    if (updated > 0) this.schedulePersist();
    return updated;
  }

  // Cloudinary Media Asset Metadata (URLs only — zero binaries in MongoDB)
  async saveMediaAsset(
    input: Omit<MediaAssetRecord, "id" | "createdAt">
  ): Promise<MediaAssetRecord> {
    if (isMongoConnected()) {
      const doc = await MediaAssetModel.findOneAndUpdate(
        { pid: input.publicId },
        {
          $set: {
            shk: categoryShardKey(input.category),
            pid: input.publicId,
            url: input.secureUrl,
            fld: input.folder,
            rtyp: input.resourceType,
            cat: input.category,
            cap: input.caption,
            wid: input.width,
            hgt: input.height,
            byt: input.bytes,
          },
        },
        { new: true, upsert: true }
      ).lean<Record<string, unknown> | null>();
      if (!doc) {
        throw new Error("Failed to save media asset in MongoDB");
      }
      return {
        id: toId(doc),
        publicId: String(doc.pid),
        secureUrl: String(doc.url),
        folder: String(doc.fld),
        resourceType: String(doc.rtyp),
        category: doc.cat as MediaAssetRecord["category"],
        caption: String(doc.cap ?? ""),
        width: typeof doc.wid === "number" ? doc.wid : null,
        height: typeof doc.hgt === "number" ? doc.hgt : null,
        bytes: typeof doc.byt === "number" ? doc.byt : null,
        createdAt: toIso(doc.crt),
      };
    }

    const existing = this.local.mediaAssets.find(
      (m) => m.publicId === input.publicId
    );
    if (existing) {
      Object.assign(existing, input);
      this.schedulePersist();
      return existing;
    }
    const record: MediaAssetRecord = {
      ...input,
      id: `media_${randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    this.local.mediaAssets.unshift(record);
    this.schedulePersist();
    return record;
  }

  async listMediaAssets(
    category?: string,
    limit = 100
  ): Promise<MediaAssetRecord[]> {
    if (isMongoConnected()) {
      const query = category ? { cat: category } : {};
      const docs = await MediaAssetModel.find(query)
        .sort({ crt: -1 })
        .limit(limit)
        .lean<Record<string, unknown>[]>();
      return docs.map((d) => ({
        id: toId(d),
        publicId: String(d.pid),
        secureUrl: String(d.url),
        folder: String(d.fld),
        resourceType: String(d.rtyp),
        category: d.cat as MediaAssetRecord["category"],
        caption: String(d.cap ?? ""),
        width: typeof d.wid === "number" ? d.wid : null,
        height: typeof d.hgt === "number" ? d.hgt : null,
        bytes: typeof d.byt === "number" ? d.byt : null,
        createdAt: toIso(d.crt),
      }));
    }
    const filtered = category
      ? this.local.mediaAssets.filter((m) => m.category === category)
      : this.local.mediaAssets;
    return filtered.slice(0, limit);
  }

  async deleteMediaAsset(
    idOrPublicId: string,
    fallbackPublicId?: string
  ): Promise<MediaAssetRecord | null> {
    const trimmed = idOrPublicId.trim();
    const fallback = fallbackPublicId?.trim() || "";
    const candidates = Array.from(new Set([trimmed, fallback].filter(Boolean)));
    if (candidates.length === 0) return null;

    if (isMongoConnected()) {
      const orConditions: Record<string, unknown>[] = [];
      for (const candidate of candidates) {
        const oid = maybeObjectId(candidate);
        if (oid) orConditions.push({ _id: oid });
        orConditions.push({ pid: candidate });
      }
      const doc = await MediaAssetModel.findOneAndDelete({
        $or: orConditions,
      }).lean<Record<string, unknown> | null>();
      if (!doc) return null;
      return {
        id: toId(doc),
        publicId: String(doc.pid),
        secureUrl: String(doc.url),
        folder: String(doc.fld),
        resourceType: String(doc.rtyp),
        category: doc.cat as MediaAssetRecord["category"],
        caption: String(doc.cap ?? ""),
        width: typeof doc.wid === "number" ? doc.wid : null,
        height: typeof doc.hgt === "number" ? doc.hgt : null,
        bytes: typeof doc.byt === "number" ? doc.byt : null,
        createdAt: toIso(doc.crt),
      };
    }

    const idx = this.local.mediaAssets.findIndex(
      (m) => candidates.includes(m.id) || candidates.includes(m.publicId)
    );
    if (idx === -1) return null;
    const [removed] = this.local.mediaAssets.splice(idx, 1);
    this.schedulePersist();
    return removed;
  }

  // Zero-Storage Printable Invoices (integer paise, NO PDF stored)
  async createInvoice(
    input: Omit<InvoiceRecord, "id" | "createdAt">
  ): Promise<InvoiceRecord> {
    if (isMongoConnected()) {
      const doc = (
        await InvoiceModel.create({
          shk: monthShardKey(),
          invn: input.invoiceNumber,
          tok: input.shareToken,
          nam: input.customerName,
          con: input.customerPhone,
          eml: input.customerEmail,
          gstn: input.customerGstin,
          rte: input.route,
          tdt: input.travelDate,
          gst: input.isGst,
          ints: input.isInterState,
          itms: input.lineItems.map((item) => ({
            desc: item.description,
            hsn: item.hsnSac,
            qty: item.quantity,
            uprc: item.unitPricePaise,
            gstr: item.gstRatePercent,
            ltot: item.lineTotalPaise,
          })),
          subt: input.subtotalPaise,
          cgst: input.cgstPaise,
          sgst: input.sgstPaise,
          igst: input.igstPaise,
          gtot: input.grandTotalPaise,
          paid: input.paidPaise,
          sta: input.status,
          not: input.notes,
        })
      ).toObject() as Record<string, unknown>;
      return mapInvoiceFromDoc(doc);
    }

    const record: InvoiceRecord = {
      ...input,
      id: `inv_${randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    this.local.invoices.unshift(record);
    this.schedulePersist();
    return record;
  }

  async listInvoices(limit = 100): Promise<InvoiceRecord[]> {
    if (isMongoConnected()) {
      const docs = await InvoiceModel.find({})
        .sort({ crt: -1 })
        .limit(limit)
        .lean<Record<string, unknown>[]>();
      return docs.map(mapInvoiceFromDoc);
    }
    return this.local.invoices.slice(0, limit);
  }

  async findInvoiceByShareToken(
    shareToken: string
  ): Promise<InvoiceRecord | null> {
    if (isMongoConnected()) {
      const d = await InvoiceModel.findOne({ tok: shareToken }).lean<Record<
        string,
        unknown
      > | null>();
      return d ? mapInvoiceFromDoc(d) : null;
    }
    return this.local.invoices.find((i) => i.shareToken === shareToken) ?? null;
  }

  async getWhatsappSessionConfig(
    sessionName?: string
  ): Promise<WhatsappBotSessionRecord | null> {
    if (isMongoConnected()) {
      const query = sessionName ? { snam: sessionName } : {};
      const doc = await WhatsappBotSessionModel.findOne(query)
        .sort({ upd: -1 })
        .lean<Record<string, unknown> | null>();
      return doc ? mapWaSessionFromDoc(doc) : null;
    }

    if (sessionName) {
      return (
        this.local.whatsappSessions.find((s) => s.sessionName === sessionName) ??
        null
      );
    }
    return this.local.whatsappSessions[0] ?? null;
  }

  async upsertWhatsappSessionConfig(params: {
    sessionName: string;
    sessionId?: string | null;
    apiKey: string;
    openwaUrl: string;
    webhookId?: string | null;
    webhookUrl?: string | null;
    webhookEvents?: string[];
    webhookSecret?: string | null;
    status?: string;
    phone?: string | null;
    pushName?: string | null;
    autoRestart?: boolean;
    lastConnectedAt?: string | null;
  }): Promise<WhatsappBotSessionRecord> {
    if (isMongoConnected()) {
      const update: Record<string, unknown> = {
        shk: "wa-bot",
        snam: params.sessionName,
        akey: params.apiKey,
        ourl: params.openwaUrl,
      };
      if (params.sessionId !== undefined) update.sid = params.sessionId;
      if (params.webhookId !== undefined) update.whid = params.webhookId;
      if (params.webhookUrl !== undefined) update.wurl = params.webhookUrl;
      if (params.webhookEvents !== undefined)
        update.wevt = params.webhookEvents;
      if (params.webhookSecret !== undefined)
        update.wsec = params.webhookSecret;
      if (params.status !== undefined) update.sta = params.status;
      if (params.phone !== undefined) update.con = params.phone;
      if (params.pushName !== undefined) update.pnam = params.pushName;
      if (params.autoRestart !== undefined) update.auto = params.autoRestart;
      if (params.lastConnectedAt !== undefined) {
        update.lcon = params.lastConnectedAt
          ? new Date(params.lastConnectedAt)
          : null;
      }

      const doc = await WhatsappBotSessionModel.findOneAndUpdate(
        { snam: params.sessionName },
        { $set: update },
        { new: true, upsert: true }
      ).lean<Record<string, unknown> | null>();

      if (!doc) {
        throw new Error("Failed to upsert WhatsApp bot session in MongoDB");
      }
      return mapWaSessionFromDoc(doc);
    }

    const now = new Date().toISOString();
    const idx = this.local.whatsappSessions.findIndex(
      (s) => s.sessionName === params.sessionName
    );
    const prev = idx >= 0 ? this.local.whatsappSessions[idx] : null;
    const record: WhatsappBotSessionRecord = {
      id: prev?.id ?? `wasess_${randomUUID().slice(0, 8)}`,
      sessionName: params.sessionName,
      sessionId:
        params.sessionId !== undefined
          ? params.sessionId
          : (prev?.sessionId ?? null),
      apiKey: params.apiKey,
      openwaUrl: params.openwaUrl,
      webhookId:
        params.webhookId !== undefined
          ? params.webhookId
          : (prev?.webhookId ?? null),
      webhookUrl:
        params.webhookUrl !== undefined
          ? params.webhookUrl
          : (prev?.webhookUrl ?? null),
      webhookEvents:
        params.webhookEvents !== undefined
          ? params.webhookEvents
          : (prev?.webhookEvents ?? []),
      webhookSecret:
        params.webhookSecret !== undefined
          ? params.webhookSecret
          : (prev?.webhookSecret ?? null),
      status: params.status ?? prev?.status ?? "created",
      phone: params.phone !== undefined ? params.phone : (prev?.phone ?? null),
      pushName:
        params.pushName !== undefined
          ? params.pushName
          : (prev?.pushName ?? null),
      autoRestart:
        params.autoRestart !== undefined
          ? params.autoRestart
          : (prev?.autoRestart ?? true),
      lastConnectedAt:
        params.lastConnectedAt !== undefined
          ? params.lastConnectedAt
          : (prev?.lastConnectedAt ?? null),
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };

    if (idx >= 0) {
      this.local.whatsappSessions[idx] = record;
    } else {
      this.local.whatsappSessions.unshift(record);
    }
    this.schedulePersist();
    return record;
  }

  async getOverviewStats() {
    if (isMongoConnected()) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const [
        totalPackages,
        totalCustomers,
        totalLeads,
        totalCalls,
        missedToday,
        answeredToday,
        pendingCallbacks,
        messagesSent,
        unreadNotifications,
        totalInvoices,
      ] = await Promise.all([
        PackageModel.countDocuments({}),
        CustomerModel.countDocuments({}),
        LeadModel.countDocuments({}),
        CallLogModel.countDocuments({}),
        CallLogModel.countDocuments({
          occ: { $gte: startOfDay },
          sta: { $in: ["MISSED", "REJECTED"] },
        }),
        CallLogModel.countDocuments({
          occ: { $gte: startOfDay },
          sta: "ANSWERED",
        }),
        CallLogModel.countDocuments({ ncb: true, cbd: false }),
        MessageLogModel.countDocuments({ sta: { $in: ["QUEUED", "SENT"] } }),
        NotificationModel.countDocuments({ red: false }),
        InvoiceModel.countDocuments({}),
      ]);

      return {
        totalPackages,
        totalCustomers,
        totalLeads,
        totalCalls,
        missedToday,
        answeredToday,
        pendingCallbacks,
        messagesSent,
        unreadNotifications,
        totalInvoices,
      };
    }

    const todayStr = new Date().toDateString();
    return {
      totalPackages: this.local.packages.length,
      totalCustomers: this.local.customers.length,
      totalLeads: this.local.leads.length,
      totalCalls: this.local.callLogs.length,
      missedToday: this.local.callLogs.filter(
        (c) =>
          new Date(c.occurredAt).toDateString() === todayStr &&
          (c.status === "MISSED" || c.status === "REJECTED")
      ).length,
      answeredToday: this.local.callLogs.filter(
        (c) =>
          new Date(c.occurredAt).toDateString() === todayStr &&
          c.status === "ANSWERED"
      ).length,
      pendingCallbacks: this.local.callLogs.filter(
        (c) => c.needsCallback && !c.callbackDone
      ).length,
      messagesSent: this.local.messageLogs.filter(
        (m) => m.status === "SENT" || m.status === "QUEUED"
      ).length,
      unreadNotifications: this.local.notifications.filter((n) => !n.read)
        .length,
      totalInvoices: this.local.invoices.length,
    };
  }
}

export const dataStore = new DataStore();
