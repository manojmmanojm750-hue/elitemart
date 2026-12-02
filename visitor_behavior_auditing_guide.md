# Visitor Behavior Auditing & Email Dossier — Implementation Guide

This document explains how the **Visitor Behavior Auditing & Lead Dossier** system works in this project, how it extracts user activity (which person, which pages, time spent, clicks, and detected interests), and how it emails the complete audit report when a visitor submits their email or contact form.

It is structured as a **ready-to-share implementation plan** with clean code snippets so anyone can implement the same system in a Next.js (App Router) project, plus a roadmap for scaling it in the future.

---

## 1. System Architecture Overview

```mermaid
flowchart TD
    A["Visitor Browses Website"] --> B["VisitorBehaviorTracker (Headless Component)"]
    B -->|"Route Change (usePathname)"| C["recordPageView & recordPageDuration"]
    B -->|"Global Click Capture"| D["recordButtonClick (button, a, role=button)"]
    B -->|"beforeunload / visibilitychange"| E["syncBehaviorWithServer (sendBeacon)"]

    C & D --> F["detectInterest (Keyword Matching)"]
    F --> G["localStorage (akvorix_visitor_behavior) + Cookie Summary"]

    E -->|"POST /api/visitors (sync_behavior)"| H["Server Storage (visitorStats.json)"]

    I["Visitor Submits Email / Contact Form"] -->|"captureVisitorEmail() or /api/contact"| J["Attach Full VisitorBehavior Dossier"]
    J --> K["generateBehaviorHtml(behavior)"]
    K --> L["Resend API -> Email Sent to Owner"]
```

### Core Files in This Project
| File | Role |
| :--- | :--- |
| `src/lib/visitorTracker.ts` | Data models, `localStorage`/cookie persistence, interest inference, `sendBeacon` sync, and HTML email report generator. |
| `src/components/analytics/VisitorBehaviorTracker.tsx` | Headless React component mounted in root `layout.tsx` that listens to route changes, dwell time, tab switches, and all clicks. |
| `src/app/api/visitors/route.ts` | Backend API handling `sync_behavior`, `capture_email` (sends behavior dossier email), and `track_visit` counters. |
| `src/app/api/contact/route.ts` | Contact & Expert Enquiry API that appends the visitor's behavior dossier to lead inquiry emails. |
| `src/lib/resend.ts` | Resend SDK client and destination email configuration. |
| `src/components/ui/FirstVisitEmailModal.tsx` | Timed popup (7s delay) that captures visitor email and triggers `captureVisitorEmail()`. |

---

## 2. How Behavior Is Extracted & Read

### A. Identifying the Person (`visitorId`)
Every visitor gets a persistent anonymous ID stored in both `localStorage` and a 1-year cookie (`akvorix_vid`). This links multiple page visits and clicks to the same person before they ever type their email.

```ts
export function getVisitorId(): string {
  if (typeof window === "undefined") return "";

  let vid = localStorage.getItem("app_vid");
  if (!vid) {
    vid = "v_" + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
    localStorage.setItem("app_vid", vid);
    document.cookie = `app_vid=${vid}; path=/; max-age=31536000; SameSite=Lax`;
  }
  return vid;
}
```

It also captures environment context on first load:
- **Referrer:** `document.referrer || "Direct"`
- **Device:** `navigator.userAgent.includes("Mobi") ? "Mobile" : "Desktop"`

### B. Data Structure Stored Per Visitor
```ts
export interface PageVisit {
  path: string;
  title: string;
  visitCount: number;
  totalDurationSeconds: number;
  firstVisited: string;
  lastVisited: string;
}

export interface ButtonClickEvent {
  text: string;
  elementId?: string;
  elementClass?: string;
  targetUrl?: string;
  page: string;
  timestamp: string;
}

export interface VisitorBehavior {
  visitorId: string;
  sessionStarted: string;
  lastActive: string;
  totalTimeOnSiteSeconds: number;
  pages: Record<string, PageVisit>;
  clicks: ButtonClickEvent[];
  inferredInterests: string[];
  email?: string;
  referrer?: string;
  device?: string;
}
```

