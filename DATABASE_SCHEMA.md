# Radha Travels — Database Architecture & Schema Guide

> **Purpose:** Reference specification for developers and AI agents working on the `radha_travels` MongoDB database. Follow these rules whenever adding fields, collections, indexes, or migrations so the database remains compact, collision-free, fast, and scalable long-term.

---

## 1. Core Design Principles

1. **Compact BSON Keys (`3` chars default, `4+` chars on collision)**
   MongoDB stores field key names inside every BSON document. Keeping keys short (e.g., `nam` instead of `customerName`, `con` instead of `customerPhone`, `pac` instead of `package`) reduces document size on disk and in WiredTiger RAM cache—critical for Atlas M0 (512 MB) and high-volume logs over years.
2. **Readable API / Compact Storage Separation**
   - **Inside MongoDB (`models.ts`):** Store short BSON keys only (`nam`, `con`, `titl`, etc.) with `versionKey: false` and compact timestamps (`crt`, `upd`).
   - **In Backend TypeScript & HTTP API (`dataStore.ts`):** Map short BSON keys ↔ descriptive TypeScript/JSON fields (`name`, `phone`, `title`, etc.) so frontend/CRM code stays readable without bloating MongoDB.
3. **Shard-Ready Key (`shk`) on Every Collection**
   Every collection carries a deterministic `shk` field and compound indexes prefixed with `shk`, allowing seamless ranged/hashed sharding if upgraded from Atlas M0 (unsharded replica set) to an Atlas Sharded Cluster (`M30+`) with zero schema migration.
4. **Integer Paise for Money & Zero Binary Blobs**
   - Store all currency values in integer paise (`subt`, `cgst`, `sgst`, `igst`, `gtot`, `paid`, `uprc`, `ltot`)—never floats.
   - Never store images, PDFs, or base64 files in MongoDB; store Cloudinary URLs in `med` and generate printable E-Bills on `/bill/:tok`.
5. **Rolling Per-Document TTL Auto-Pruning for High-Churn Logs**
   `cal` (30 days via `CALL_LOG_TTL_DAYS` on `occ`), `msg` (30 days via `MESSAGE_LOG_TTL_DAYS` on `crt`), `ntf` (30 days via `NOTIFICATIONS_TTL_DAYS` on `crt`), and `aud` (30 days via `AUDIT_LOG_TTL_DAYS` on `crt`) expire independently per document after their own 30-day window via MongoDB TTL indexes—never wiped on a fixed calendar date. Customers (`cus`), Leads (`led`), Invoices (`inv`), Packages (`pac`), Media (`med`), and WhatsApp Session (`was`) remain permanent.

---

## 2. Short Naming & Collision Resolution Rules

When adding a new field:
1. **Default to 3 lowercase letters** based on the domain root (`nam`, `con`, `eml`, `cit`, `not`, `src`, `sta`, `cat`, `rte`, `pax`, `dur`, `bdy`, `err`, `typ`, `red`, `url`, `fld`, `cap`, `wid`, `hgt`, `byt`, `tok`, `gst`, `sum`, `sid`, `shk`, `crt`, `upd`).
2. **Use `4+` lowercase letters if there is ANY collision** within a schema or across related meanings:
   - `con` = primary contact phone vs **`cons`** = `contactNumbers[]`, **`cnam`** = caller name, **`ccon`** = called number
   - `act` ambiguous -> **`actr`** (`actorName`), **`actn`** (`action`), **`modl`** (`module`)
   - `cid` (`customerId`) vs **`clid`** (`callLogId`)
   - `typ` (`type`) vs **`rtyp`** (`resourceType`)
   - `from` (`fromCity`) vs **`toci`** (`toCity` — avoids `to` ambiguity)
   - `titl` (`title`) vs `slgn` (`slogan`), `seot` (`seoTitle`), `seod` (`seoDescription`)
   - `pblg` (`publishedOnGrid`), `dura` (`duration`), `vehi` (`vehicle`), `prcl` (`priceLabel`), `advl` (`advanceLabel`)
   - Invoice money: `subt`, `cgst`, `sgst`, `igst`, `gtot`, `paid`, `uprc`, `ltot`, `gstr`, `invn`, `gstn`, `ints`, `itms`
   - WhatsApp session: `snam`, `akey`, `ourl`, `whid`, `wurl`, `wevt`, `wsec`, `pnam`, `auto`, `lcon`
