# FoodWise — Your Illustrated Kitchen

FoodWise is a mobile-first web app built to help students reduce food waste. Styled like a vintage illustrated kitchen storybook, it lets users scan groceries, track expiry dates in Pakistan time (`Asia/Karachi`), browse ranked recipe ideas, plan a weekly menu on a kitchen corkboard, manage a shopping list, and review real waste trends.

- **Author:** Safa Shafique (SAP ID: 70177808, Section: BSRAI(A), University of Lahore)
- **Repository:** https://github.com/Safa1010480/foodwise
- **Live App (Vercel):** https://foodwise-eosin.vercel.app
- **Demo Video (Google Drive):** https://drive.google.com/drive/folders/1SS99HmVspOzI7qceMjh77UhT8TSUXcOP?usp=drive_link

### Evaluator Demo Account
A pre-populated test account is ready on the live Vercel link with sample kitchen items, alerts, meal plans, scan history, and waste logs:
- **Email:** `oreo@gmail.com`
- **Password:** `oreo1010`

---

## Features

1. **Interactive Vintage Kitchen (`/` & `/kitchen`):**
   - Illustrated kitchen wall landing page with sage-green arched wooden doors, subtle tiles, window with herb pot, jar shelf, swaying pans/utensils, steaming kettle, a skippable `< 1s` door-opening transition (disabled for `prefers-reduced-motion`), 3 "How it works" recipe cards, and a photo privacy note.
   - Inside `/kitchen`: three opening storage cabinets (**Refrigerator**, **Pantry Cupboard**, and **Spice Cabinet**) showing real items as hand-drawn bottles, boxes, and jars with expiry colours/labels and tap actions (**Used**, **Wasted**, **Edit**), plus **Today's Menu Corkboard**.
   - Responsive **collapsible desktop sidebar** (persisted in `localStorage`, icons + alert badge with hover/focus tooltips when collapsed) and a 5-button mobile bottom bar with a **More** drawer.
2. **Private Accounts & Food Preferences (`/login`, `/register`, `/profile`):**
   - `bcryptjs` password hashing, HTTP-only JWT cookies (`jose`), MongoDB-backed login rate limiting (5 failed attempts lockout), Next.js 16 `src/proxy.js` route protection, and per-route `getCurrentUser()` + `userId` isolation on every private API.
   - Profile preferences for **diet** (`none`, `halal`, `vegetarian`, `vegan`), spice level, allergies, disliked ingredients, and cooking equipment.
3. **All Items & Smart Storage (`/inventory`):**
   - Add, edit, search, filter by storage (`Fridge`, `Pantry`, `Spices`) and category, paginate, view Pakistan-time expiry badges, and mark items **Used**, **Wasted** (with reason), or **Delete**.
   - Automatic product placement (`src/lib/storage.js`): analyzes product names (e.g., Milk → `Dairy` / `Fridge`, Salt → `Spices` / `Spices`, Basmati rice → `Grains` / `Pantry`) while always allowing manual edits and handling legacy items without a saved `storage` field.
4. **Expiry Alerts (`/alerts`):**
   - Groups items past their date (advising users to inspect smell, appearance, and texture rather than assuming food is automatically unsafe) and items expiring within 3 days, with a live navbar alert badge.
5. **Grocery Photo Scanner (`/scan` & `/scan/history`):**
   - Browser-side image compression, Vercel Blob upload, Gemini Vision extraction, strict Zod validation, AI-guessed expiry dates labeled as **estimates** requiring user confirmation before saving, and paginated scan history with **"Was this correct?"** feedback.
