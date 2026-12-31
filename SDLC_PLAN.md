# Radha Travels Ecosystem — SDLC Tracker

## Zero-Cost Lean Architecture (3 Deployable Services)
- `website/frontend/` — Public website + `/crm` Admin UI + printable `/bill/:token` E-Bill page (**Cloudflare Pages** — Vite + React 19 + TS + Tailwind v4)
- `website/backend/` — Unified Core + CRM API (**Render #1** — Express + TS + **MongoDB Atlas M0 512 MB via Mongoose**)
  - **Cloudinary** signed direct uploads (free forever image CDN — MongoDB stores only `secureUrl` + `publicId`)
  - **Zero-storage E-Bills** (integer-paise GST/Non-GST invoice records; NO PDF generated or stored on server — customer views printable page to Print / Save PDF / Share via WhatsApp link)
  - Call Webhook Hub (MacroDroid) + Owner Alert Service + WhatsApp Agent Bridge
- `whatsapp-agent/` — Low-RAM WhatsApp Agent (**Render #2** — **Baileys** default + OpenWA adapter + Mock mode, Anti-Ban queue, UptimeRobot `/ping`, and **MongoDB `wa_sessions` auth persistence** so zero paid Render Disk is needed)

## Phase Gates & Checklist

### Phase 1: Architecture Freeze
- [x] Remove empty `crm-system/` folder and consolidate CRM into `website/backend/`
- [x] Lock DB: **MongoDB Atlas M0 (512 MB Free Forever, `ap-south-1` Mumbai)** with compound + TTL indexes & integer-paise money fields
- [x] Lock Media: **Cloudinary** direct signed uploads (zero Render bandwidth/RAM)
- [x] Lock E-Bills: **Zero-storage printable web page** (`/bill/:token`) shared as WhatsApp link
- [x] Lock Call Event source: Android phone + MacroDroid webhook (`MISSED` & `ANSWERED`) + Dev Simulator
- [x] Lock WhatsApp engine: Baileys + MongoDB `wa_sessions` persistence + Anti-Ban algorithm + UptimeRobot `/ping`

### Phase 2: Backend (`website/backend`)
- [x] `CORE-01`: Mongoose schemas (`Customer`, `Lead`, `CallLog`, `MessageLog`, `Notification`, `MediaAsset`, `Invoice`, `AuditLog`) with compound & TTL indexes
- [x] `CORE-02`: Call Webhook (`POST /api/webhooks/calls`), simulator, missed-call callback queue, real-time SSE notifications & WhatsApp bridge
- [x] `CORE-03`: Cloudinary signed upload endpoint (`POST /api/media/signature`) & metadata registry (`GET/POST /api/media`)
- [x] `CORE-04`: Zero-storage GST/Non-GST E-Bill API (`POST /api/invoices`, `GET /api/invoices/public/:shareToken`, `POST /api/invoices/:shareToken/share-whatsapp`)

### Phase 3: WhatsApp Agent (`whatsapp-agent`)
- [x] `AGT-01`: Pluggable engine (`baileys` default, `openwa` adapter, `mock` dev mode)
- [x] `AGT-02`: MongoDB `wa_sessions` auth state (`useMongoAuthState`) with local disk fallback
- [x] `AGT-03`: Anti-Ban queue (FIFO + priority lane, jittered delays, typing simulation, WA existence check, cooldowns, dedup, hourly/daily caps)

### Phase 4: Next Wiring & Deployment
- [x] `WEB-01`: `Calls & WhatsApp` tab inside `/crm`
- [ ] `WEB-02`: Add printable `/bill/:token` React page (`window.print()` / Save PDF / Share) & Cloudinary direct uploader inside CRM image fields
- [ ] `QA-01`: Provision MongoDB Atlas M0 + Cloudinary, deploy Render #2 + Render #1 + Cloudflare Pages, wire UptimeRobot `/ping` & Android MacroDroid