3. **Never rename or reuse an existing short key for an incompatible meaning** within the same collection.

---

## 3. Global Short-Key Dictionary (Reserved Keys)

Check this table before inventing any new key:

| Key | Meaning | Key | Meaning | Key | Meaning |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `actn` | action | `dur` | durationSec | `pblg` | publishedOnGrid |
| `actr` | actorName | `dura` | duration (text) | `pick` | pickupPoints[] |
| `advl` | advanceLabel | `eml` | email | `pid` | external/public ID |
| `akey` | apiKey | `err` | errorMessage | `pnam` | pushName |
| `aqid` | agentQueueId | `excl` | exclusions[] | `prcl` | priceLabel |
| `auto` | autoRestart (bool) | `fld` | folder | `prio` | priority |
| `bdy` | body / message | `from` | fromCity | `pts` | itinerary points[] |
| `bene` | benefits[] | `gst` | isGst (bool) | `qty` | quantity |
| `byt` | bytes | `gstn` | customerGstin | `red` | read (bool) |
| `cap` | caption | `gstr` | gstRatePercent | `rte` | route |
| `cat` | category | `gtot` | grandTotalPaise | `rtyp` | resourceType |
| `cbat` | callbackDoneAt | `guid` | guidelines[] | `seod` | seoDescription |
| `cbd` | callbackDone | `hgt` | height | `seot` | seoTitle |
| `cbnt` | callbackNote | `hsn` | hsnSac | `sgst` | sgstPaise |
| `ccon` | calledNumber | `igst` | igstPaise | `shk` | **shardKey** |
| `cgst` | cgstPaise | `img` | image | `sid` | sessionId |
| `cid` | customerId | `ints` | isInterState | `slg` | slug |
| `cit` | city | `invn` | invoiceNumber | `slgn` | slogan |
| `clid` | callLogId | `itin` | itinerary[] | `snam` | sessionName |
| `cnam` | callerName | `itms` | lineItems[] | `src` | source |
| `con` | contact / phone | `lbl` | label | `sta` | status |
| `cons` | contactNumbers[] | `lcal` | lastCallAt | `stop` | routeStops[] |
| `crt` | createdAt | `lcon` | lastConnectedAt | `subt` | subtotalPaise |
| `day` | day label | `loc` | locationName | `sum` | summary |
| `desc` | description | `ltot` | lineTotalPaise | `tcal` | totalCalls |
| `dir` | direction (IN/OUT) | `mcal` | missedCalls | `tdt` | travelDate |
| `modl` | module | `nam` | name | `tier` | pricingTiers[] |
| `ncb` | needsCallback | `not` | notes / tier note | `titl` | title |
| `occ` | occurredAt | `ourl` | openwaUrl | `toci` | toCity |
| `paid` | paidPaise | `pac` | package (col name) | `tok` | shareToken |
| `pax` | passengers | `prc` | price | `psch` | pickupSchedules[] |
| `typ` | type | `upd` | updatedAt | `uprc` | unitPricePaise |
| `url` | secureUrl | `vehi` | vehicle | `wevt` | webhookEvents[] |
| `whid` | webhookId | `wid` | width | `wsec` | webhookSecret |
| `wurl` | webhookUrl | | | | |

---

## 4. Collection Reference (`radha_travels`)