### C. Auditing Which Pages & How Long They Stayed
In Next.js App Router, `usePathname()` fires whenever the route changes. The tracker keeps a `useRef` timestamp of when the user entered the current page:
1. When `pathname` changes, it calculates `Math.round((now - pageEntryTimeRef.current) / 1000)` and adds that duration to the **previous** page (`recordPageDuration`).
2. It then logs a visit to the **new** page (`recordPageView`), incrementing `visitCount` and updating `lastVisited`.
3. When the user closes the tab (`beforeunload`) or switches tabs (`visibilitychange` &rarr; `hidden`), it flushes the current page's dwell time and calls `navigator.sendBeacon("/api/visitors", ...)` so data is not lost when the page unloads.

### D. Auditing Every Click (Which Button, Which Page, Where It Goes)
A single global listener in capture phase (`{ capture: true }`) catches clicks on any interactive element without needing to add `onClick` handlers to every button in the app:

```ts
const handleClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement | null;
  if (!target) return;

  const clickable = target.closest("button, a, input[type='submit'], [role='button']");
  if (!clickable) return;

  const element = clickable as HTMLElement;
  const text = (
    element.innerText ||
    element.getAttribute("aria-label") ||
    (element as HTMLInputElement).value ||
    ""
  ).trim().substring(0, 80);

  const targetUrl = element.getAttribute("href") || undefined;
  const elementId = element.id || undefined;

  if (!text && !targetUrl && !elementId) return;

  recordButtonClick({
    text: text || "Icon/Unnamed Action",
    elementId,
    targetUrl,
    page: currentPathRef.current || window.location.pathname,
  });
};

window.addEventListener("click", handleClick, { capture: true });
```
*Note: Clicks are capped to the most recent 100 events (`behavior.clicks.slice(-100)`) so `localStorage` never bloats.*

### E. Automatic Interest Inference
Every time a page is viewed or a button is clicked, the URL path and button text/href are scanned against a keyword map to tag what the visitor is interested in:

```ts
function detectInterest(behavior: VisitorBehavior, text: string) {
  const lower = text.toLowerCase();
  const keywords: Record<string, string> = {
    "real estate": "Real Estate Automation",
    "dental": "Dental Clinic Assistant",
    "pricing": "Pricing & Costs Investigation",
    "contact": "Ready to Contact / Consultation",
    "book-call": "Consultation Booking Intent",
    // Add your own domain keywords here
  };

  for (const [key, category] of Object.entries(keywords)) {
    if (lower.includes(key) && !behavior.inferredInterests.includes(category)) {
      behavior.inferredInterests.push(category);
    }
  }
}
```

---

## 3. Step-by-Step Implementation Plan (For a New Project)

