# Soo Coffee — Contactless QR Dine-In Ordering Demo

A specialty third-wave cafe contactless ordering web application demo for **"Soo Coffee"** (*Artisanal Brews & Slow Living Kitchen*).

This is a frontend-only portfolio-grade prototype built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Framer Motion**, and **Zustand** (with `persist`).

---

## ☕ Key Features

1. **Table-Bound Session (`/t/:tableId`):**
   * Pre-assigned table URLs (e.g., `/t/D5`, supporting tables `D1` through `D10`).
   * Table chip displayed in header. Unknown table IDs show a branded recovery page.
2. **One-Time Identity Verification (Fake OTP):**
   * Diners browse and build orders without logging in.
   * On placing the first order, a bottom sheet prompts for Name + Indian mobile number (`+91`).
   * Simulated 6-digit OTP (accepts any 6 digits in demo mode, auto-advances, handles paste, 30s countdown timer).
   * Verifying automatically places the order without a second tap.
3. **Multi-Round KOT Lifecycle:**
   * Orders are saved into Kitchen Order Tickets (`KOT 1`, `KOT 2`, etc.) with relative live timestamps.
   * Status progression: `Placed` ➔ `Preparing` ➔ `Ready` ➔ `Served`.
   * **Reorder** button re-adds past items while intelligently skipping out-of-stock items.
   * **Item List** tab displays a consolidated summary of all items ordered this session.
4. **Interactive Kitchen Display System (`/kitchen`):**
   * Live 4-column Kanban board synchronized across browser tabs via `BroadcastChannel` and storage events.
   * Audio ping on new order arrival.
   * Tap tickets to advance status (`Start Cooking` ➔ `Mark Ready` ➔ `Complete`).
5. **Bill Settlement & Session Reset:**
   * Steaming coffee cup loading animation (~4s) upon requesting bill.
   * Line items, 5% GST, 5% service charge, and grand total in Indian Rupees (`₹`).
   * Simulated UPI payment with 2s processing and celebration confetti.
   * Automatically clears session and cart upon payment.
6. **Printable Table Standees (`/qr`):**
   * Client-side QR generator for tables D1–D10 pointing to `/t/<table>` with print styling.
7. **Floating Demo Tools:**
   * Quick table switcher (D1–D10), kitchen view launcher, and one-click session reset.

---

## 🚀 Getting Started

### 1. Prerequisites
* **Node.js**: v18+ (tested on Node v24)
* **npm**: v9+

### 2. Installation
```bash
npm install
```

### 3. Running Locally
```bash
npm run dev
```
Open **[http://localhost:5173/t/D5](http://localhost:5173/t/D5)** in your browser.

To expose to your local Wi-Fi network for testing on a mobile device:
```bash
npm run dev -- --host 0.0.0.0 --port 5173
```

### 4. Production Build & Validation
```bash
npm run build
npm run preview
```

---

## 📱 Demo Routes

| Route | Description |
|---|---|
| `/t/D5` | Default customer dining menu & ordering view |
| `/t/D1` … `/t/D10` | Specific table dining views |
| `/kitchen` | Staff Kitchen Display System (KDS Kanban board) |
| `/qr` | Printable QR standees generator for tables D1–D10 |

---

## 🔄 How to Reset the Session

* **Option 1 (In-App):** Tap the floating **"Demo Tools"** button on the top right, then select **"Reset Table Session & Orders"**.
* **Option 2 (Pay Flow):** Complete the bill payment flow on the **Pay Bill** tab; the session automatically resets upon checkout.
* **Option 3 (Browser):** Clear `localStorage` in DevTools (`soo_cafe_session_storage`).