Source of truth: [models.ts](file:///c:/Users/ASUS/OneDrive/Pictures/%E3%83%89%E3%82%AD%E3%83%A5%E3%83%A1%E3%83%B3%E3%83%88/Desktop/Radha%20Travels/website/backend/src/db/models.ts) & [dataStore.ts](file:///c:/Users/ASUS/OneDrive/Pictures/%E3%83%89%E3%82%AD%E3%83%A5%E3%83%A1%E3%83%B3%E3%83%88/Desktop/Radha%20Travels/website/backend/src/services/dataStore.ts)

| Collection | Purpose | `shk` Value | Indexes |
| :--- | :--- | :--- | :--- |
| **`pac`** | Tour packages catalog (seeded from [packagesData.ts](file:///c:/Users/ASUS/OneDrive/Pictures/%E3%83%89%E3%82%AD%E3%83%A5%E3%83%A1%E3%83%B3%E3%83%88/Desktop/Radha%20Travels/website/frontend/src/data/packagesData.ts)) | Normalized category (`pilgrim`, `konkan`, etc.) | `{shk:1, slg:1}` (unique), `{pid:1}` (unique), `{cat:1, pblg:1}`, `{from:1, toci:1}` |
| **`cus`** | Unique customer profiles keyed by normalized phone | First 6 digits of phone (`phoneShardKey`) | `{con:1}` (unique), `{shk:1, con:1}`, `{lcal:-1}`, `{eml:1}` (sparse) |
| **`led`** | Sales & missed-call leads linked to `cus` | `YYYYMM` (`monthShardKey`) | `{shk:1, cid:1, crt:-1}`, `{sta:1, prio:1, crt:-1}` |
| **`cal`** | Inbound call logs (MacroDroid / telephony, rolling TTL 30d) | `YYYYMM` of `occ` | `{shk:1, occ:-1}`, `{con:1, occ:-1}`, `{sta:1, ncb:1, cbd:1, occ:-1}`, `{occ:1}` (TTL) |
| **`msg`** | WhatsApp outbound dispatch logs (rolling TTL 30d) | `YYYYMM` of `crt` | `{shk:1, crt:-1}`, `{con:1, cat:1, crt:-1}`, `{dir:1, crt:-1}`, `{crt:1}` (TTL) |
| **`ntf`** | Live admin dashboard notifications (rolling TTL 30d) | `YYYYMM` of `crt` | `{shk:1, crt:-1}`, `{red:1, crt:-1}`, `{crt:1}` (TTL) |
| **`med`** | Cloudinary media metadata (URLs only) | Normalized asset `cat` | `{pid:1}` (unique), `{shk:1, crt:-1}` |
| **`inv`** | Zero-storage E-Bills (integer paise) | `YYYYMM` of `crt` | `{invn:1}` (unique), `{tok:1}` (unique), `{shk:1, crt:-1}`, `{con:1, crt:-1}` |
| **`aud`** | System & CRM audit logs (rolling TTL 30d) | `modl` | `{shk:1, crt:-1}`, `{crt:1}` (TTL) |
| **`was`** | Persistent OpenWA session + API key + webhook config (`radha-travels-bot`) | `"wa-bot"` | `{snam:1}` (unique), `{shk:1, upd:-1}` |

---

## 5. Checklist for Adding a New Field or Collection

1. **Check the dictionary above** and choose a collision-free **3-char** key (or **4+ chars** if ambiguous or colliding).
2. **Add the short key** to the Mongoose schema in [models.ts](file:///c:/Users/ASUS/OneDrive/Pictures/%E3%83%89%E3%82%AD%E3%83%A5%E3%83%A1%E3%83%B3%E3%83%88/Desktop/Radha%20Travels/website/backend/src/db/models.ts) (include `shk` and add/update compound indexes if queried or sorted by the new field).
3. **Update mappers in [dataStore.ts](file:///c:/Users/ASUS/OneDrive/Pictures/%E3%83%89%E3%82%AD%E3%83%A5%E3%83%A1%E3%83%B3%E3%83%88/Desktop/Radha%20Travels/website/backend/src/services/dataStore.ts)** (`fromDoc` / `toBson` / `LocalSnapshot`) so both MongoDB Atlas and local JSON fallback stay 1:1.
4. **Update this `DATABASE_SCHEMA.md` dictionary** so future agents see the newly reserved short key.
5. **Sync indexes** (`await Model.syncIndexes()`, or run [migrateAtlas.ts](file:///c:/Users/ASUS/OneDrive/Pictures/%E3%83%89%E3%82%AD%E3%83%A5%E3%83%A1%E3%83%B3%E3%83%88/Desktop/Radha%20Travels/website/backend/scripts/migrateAtlas.ts)) and verify `pac` (real packages) is never overwritten with demo data.
