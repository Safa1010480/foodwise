# FoodWise — Your Illustrated Hostel Kitchen

FoodWise is a mobile-first web app designed to help hostel students reduce food waste. Styled like an interactive vintage illustrated kitchen storybook, it helps students scan groceries, track expiry dates in Pakistan time (`Asia/Karachi`), get ranked recipe ideas, manage a shopping list, and review real waste trends.

---

## Features

1. **Interactive Vintage Kitchen Experience:** Animated double kitchen doors on `/`, an interactive vintage refrigerator and kitchen cabinets on `/kitchen`, and consistent hand-drawn pen-and-ink SVG doodles throughout.
2. **Private Student Accounts:** Register, login, and logout with `bcryptjs` password hashing, HTTP-only JWT cookies (`jose`), MongoDB-backed login rate limiting, Next.js 16 `src/proxy.js` route protection, and per-route `getCurrentUser()` checks.
3. **Kitchen Shelves (`/inventory`):** Add, edit, search, filter by category, paginate, view Pakistan-time expiry badges, and mark items **Used**, **Wasted** (with reason), or **Delete**.
4. **Expiry Reminder Board (`/alerts`):** Highlights items past their date (with guidance to inspect smell, appearance, and texture before discarding) and items expiring within 3 days, with a live navbar alert badge.
5. **Grocery Photo Scanner (`/scan` & `/scan/history`):** Browser-side image compression, Vercel Blob upload, Gemini Vision extraction, strict Zod validation, AI-estimated expiry dates requiring user confirmation before saving, and paginated scan history with **"Was this correct?"** feedback.
6. **Recipe Suggestions (`/recipes`):** Live-seeded from **Wikibooks Cookbook (CC BY-SA 4.0)**, ranked by required ingredient match % and expiry urgency, filtered by your diet/allergies/dislikes (with warnings on conflicting optional add-ins), plus an AI **"Explain & Substitute"** assistant and favourite recipes.
7. **Shopping List (`/shopping`):** Add, edit, delete, mark bought, group by category, and double-click-safe **"Move bought items to kitchen"** with quantity & expiry confirmation.
8. **Waste Dashboard (`/waste`):** Real Used vs. Wasted totals, 7-day weekly and 6-month monthly charts (Pakistan time), most wasted items, and recent activity — zero invented estimates.

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router, plain JavaScript) + React 19
- **Styling:** Tailwind CSS v4 (Warm Cream, Ink Black, Rusted Burnt Orange, Muted Sage Green)
- **Database:** MongoDB Atlas + Mongoose 9 (cached serverless connection in `src/lib/db.js`)
- **Validation:** Zod 4 (`src/lib/validators.js`) on all API payloads and AI JSON responses
- **AI & Storage:** Google Gemini (`@google/genai`) + Vercel Blob (`@vercel/blob`)
- **Hosting:** Vercel (auto-deploy on push)

```text
src/
├── proxy.js                 # Next.js 16+ route boundary guard
├── app/
│   ├── page.jsx             # Illustrated Kitchen Entrance (/)
│   ├── (auth)/              # /login, /register
│   ├── (dashboard)/         # /kitchen, /inventory, /alerts, /scan, /scan/history, /recipes, /shopping, /waste, /profile
│   └── api/                 # Auth-checked, userId-scoped Route Handlers
├── components/              # Vintage UI components & SVG doodles
├── lib/                     # db, auth, dates (Asia/Karachi), validators, rateLimit, aiScanner, aiRecipeHelper, recipeRanker, ingredientParser
└── models/                  # User, LoginAttempt, InventoryItem, WasteLog, Scan, AiUsage, Recipe, FavoriteRecipe, ShoppingItem
scripts/
├── seedRecipes.js           # Live Wikibooks Cookbook seeder (CC BY-SA 4.0)
└── testScanAccuracy.js      # 20-photo Gemini Vision accuracy evaluator
tests/                       # Automated Node.js tests (node --test)
```

---

## Local Setup

1. **Install dependencies** (on Windows PowerShell, use `npm.cmd`):
   ```powershell
   npm.cmd install
   ```
2. **Create `.env.local`** by copying `.env.example` and filling in your own keys (never commit `.env.local`).
3. **Seed approved Wikibooks Cookbook recipes:**
   ```powershell
   npm.cmd run seed:recipes
   ```
4. **Start the development server:**
   ```powershell
   npm.cmd run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Required Environment Variables (Names Only)

Configure these in `.env.local` locally and in **Vercel → Project Settings → Environment Variables**:

| Variable Name | Purpose |
| :--- | :--- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Random secret (at least 32 characters) for signing HTTP-only session cookies |
| `GEMINI_API_KEY` | Google AI Studio API key for Gemini Vision and recipe explanations |
| `GEMINI_MODEL` | Gemini model ID (e.g., `gemini-3.8-flash`) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob storage token for uploaded grocery scan photos |

---

## AI Pipeline & Safety Controls

- **Client Compression (`src/lib/imageCompress.js`):** Resizes photos to max 1280px JPEG before upload.
- **Structured Validation:** Every Gemini response (photo scan and recipe explanations) is parsed and validated with strict **Zod** schemas; invalid responses are rejected cleanly.
- **Timeouts & Latency:** Calls use `dns.setDefaultResultOrder("ipv4first")`, `thinkingConfig: { thinkingLevel: "minimal" }` (with `"low"` fallback), a **45-second timeout**, and `maxDuration = 60` on Vercel.
- **Shared Daily Quota:** Each user is limited to **20 AI requests per day** (resets midnight `Asia/Karachi`) stored in `AiUsage`. Failed calls automatically refund the quota slot.
- **Human-in-the-Loop Confirmation:** AI-guessed expiry dates are explicitly labeled as estimates and must be confirmed or edited before saving to inventory.

---

## Testing & 20-Photo Accuracy Evaluation

- **Automated unit & security tests:**
  ```powershell
  npm.cmd test
  ```
- **Production build & security audit:**
  ```powershell
  npm.cmd run build
  npm.cmd audit
  ```
- **20-Photo AI Accuracy Test:**
  1. Copy `scripts/accuracy-expected.example.json` to `scripts/accuracy-expected.json`.
  2. Put your 20 grocery photos in `scripts/test-photos/` and fill in `expectedItems` for each file.
  3. Run:
     ```powershell
     npm.cmd run test:accuracy
     ```

---

## Licences & Attribution

- **Recipes:** Seeded directly from live [Wikibooks Cookbook](https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents) pages under the **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** licence. Every recipe stores its exact `sourceName`, `sourceUrl`, `license`, and displays *"Adapted from Wikibooks Cookbook (CC BY-SA 4.0)."* with a clickable link to the original page.
- **App Code:** Built as a student project for educational use.