### Step 1: Install Resend & Configure Environment Variables
```bash
npm install resend
```
Add these to `.env.local` (and your hosting provider's environment settings, e.g. Vercel):
```env
RESEND_API_KEY=re_your_api_key_here
CONTACT_NOTIFICATION_EMAIL=your-team@example.com
```

### Step 2: Create the Email Client (`src/lib/resend.ts`)
```ts
import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);
export const NOTIFICATION_EMAIL = process.env.CONTACT_NOTIFICATION_EMAIL || "your-team@example.com";
```

### Step 3: Create the Tracker & HTML Report Builder (`src/lib/visitorTracker.ts`)
Include:
1. `getVisitorId()`, `getVisitorBehavior()`, `saveVisitorBehavior()`
2. `recordPageView()`, `recordPageDuration()`, `recordButtonClick()`
3. `syncBehaviorWithServer()` (using `navigator.sendBeacon` with `fetch(..., { keepalive: true })` fallback)
4. `captureVisitorEmail(email)` (attaches `behavior` and POSTs `action: "capture_email"` to `/api/visitors`)
5. `generateBehaviorHtml(behavior)` — converts `VisitorBehavior` into an email-ready HTML summary containing:
   - **Detected Interests & Focus** (pill badges)
   - **Total Active Time on Site**, **Device**, and **Referrer**
   - **Pages Visited & Time Spent** (HTML table: Path, Visit Count, Duration)
   - **Buttons & Links Clicked** (last 15 actions with timestamp, button label, page path, and destination URL)

### Step 4: Create & Mount the Headless Tracker (`src/components/analytics/VisitorBehaviorTracker.tsx`)
Create the `"use client"` component with the 3 `useEffect` hooks (route/dwell time, `beforeunload`/`visibilitychange` sync, and global click listener) returning `null`.

Mount it once inside your root `src/app/layout.tsx`:
```tsx
import { VisitorBehaviorTracker } from "@/components/analytics/VisitorBehaviorTracker";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <VisitorBehaviorTracker />
      </body>
    </html>
  );
}
```

### Step 5: Create the Backend Audit API (`src/app/api/visitors/route.ts`)
Handle three `POST` actions:
1. `action === "sync_behavior"`: Saves/updates `stats.visitorJourneys[behavior.visitorId]` when the user leaves or switches tabs.
2. `action === "capture_email"`:
   - Reads the incoming `behavior` (or falls back to `stats.visitorJourneys[visitorId]`).
   - Calls `generateBehaviorHtml(currentBehavior)`.
   - Sends the email via `resend.emails.send({ from, to: NOTIFICATION_EMAIL, subject, html })`.
3. Default (`track_visit`): Increments `totalVisits` and `uniqueVisitors`.

### Step 6: Attach Behavior to Contact Forms (`src/app/api/contact/route.ts`)
On the client side when submitting any contact/enquiry form, read `getVisitorBehavior()` and include it in the JSON body:
```ts
await fetch("/api/contact", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name,
    email,
    message,
    behavior: getVisitorBehavior(),
  }),
});
```
On the server in `/api/contact`, if `behavior` is present, append `generateBehaviorHtml(behavior)` to the email HTML before calling `resend.emails.send(...)`.

---

## 4. Current Limitations & Future Roadmap ("How It Can Be")

### Important Production Note: File-Based Storage vs. Database
Currently, `/api/visitors/route.ts` persists `visitorJourneys` to a local JSON file (`src/data/visitorStats.json`) using `fs.readFile` / `fs.writeFile`.
- **On a traditional VPS / Node server:** This works out of the box.
- **On Serverless platforms (like Vercel):** The filesystem is **ephemeral/read-only** in production, meaning writes to `visitorStats.json` will not persist across deployments or serverless function cold starts. (Email sending via Resend still works because the client sends its live `localStorage` `behavior` object directly in the `POST` request.)

### Recommended Future Enhancements
1. **Move Storage to a Cloud Database:**
   - Replace `getStats()` / `saveStats()` with **Supabase (PostgreSQL)**, **Upstash Redis** (ideal for fast `visitorId` key-value lookups), or **MongoDB**.
   - This enables cross-session persistence, historical querying, and zero risk of file-write conflicts under concurrent traffic.
2. **Verify a Custom Sending Domain in Resend:**
   - Currently emails send from `onboarding@resend.dev`. Verify your own domain in Resend (e.g., `alerts@yourdomain.com`) to improve deliverability and avoid spam folders.
3. **Add Scroll Depth & Section Visibility Tracking:**
   - Use `IntersectionObserver` to log which sections of a landing page (e.g., Pricing, Testimonials, FAQ) a visitor actually read and for how long.
4. **Lead Intent Scoring:**
   - Assign weighted points (e.g., `+10` for visiting `/pricing`, `+15` for >60s dwell time, `+25` for clicking `Book Call`) and include a **Lead Temperature Score (Cold / Warm / Hot)** at the top of the email.
5. **Multi-Channel Instant Alerts:**
   - In addition to email, push high-intent lead dossiers directly to a **Slack** or **Discord** webhook, or trigger a **CRM (HubSpot / Pipedrive)** webhook.
6. **Privacy & Consent Gating:**
   - Gate `VisitorBehaviorTracker` and `recordVisit` behind your Cookie Consent state so tracking only runs after the user accepts analytics cookies (GDPR/CCPA compliance).
7. **Admin Dashboard View:**
   - Build a protected `/admin/audits` route that reads from the database to display live visitor journeys, top-performing pages, and captured leads in a searchable UI.

---

## 5. Implementation Plan: Detecting Device Name, Brand & Model/Version

Currently, `visitorTracker.ts` only checks `navigator.userAgent.includes("Mobi") ? "Mobile" : "Desktop"`. To audit the **exact device brand, model/version (e.g. Vivo V29 / V2250, Samsung SM-S918B, Pixel 8, iPhone), OS version, and Browser version**, use a **3-layer detection pipeline**.

### Architecture: 3-Layer Device Detection

```mermaid
flowchart LR
    A["Visitor Loads Page"] --> B{"navigator.userAgentData?"}
    B -->|"Yes (Chrome / Edge / Android)"| C["getHighEntropyValues(['model', 'platform', 'platformVersion', 'fullVersionList'])"]
    B -->|"No (Safari / Firefox)"| D["Parse navigator.userAgent (Regex / ua-parser-js)"]
    C & D --> E["Brand & Model Mapper (e.g. V2250 -> Vivo)"]
    E --> F["Store in VisitorBehavior.deviceDetails & Email Dossier"]
```

### Step 1: Extend the `VisitorBehavior` Data Model
Add a structured `deviceDetails` object alongside `device`:

```ts
export interface DeviceDetails {
  type: "Mobile" | "Tablet" | "Desktop" | "Unknown";
  brand: string;          // e.g. "Vivo", "Samsung", "Apple", "Google"
  model: string;          // e.g. "V2250", "SM-S918B", "Pixel 8", "iPhone"
  os: string;             // e.g. "Android"
  osVersion: string;      // e.g. "14.0.0"
  browser: string;        // e.g. "Chrome"
  browserVersion: string; // e.g. "131.0.6778"
}
```

### Step 2: Create the Async `detectDeviceInfo()` Helper
Because `navigator.userAgentData.getHighEntropyValues()` is **asynchronous**, run it once inside `VisitorBehaviorTracker.tsx` on mount and save the result into `VisitorBehavior`.

```ts
// Mapping common Android hardware model prefixes to human-readable brands
function inferBrandFromModel(model: string, ua: string): string {
  const m = model.toUpperCase();
  const u = ua.toLowerCase();

  if (m.startsWith("V2") || m.startsWith("V1") || u.includes("vivo")) return "Vivo";
  if (m.startsWith("SM-") || m.startsWith("GT-") || u.includes("samsung")) return "Samsung";
  if (m.startsWith("CPH") || m.startsWith("PEX") || u.includes("oppo")) return "Oppo";
  if (m.startsWith("RMX") || u.includes("realme")) return "Realme";
  if (m.startsWith("M2") || m.startsWith("22") || m.startsWith("23") || u.includes("xiaomi") || u.includes("redmi") || u.includes("poco")) return "Xiaomi / Redmi";
  if (m.includes("PIXEL") || u.includes("pixel")) return "Google Pixel";
  if (u.includes("oneplus") || m.startsWith("LE2") || m.startsWith("CPH24")) return "OnePlus";
  if (u.includes("iphone") || u.includes("ipad") || u.includes("macintosh")) return "Apple";
  if (u.includes("windows")) return "Windows PC";
  return "Unknown";
}

export async function detectDeviceInfo(): Promise<DeviceDetails> {
  if (typeof window === "undefined") {
    return { type: "Unknown", brand: "Unknown", model: "Unknown", os: "Unknown", osVersion: "", browser: "Unknown", browserVersion: "" };
  }

  const ua = navigator.userAgent;
  const isMobile = /Mobi|Android|iPhone/i.test(ua);
  const isTablet = /iPad|Tablet/i.test(ua);
  const type: DeviceDetails["type"] = isTablet ? "Tablet" : isMobile ? "Mobile" : "Desktop";

  let brand = "Unknown";
  let model = "Unknown";
  let os = "Unknown";
  let osVersion = "";
  let browser = "Unknown";
  let browserVersion = "";

  // Layer 1: Modern Chromium User-Agent Client Hints API (Best for Android models like Vivo, Samsung, Pixel)
  const uaData = (navigator as Navigator & { userAgentData?: any }).userAgentData;
  if (uaData && typeof uaData.getHighEntropyValues === "function") {
    try {
      const hints = await uaData.getHighEntropyValues([
        "model",
        "platform",
        "platformVersion",
        "fullVersionList",
      ]);

      model = hints.model || "Unknown";
      os = hints.platform || "Unknown";
      osVersion = hints.platformVersion || "";

      // Pick the primary non-generic browser brand
      const brandEntry = (hints.fullVersionList || []).find(
        (b: { brand: string; version: string }) => !b.brand.includes("Not") && !b.brand.includes("Chromium")
      ) || (hints.fullVersionList || [])[0];

      if (brandEntry) {
        browser = brandEntry.brand;
        browserVersion = brandEntry.version;
      }
    } catch {
      // Fallback to UA string below if blocked
    }
  }

  // Layer 2: Fallback User-Agent String Parsing (for Safari, Firefox, or when hints are empty)
  if (model === "Unknown" || !model) {
    // Android UA strings often contain: "; <Model> Build/" e.g. "; vivo V2111 Build/" or "; SM-S918B Build/"
    const androidModelMatch = ua.match(/;\s*([^;)]+?)\s+Build\//i);
    if (androidModelMatch?.[1]) {
      model = androidModelMatch[1].trim();
    } else if (/iPhone/i.test(ua)) {
      model = "iPhone";
    } else if (/iPad/i.test(ua)) {
      model = "iPad";
    } else if (/Macintosh/i.test(ua)) {
      model = "Mac";
    } else if (/Windows NT/i.test(ua)) {
      model = "Windows PC";
    }
  }

  if (os === "Unknown") {
    const androidVer = ua.match(/Android\s([\d.]+)/i);
    const iosVer = ua.match(/OS\s([\d_]+)\slike Mac OS X/i);
    const winVer = ua.match(/Windows NT\s([\d.]+)/i);
    if (androidVer) {
      os = "Android";
      osVersion = androidVer[1];
    } else if (iosVer) {
      os = "iOS";
      osVersion = iosVer[1].replace(/_/g, ".");
    } else if (winVer) {
      os = "Windows";
      osVersion = winVer[1];
    } else if (/Mac OS X/i.test(ua)) {
      os = "macOS";
    }
  }

  brand = inferBrandFromModel(model, ua);

  return { type, brand, model, os, osVersion, browser, browserVersion };
}
```

### Step 3: Optional — Install `ua-parser-js` for Full Browser/Device Dictionary
For production apps that want a maintained database of thousands of device models and browsers instead of manual regex:
```bash
npm install ua-parser-js
```
Combine `navigator.userAgentData.getHighEntropyValues(["model", "platformVersion"])` with `UAParser(navigator.userAgent)` so you get both **modern Client Hints** and **legacy UA fallback**.

### Step 4: Optional — Enable Server-Side Client Hints (`Accept-CH` Header)
In `next.config.js` (or `middleware.ts`), add `Accept-CH` headers so Chromium browsers send `Sec-CH-UA-Model` and `Sec-CH-UA-Platform-Version` directly on page/API requests:
```js
// next.config.js
async headers() {
  return [
    {
      source: "/(.*)",
      headers: [
        {
          key: "Accept-CH",
          value: "Sec-CH-UA-Model, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version, Sec-CH-UA-Full-Version-List",
        },
      ],
    },
  ];
}
```

### Step 5: Display Device Brand & Model in the Email Dossier
Update `generateBehaviorHtml(behavior)` to render the enriched device line:
```ts
const d = behavior.deviceDetails;
const deviceLabel = d
  ? `${d.brand} ${d.model} (${d.os} ${d.osVersion}) • ${d.browser} ${d.browserVersion}`.trim()
  : behavior.device || "Unknown";
```
This turns `"Mobile"` into `"Vivo V2250 (Android 14.0.0) • Chrome 131.0.6778"` inside your Resend email dossier.

### Important Browser Privacy Limitations to Know
1. **iPhone / iPad (Safari & iOS):** Apple intentionally freezes the User-Agent to `iPhone` and does **not** support `navigator.userAgentData`. Browsers on iOS cannot directly read `"iPhone 15 Pro"` vs `"iPhone 13"` — only `"iPhone"` + iOS version (though screen resolution + `window.devicePixelRatio` can optionally estimate the generation).
2. **Android Model Codes vs. Marketing Names:** `userAgentData.model` often returns the hardware code (e.g. `V2250` for Vivo V27, `SM-S918B` for Galaxy S23 Ultra). Maintaining a small JSON lookup dictionary for popular codes lets you display the friendly marketing name alongside the code.
3. **Desktop Browsers:** On Windows/Mac desktops, `model` is usually empty (`""`), so `os` (`Windows` / `macOS`) + `browser` + `browserVersion` is the primary fingerprint.

---

## 6. Implemented Extended Behavior Signals & Lead Scoring

All of the following signals are now **live in this project** (`src/lib/visitorTracker.ts`, `src/components/analytics/VisitorBehaviorTracker.tsx`, and `src/app/api/visitors/route.ts`):

| Signal | How It Is Extracted | Where It Appears |
| :--- | :--- | :--- |
| **Device Brand, Model & Version** | `initDeviceAndAttribution()` runs `detectDeviceInfo()` (Client Hints + UA fallback + brand mapper). | `behavior.deviceDetails` & `behavior.device` in Email Dossier. |
| **Scroll Depth (%)** | `requestAnimationFrame`-throttled `scroll` listener computes `(scrollY / maxScrollable) * 100` via `recordScrollDepth()`. | `pages[path].maxScrollDepth` column in the Pages Visited table. |
| **Copy / Text Selection** | `document.addEventListener("copy")` reads `window.getSelection()?.toString()` via `recordCopyEvent()`. | `behavior.copyEvents` (last 20) & yellow highlight box in Email Dossier. |
| **Form Interactions** | `document.addEventListener("focusin")` counts unique `input, textarea, select` touches via `recordFormInteraction()`. | `behavior.formInteractions` counter & Lead Score. |
| **Rage Clicks** | Clicking the same button/link label **3+ times within 1.5 seconds** triggers `recordRageClick()`. | `behavior.rageClicks` & red alert box in Email Dossier. |
| **UTM Campaign Attribution** | `URLSearchParams(window.location.search)` extracts `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`. | `behavior.utm` & Campaign line in Email Dossier. |
| **Timezone & Server Geo** | Client reads `Intl.DateTimeFormat().resolvedOptions().timeZone`; `/api/visitors` reads `x-vercel-ip-country`, `x-vercel-ip-country-region`, `x-vercel-ip-city`. | `behavior.timezone` & `behavior.geo` in Email Dossier. |
| **Session Count** | `sessionStorage` flag increments `behavior.sessionCount` on returning browser sessions. | Header badge in Email Dossier. |
| **Lead Temperature Score** | `calculateLeadScore()` scores `0–100` from pages, time on site, scroll depth, clicks, forms, copies, high-intent routes, and return visits. | `🔥 HOT` (60+), `⚡ WARM` (30–59), `❄️ COLD` (&lt;30) in Email Subject & Badge. |
