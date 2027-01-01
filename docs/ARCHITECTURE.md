# SettleUp Pro — Technical Architecture & Release Runbook

---

## 1. System Overview

SettleUp Pro is a client-side Progressive Web App (PWA) wrapped into an Android **Trusted Web Activity (TWA)** using PWABuilder:

```text
Android Play Store App (com.malhar.settleuppro, TWA)
   └── Verifies Digital Asset Links (SHA-256)
         └── Launches full-screen Chrome Custom Tab (no URL bar)
               └── https://kaleidoscopic-brioche-f1ffc4.netlify.app/index.html
                     ├── sw.js (settleup-v17 Network-First + offline cache)
                     └── Firebase Firestore v10.4.0 (real-time listeners + IndexedDB cache)
```

---

## 2. Multi-Workspace Firestore Data Model

Every workspace isolates its data dynamically via `getCol(name)`:
- Default main workspace (`malhar` or `admin`) uses unprefixed collection names (e.g., `accounts`, `expenses`).
- Any custom workspace `<w>` (e.g., `rocky`, `rahul`) prefixes collections as `<w>_<collection>`.

| Collection Suffix | Purpose |
| :--- | :--- |
| `accounts` | Multi-wallet accounts (`bank`, `cash`, `credit_card`), `openingBalance`, `safetyNet` |
| `expenses` | Categorized expense entries (`Food & Dining`, `Transport`, `Shopping`, `Bills & Utilities`, `Entertainment`, `Other`) |
| `incomes` | Income entries tied to target wallet accounts |
| `transfers` | Internal wallet-to-wallet balance transfers |
| `recurring` | Fixed monthly bills, rent, subscriptions, and EMIs |
| `users` | Friends list per workspace (`{ name, pin }`) |
| `transactions` | 1-on-1 SettleUp debt entries (`given` / `received`, linked account, notes, date) |
| `groups` | Multi-member trip / household / event groups |
| `group_expenses` | Group bills supporting multi-payer & 4 split modes (`equal`, `exact`, `percent`, `shares`) |
| `settings` | Doc `config` storing cloud-synced `budgetCaps` and `upiMap` |
| `global_admins` | Root registry mapping custom workspace `{ id, pin, timestamp }` |

### Firestore Query Design Note
All authentication queries (`global_admins` and `users`) intentionally use **single-field `where()` filters** (`where("id", "==", w)` / `where("name", "==", cleanName)`) via `fetchQueryWithFallback()` (`getDocsFromServer` with `getDocs` fallback), preventing Firestore composite-index failures across page reloads and offline sessions.

---

## 3. Authentication & Role Architecture

1. **Main Super Admin (`malhar`):** Unlocks all tabs (`Wallets`, `Cashflow`, `SettleUp`) plus the Top-Bar **Workspaces Monitor** (`#btn-super-workspaces`), which aggregates document counts across all registered `global_admins` workspaces (`Total`, `Active`, `Unused`).
2. **Custom Workspace Admin:** Created via `+ Create New Workspace`. Can unlock via either the **Admin Access Lock Modal** OR the **Main Login Screen** (using Workspace ID + Master PIN with any entered name).
3. **Friend / Guest (`role === 'guest'`):** Authenticated via Workspace ID + Friend Name + 4-digit PIN, or 1-tap Magic Link (`?w=<workspace>&n=<name>&p=<pin>`).
   - Displays shared ledger from the **friend's perspective** (`You Owe <Owner>` / `<Owner> Owes You`, `Settle via UPI`, `I Paid <Owner>`).
   - Masks Admin wallets, cashflow, budgets, groups, and bank account names.

---

## 4. Digital Asset Links & Netlify Hosting Rules

Netlify Drop ignores dot-prefixed folders (`.well-known`). To ensure `/.well-known/assetlinks.json` is always served reliably to Android & Chrome:

1. Store payload in **both** `.well-known/assetlinks.json` and non-dot `well_known/assetlinks.json`.
2. `_redirects` rewrites `/.well-known/assetlinks.json` → `/well_known/assetlinks.json` with HTTP **`200!`** (force rewrite, no redirect).
3. `_headers` & `netlify.toml` enforce:
   - `Content-Type: application/json; charset=utf-8`
   - `Access-Control-Allow-Origin: *`
   - `Cache-Control: public, max-age=3600` (fast cold-launch verification caching)
4. `sw.js` explicitly bypasses `.well-known/` URLs so Service Worker never intercepts Asset Links checks.
5. `assetlinks.json` includes **all 4 SHA-256 signing fingerprints**:
   - Play Store `v3.1` rotated leaf key (Android 13–16 devices)
   - Play Store `v2/v3` key (Android <= 12 devices)
   - Play Console Classical App Signing key
   - Local / PWABuilder Upload key (`my-key-alias`)

---

## 5. Build, Verification & Deployment Workflow

1. **Edit web code** in `index.html`, `manifest.json`, or `sw.js` (always bump `CACHE_NAME` in `sw.js` on code changes!).
2. **Verify locally** with `verify_ui.mjs`: checks syntax, UI element IDs, zero native `alert/confirm/prompt` dialogs, and `simplifyGroupDebts` math.
3. **Package Netlify zip (`settleup-netlify-deploy.zip`):** Include only production web assets (`index.html`, `manifest.json`, `sw.js`, `privacy.html`, `icon-192.png`, `icon-512.png`, `feature_graphic.png`, `_redirects`, `_headers`, `netlify.toml`, `well_known/`, `.well-known/`).
4. **Deploy to Netlify:** Drag-and-drop `settleup-netlify-deploy.zip` onto Netlify Drop (unless linked to GitHub CI).
5. **Android `.aab` Rebuild (Only needed for launcher icon, app name, or manifest changes):**
   - Use PWABuilder with `Package ID: com.malhar.settleuppro`, incremented `versionCode`, `#090D16` theme/nav/background colors, and **Signing Key: `Use Mine`** (original upload `.keystore` + `my-key-alias`).
