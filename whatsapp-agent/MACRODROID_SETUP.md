# MacroDroid + UptimeRobot + Render Setup Guide

This guide connects your **Android phone (`XYZ` SIM)** → **Render #1 (`website/backend`)** → **Render #2 (`whatsapp-agent`)** + **Cloudflare Pages (`website/frontend`)**.

---

## 1. MacroDroid Setup (Android Phone with Predefined Number `XYZ`)

Install **MacroDroid** from Google Play on the Android phone holding your business SIM (`XYZ`). Grant **Phone**, **Call Log**, **Notifications**, and disable **Battery Optimization** for MacroDroid so Android never kills it in the background.

### Macro 1 — Missed Call Trigger
- **Trigger:** `Call Missed` → Select **Any Number** (or exclude known spam/personal contacts).
- **Action:** `HTTP Request`
  - **Method:** `POST`
  - **URL:** `https://<YOUR-RENDER-1-BACKEND>.onrender.com/api/webhooks/calls`
  - **Header:**
    - `Content-Type`: `application/json`
    - `x-webhook-secret`: `<YOUR_CALL_WEBHOOK_SECRET>`
  - **Body (JSON):**
    ```json
    {
      "callerPhone": "{call_number}",
      "callerName": "{call_name}",
      "calledNumber": "YOUR_PREDEFINED_XYZ_NUMBER",
      "status": "MISSED",
      "timestamp": "{year}-{month_digit}-{dayofmonth}T{hour}:{minute}:{second}+05:30",
      "source": "MACRODROID"
    }
    ```

### Macro 2 — Answered Call Ended Trigger
- **Trigger:** `Call Ended` → Select **Any Number** (incoming call answered).
- **Constraint (Recommended):** Add constraint `Call Duration > 0s` (or ensure it fires only for answered calls — note MacroDroid's `{call_duration}` variable helps filter missed vs answered).
- **Action:** `HTTP Request`
  - **Method:** `POST`
  - **URL:** `https://<YOUR-RENDER-1-BACKEND>.onrender.com/api/webhooks/calls`
  - **Header:**
    - `Content-Type`: `application/json`
    - `x-webhook-secret`: `<YOUR_CALL_WEBHOOK_SECRET>`
  - **Body (JSON):**
    ```json
    {
      "callerPhone": "{call_number}",
      "callerName": "{call_name}",
      "calledNumber": "YOUR_PREDEFINED_XYZ_NUMBER",
      "status": "ANSWERED",
      "durationSec": "{call_duration}",
      "timestamp": "{year}-{month_digit}-{dayofmonth}T{hour}:{minute}:{second}+05:30",
      "source": "MACRODROID"
    }
    ```

> **Tip:** Both macros hit the exact same endpoint. `website/backend` automatically:
> - Deduplicates double-fires inside `DUPLICATE_CALL_WINDOW_MS` (30s)
> - Checks `PREDEFINED_CALL_NUMBERS` (if you want dual-SIM filtering)
> - Normalizes Indian 10-digit numbers to `91XXXXXXXXXX`
> - On `MISSED`: pushes a **CRM Notification Bell alert** + **Owner WhatsApp alert** + **Customer apology WA message**
> - On `ANSWERED`: sends a **Customer thank-you WA message**

---

## 2. UptimeRobot Setup (Keep Both Render Services Awake)

Create two free **HTTP(s)** monitors (5-minute interval):
1. `https://<YOUR-RENDER-1-BACKEND>.onrender.com/ping`
2. `https://<YOUR-RENDER-2-WA-AGENT>.onrender.com/ping`

Both `/ping` routes are ultra-lightweight (`200 OK` JSON) so they keep the Node.js servers warm without touching the database or WhatsApp socket.

---

## 3. Anti-Ban Protections Built Into `whatsapp-agent`

- **Baileys WebSocket Engine** (default): zero Chromium, ~100–180 MB RAM on Render.
- **Single-flight FIFO Queue** with high-priority lane for owner missed-call alerts.
- **Randomized Jitter Delay:** 4–10 seconds between outbound messages (`MIN_SEND_DELAY_MS` / `MAX_SEND_DELAY_MS`).
- **Human Typing Presence:** sends `composing` → pauses 1.5–4s → `paused` before sending text.
- **WhatsApp Existence Check:** verifies the number is on WhatsApp before sending (avoids invalid-JID penalties).
- **Per-Caller Cooldown:** max 1 auto-reply per caller every 30 minutes (`RECIPIENT_COOLDOWN_MS`).
- **Template Rotation:** alternates natural phrasing variants in `website/backend/src/utils/templates.ts`.
- **Hourly & Daily Rate Caps:** defaults to `40/hour` and `200/day`.

---

## 4. Environment Variables Checklist

### Render #2 (`whatsapp-agent/`)
- `WA_ENGINE=baileys` (or `openwa` / `mock`)
- `MONGODB_URI=<ATLAS_M0_URI>` *(persists WhatsApp QR session in `wa_sessions` — zero paid Render Disk needed!)*
- `MONGODB_DB_NAME=radha_travels`
- `WA_SESSION_ID=radha_primary`
- `INTERNAL_API_KEY=<SAME_RANDOM_SECRET>`

### Render #1 (`website/backend/`)
- `MONGODB_URI=<ATLAS_M0_URI>` *(optional locally; falls back to `data/store.json`)*
- `MONGODB_DB_NAME=radha_travels`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` *(free forever CDN for images — MongoDB stores URLs only)*
- `CORS_ORIGIN=https://<YOUR-SITE>.pages.dev`
- `CALL_WEBHOOK_SECRET=<SECRET_USED_IN_MACRODROID>`
- `INTERNAL_API_KEY=<SAME_AS_RENDER_2>`
- `WHATSAPP_AGENT_URL=https://<YOUR-RENDER-2-WA-AGENT>.onrender.com`
- `OWNER_ALERT_PHONE=91<YOUR_OWNER_WHATSAPP_NUMBER>`
- `PREDEFINED_CALL_NUMBERS=` *(optional comma-separated filter)*

### Cloudflare Pages (`website/frontend/`)
- `VITE_API_URL=https://<YOUR-RENDER-1-BACKEND>.onrender.com`
