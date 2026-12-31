# Portable E-Bill / Invoice Module (`e-bill-module`)

A self-contained, framework-agnostic React + TypeScript + NestJS module extracted for drop-in reuse across projects. Zero `@/` path aliases — copy this folder into any React, Vite, Next.js, or TanStack project and connect your data + branding.

## Folder Structure

```text
e-bill-module/
├── assets/                     # Visual logos, stamp & watermark pattern
├── backend/                    # Portable NestJS controller, service & dynamic module
│   ├── ebill.controller.ts
│   ├── ebill.module.ts
│   └── ebill.service.ts
├── components/
│   ├── EBillDocument.tsx       # A4 printable/editable receipt with lock, PDF & WhatsApp
│   ├── EBillList.tsx           # Searchable directory + detail view with INV-A0001 IDs
│   └── EBillPrintPage.tsx      # Public standalone /print route view
├── config/
│   └── defaultBrand.ts         # Default brand config + mergeBrandConfig() helper
├── services/
│   └── ebillApiClient.ts       # Fetch REST client implementing EBillAdapter
├── utils/
│   ├── formatters.ts           # Sequential INV numbering, INR formatting, split totals
│   └── pdfGenerator.ts         # Client-side A4 PDF export via html-to-image + jsPDF
├── index.ts                    # Frontend barrel exports (keeps @nestjs out of client bundles)
├── types.ts                    # Shared TypeScript interfaces & asset declarations
└── README.md
```

## Peer Dependencies (Frontend)

Install these packages in the host frontend project:

```bash
npm install react lucide-react date-fns html-to-image jspdf
```

## Quick Start (Frontend)

### 1. Render the full E-Bill directory in an Admin Dashboard

```tsx
import {
  EBillList,
  createEBillApiClient,
} from "./e-bill-module";

const ebillApi = createEBillApiClient({
  baseUrl: "https://api.yourdomain.com/ebills",
  getAuthToken: () => localStorage.getItem("adminToken"),
});

export function AdminBillsTab({ bookings }: { bookings: any[] }) {
  return (
    <EBillList
      records={bookings}
      adapter={ebillApi}
      brand={{
        companyName: "Your Company Name",
        tagline: "Tour & Travel Services",
        phone: "+91 98765 43210",
        email: "billing@yourdomain.com",
        address: "123 Main Road, Pune, Maharashtra",
      }}
    />
  );
}
```

### 2. Render a Single Printable / Editable Bill

```tsx
import { EBillDocument } from "./e-bill-module";

<EBillDocument
  record={booking}
  unlockPassword="optional-local-pin"
  onSaved={(customData) => console.log("Saved:", customData)}
/>
```

### 3. Render a Public Print Route (`/invoice-print`)

```tsx
import { EBillPrintPage, createEBillApiClient } from "./e-bill-module";

const api = createEBillApiClient({ baseUrl: "https://api.yourdomain.com/ebills" });

export function PrintRoute({ id }: { id: string }) {
  return <EBillPrintPage recordId={id} adapter={api} />;
}
```

## Quick Start (NestJS Backend)

Wire `EBillModule.register()` in your NestJS app module with any database (`EBILL_REPOSITORY`) and WhatsApp/email sender (`EBILL_NOTIFIER`):

```ts
import { Module } from "@nestjs/common";
import { EBillModule } from "./e-bill-module/backend/ebill.module";

@Module({
  imports: [
    EBillModule.register({
      repositoryProvider: { provide: "EBILL_REPOSITORY", useClass: YourBookingRepo },
      notifierProvider: { provide: "EBILL_NOTIFIER", useClass: YourWhatsAppService },
    }),
  ],
})
export class AppModule {}
```

### Endpoints Provided by `EBillController` (`/ebills/*`)

- `GET /ebills/:id/print` — Fetch record & auto-assign sequential `INV-A0001` ID if missing
- `POST /ebills/:id/invoice` — Save & lock `invoiceCustomData`
- `POST /ebills/:id/invoice/whatsapp` — Dispatch template-rendered E-Bill + optional PDF via `EBILL_NOTIFIER`
- `PUT /ebills/:id/payment` — Update `PENDING | ADVANCE | PAID`, paid amount, split mode, and optional WhatsApp alert
- `GET /ebills/templates` & `POST /ebills/templates` — Manage message templates