6. **Recipe Suggestions & Strict Halal Filtering (`/recipes`):**
   - Seeded live from **Wikibooks Cookbook (CC BY-SA 4.0)** with `sourceName`, `sourceUrl`, `license`, and adaptation credit on every recipe.
   - Classifies ingredients into `required`, `optional`, and `pantry_staple` (`salt`, `pepper`, `water`), splits compound `"A, B and C"` combos, and treats `"or"` choices (`Milk or cream`) as one ingredient with a user choice picker when adding to shopping or moving to the kitchen.
   - Ranks by required ingredient match % + expiry urgency and filters by diet, allergies, and dislikes. When **Halal** is selected, non-halal ingredients (`bacon`, `ham`, `pork`, `pancetta`, `alcohol`, etc.) are never shown, suggested, or added across recipes, AI explanations, meal plan, and shopping — optional non-halal items are hidden with a short note while preserving recipe source credits.
   - Includes an AI **"Explain & Substitute"** assistant and saved favourite recipes.
7. **Weekly Meal Plan Corkboard (`/meal-plan`):**
   - 7-day (`Mon–Sun`) framed corkboard menu with Breakfast, Lunch, and Dinner slots in Pakistan time (`Asia/Karachi`).
   - Supports picking ranked recipes, **Skip this meal**, **Repeat Lunch**, and **Leftovers** from earlier in the week (skipped meals and leftovers never add unnecessary groceries).
   - One-click **"Add Missing to Shopping List"** (with `"or"` choice picking and Halal enforcement).
8. **Shopping List (`/shopping`):**
   - Add, edit, delete, mark as bought, auto-group by category, and double-click-safe **"Move bought items to kitchen"** (atomic server-side claim before inventory insert, asking quantity, storage, and expiry date per item, and updating the live alert badge).
9. **Waste Dashboard (`/waste`):**
   - Real `WasteLog` Used vs. Wasted totals, 7-day weekly and 6-month monthly charts (`Asia/Karachi`), most-wasted items, and recent activity — no invented numbers or money estimates.

---

## Tech Stack & Architecture

- **Framework:** Next.js 16 (App Router, plain JavaScript) + React 19
- **Styling:** Tailwind CSS v4 (Warm Cream `#FAF6EE`, Ink Black `#1C1A17`, Rusted Burnt Orange `#B8532A`, Muted Sage Green `#6F876D`, Very Light Beige `#F4EFE4`)
- **Database:** MongoDB Atlas + Mongoose 9 (`^9.13.4`, cached serverless connection in `src/lib/db.js`)
- **Validation:** Zod 4 (`^4.6.7`, `src/lib/validators.js`) on all API payloads and AI JSON responses
- **AI & Storage:** Google Gemini (`@google/genai`) + Vercel Blob (`@vercel/blob`)
- **Hosting:** Vercel (auto-deploy on push)

