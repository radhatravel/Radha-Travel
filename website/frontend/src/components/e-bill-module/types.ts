export type EBillPaymentStatus = "PENDING" | "ADVANCE" | "PAID" | string;

export type EBillPaymentMode = "Cash" | "Online" | "Cash + Online" | string;

/**
 * Editable invoice fields persisted alongside a booking/order record.
 */
export interface EBillCustomData {
  invoiceNo?: string;
  invoiceDate?: string;
  customerName?: string;
  phone?: string;
  customerEmail?: string;
  pickupLocation?: string;
  tripName?: string;
  vehicle?: string;
  tripDate?: string;
  persons?: number | string;
  rate?: number | string;
  paymentMode?: EBillPaymentMode;
  paymentStatus?: EBillPaymentStatus;
  cashAmount?: number | string;
  onlineAmount?: number | string;
  advancePaid?: number | string;
  balanceDue?: number | string;
  notes?: string;
  savedAt?: string;
}

/**
 * Generic booking/order payload accepted by the e-bill components and utilities.
 */
export interface EBillRecord {
  _id?: string;
  bookingId?: string;
  id?: string;
  customerName: string;
  phone: string;
  pickupLocation?: string;
  tripName: string;
  vehicle?: string;
  tripDate?: string;
  persons?: number | string;
  defaultRate?: number;
  status?: string;
  paymentStatus?: EBillPaymentStatus;
  paidAmount?: number;
  paymentMode?: EBillPaymentMode;
  paymentNote?: string;
  generatedInvoiceNo?: string;
  createdAt?: string | number | Date;
  invoiceCustomData?: EBillCustomData;
  [key: string]: unknown;
}

/**
 * Normalized editable/display values computed for a single A4 bill render.
 */
export interface ResolvedEBillData {
  invoiceNo: string;
  invoiceDate: string;
  customerName: string;
  phone: string;
  customerEmail: string;
  pickupLocation: string;
  tripName: string;
  vehicle: string;
  tripDate: string;
  persons: number;
  rate: number;
  paymentMode: string;
  paymentStatus: string;
  cashAmount: number;
  onlineAmount: number;
  advancePaid: number;
  notes: string;
}

/**
 * Computed monetary totals for an invoice.
 */
export interface EBillTotals {
  totalAmount: number;
  advancePaid: number;
  balanceDue: number;
  effectiveStatus: "PENDING" | "ADVANCE" | "PAID";
}

/**
 * Configurable branding, contact details, colors, and image URLs.
 */
export interface EBillBrandConfig {
  companyName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  website?: string;
  gstOrRegNo?: string;
  authorizedSignatoryLabel: string;
  footerNote: string;
  termsAndConditions: string[];
  colors: {
    primary: string;
    dark: string;
    border: string;
    accentGreen: string;
  };
  assets: {
    logoUrl: string;
    headerLogoUrl: string;
    stampUrl: string;
    patternUrl: string;
    skylineUrl?: string;
  };
}

export interface EBillActionResult {
  success: boolean;
  whatsappSent?: boolean;
  message?: string;
}

/**
 * Transport adapter connecting the e-bill UI to any backend or local state.
 */
export interface EBillAdapter {
  saveAndLock?: (params: {
    id: string;
    invoiceCustomData: EBillCustomData;
    adminToken?: string | null;
  }) => Promise<EBillActionResult>;
  sendWhatsApp?: (params: {
    id: string;
    phone?: string;
    pdfBase64?: string;
    adminToken?: string | null;
  }) => Promise<EBillActionResult>;
  getForPrint?: (params: {
    id: string;
    adminToken?: string | null;
  }) => Promise<EBillRecord | null>;
  verifyUnlockPassword?: (params: {
    password: string;
  }) => Promise<{ success: boolean; message?: string }>;
  updatePaymentStatus?: (params: {
    id: string;
    paymentStatus: EBillPaymentStatus;
    paidAmount?: number;
    paymentNote?: string;
    paymentMode?: EBillPaymentMode;
    sendWhatsApp?: boolean;
    pdfBase64?: string;
    adminToken?: string | null;
  }) => Promise<EBillActionResult>;
}

export interface EBillPDFOptions {
  quality?: number;
  pixelRatio?: number;
  backgroundColor?: string;
  fileName?: string;
}