```text
src/
├── proxy.js                 # Next.js 16+ route boundary guard
├── app/
│   ├── page.jsx             # Illustrated Kitchen Entrance (/)
│   ├── (auth)/              # /login, /register
│   ├── (dashboard)/         # /kitchen, /inventory, /alerts, /scan, /scan/history, /recipes, /meal-plan, /shopping, /waste, /profile
│   └── api/                 # Auth-checked, userId-scoped Route Handlers
├── components/              # Vintage UI components, DashboardShell & SVG doodles
├── lib/                     # db, auth, dates (Asia/Karachi), storage, validators, rateLimit, aiScanner, aiRecipeHelper, recipeRanker, ingredientParser, imageCompress
└── models/                  # User, LoginAttempt, InventoryItem, WasteLog, Scan, AiUsage, Recipe, FavoriteRecipe, MealPlan, ShoppingItem
scripts/
├── seedRecipes.js           # Live Wikibooks Cookbook seeder (CC BY-SA 4.0, rate-limited with 429 retries)
└── testScanAccuracy.js      # 20-photo Gemini Vision accuracy evaluator
tests/
├── authAndIsolation.test.js # bcrypt, JWT, 401 checks, userId scoping & proxy.js checks
├── frenchToast.test.js      # Ingredient classification, ranking, halal filtering & compound splitting
├── mealPlan.test.js         # Week dates (PKT), skip/leftovers schemas & meal plan auth checks
├── rateLimit.test.js        # Pakistan expiry dates, 20/day AI quota & login lockout checks
├── storage.test.js          # Auto category & fridge/pantry/spices storage placement
└── validators.test.js       # Zod schema validation tests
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
| `GEMINI_MODEL` | Gemini model ID (defaults to `gemini-3.8-flash` in `src/lib/aiScanner.js`) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob storage token for uploaded grocery scan photos |

---

## AI Pipeline & Safety Controls

- **Model Selection:** Configured via `GEMINI_MODEL` (defaults to `gemini-3.8-flash` in `src/lib/aiScanner.js`; supports switching models via environment variable without code changes).
- **Prompts Location:** All server-side prompts live in dedicated modules: `src/lib/aiScanner.js` (grocery photo extraction) and `src/lib/aiRecipeHelper.js` (inventory-aware recipe explanations and substitutions).
- **Client Compression (`src/lib/imageCompress.js`):** Resizes photos to max 1280px JPEG before upload.
- **Structured Validation:** Every Gemini response (photo scan and recipe explanations) is parsed and validated with strict **Zod** schemas; invalid responses are rejected cleanly.
- **Timeouts & Latency:** Calls use `dns.setDefaultResultOrder("ipv4first")`, `thinkingConfig: { thinkingLevel: "minimal" }` (with `"low"` fallback), a **45-second timeout**, and `maxDuration = 60` on Vercel.
- **Shared Daily Quota:** Each user is limited to **20 AI requests per day** (resets midnight `Asia/Karachi`) stored in `AiUsage`. Failed calls automatically refund the quota slot.
- **Human-in-the-Loop Confirmation:** AI-guessed expiry dates are explicitly labeled as **estimates** and must be confirmed or edited before saving to inventory.

---

## Testing & AI Evaluation Results

Run the automated test suite and build checks locally:

```powershell
npm.cmd test
npm.cmd run build
npm.cmd audit
```

### Verified Test Summary (15 December 2026)
- **Automated Tests (`npm.cmd test`):** **26/26 passed**, 0 failed, 0 skipped across 6 test files (`authAndIsolation`, `frenchToast`, `mealPlan`, `rateLimit`, `storage`, `validators`) in 1.05s.
- **Production Build (`npm.cmd run build`):** **PASS** — Next.js 16.5.1 (Turbopack), 33/33 routes generated with 0 errors.
- **Live End-to-End Checks:** Verified Halal profile persistence, strict Halal recipe filtering (0 non-halal items shown, French Toast hidden-optional notice + Wikibooks credit preserved), Meal Plan Halal picker filtering, Shopping Halal `HTTP 400` guard on Bacon, and Today's Menu Corkboard rendering on `/kitchen`.
- **AI Grocery Photo Evaluation (`scripts/testScanAccuracy.js`, 9-photo sample):** 6 photos processed successfully, 3 failed with external Gemini `HTTP 503` (Service Unavailable). On the 6 successfully processed photos: **6/6 correct (100% Precision, 100% Recall, 100% F1)**, **66.7% overall valid JSON rate** (due to the 3 `503` API-availability errors), **4.48s** average successful response time.

**Re-running the Photo Accuracy Script:**
1. Copy `scripts/accuracy-expected.example.json` to `scripts/accuracy-expected.json`.
2. Put your grocery photos in `scripts/test-photos/` and fill in `expectedItems` for each file.
3. Run:
   ```powershell
   npm.cmd run test:accuracy
   ```

---

## Licences & Attribution

- **Recipes:** Seeded directly from live [Wikibooks Cookbook](https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents) pages under the **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** licence. Every recipe stores its exact `sourceName`, `sourceUrl`, `license`, and displays *"Adapted from Wikibooks Cookbook (CC BY-SA 4.0)."* with a clickable link to the original page.
- **App Code:** Built as a student project for educational use.
