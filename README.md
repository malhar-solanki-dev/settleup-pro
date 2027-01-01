# SettleUp Pro

**All-in-One Personal Finance Companion, Multi-Wallet Net Worth Tracker & Group Bill Splitter**

- **Package ID:** `com.malhar.settleuppro`
- **Current Android Release:** `2 (1.0.1.0)` — Google Play Closed Testing (`Alpha`)
- **Live Web / TWA Host:** `https://kaleidoscopic-brioche-f1ffc4.netlify.app/`
- **Copyright:** © 2026–2027 Malhar Solanki. All Rights Reserved. See [COPYRIGHT.md](COPYRIGHT.md).

---

## Overview

**SettleUp Pro** combines two traditionally separate app categories—a **multi-wallet personal finance ledger** and a **Splitwise-grade group bill splitter**—inside a single lightweight (`~1.16 MB` Android TWA), zero-ad dark glass application.

### Core Capabilities

1. **My Wallets & Net Worth Dashboard**
   - Live **Total Net Worth**, **Liquid Assets**, and **Card Dues / Debt** tracking across Cash, Bank Accounts, and Credit Cards.
   - Internal **Wallet-to-Wallet Transfers**, **Opening Balance**, and **1-Tap Balance Reconciliation**.
   - Safety-net alerts and **Master Financial Dossier PDF** export.

2. **Cashflow, 50/30/20 Budgets & Recurring EMIs**
   - Monthly period switcher + **All Time** toggle, interactive **Category Donut Chart**, and **Safe Daily Spend Pace** indicator.
   - **50/30/20 Spend Caps** (Needs 50%, Wants 30%, Savings 20%) with cloud-synced category targets.
   - **1-Tap Quick Spends** presets (`Chai`, `Lunch`, `Fuel`, `Grocery`) and **Recurring Bills & EMIs** commitments tracker.

3. **SettleUp Ledger (1-on-1 & Groups/Trips)**
   - **1-on-1 Friends:** Track money given/received with real-time net balances, **1-Tap WhatsApp Reminders**, **UPI Deep-Links** (GPay/PhonePe/Paytm), and quick **Mark Settled** actions.
   - **Groups & Trips:** Dedicated trip/flatmate groups with **Multiple Payers**, **Auto Debt Simplification** (`simplifyGroupDebts`), and **4 Split Modes** (`= Equal`, `₹ Exact`, `% Pct`, `× Shares`).
   - **Magic Guest Links:** Friends view their shared 1-on-1 ledger via a 1-tap auto-login URL (`?w=...&n=...&p=...`) showing the workspace owner's name, accurate friend-POV balances, and private bank account masking.

4. **Privacy, Workspaces & Exports**
   - **1-Tap Privacy Eye Blur** masks sensitive financial numbers in public spaces.
   - **Multi-Workspace Isolation** with per-workspace 4-digit PINs and a **Main Admin Workspaces Monitor** displaying real-time workspace counts and usage activity.
   - **PDF Reports** (Master, Cashflow, Ledger) + **Full JSON Data Backup**.

---

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| [COPYRIGHT.md](COPYRIGHT.md) | Proprietary Copyright, Brand & Third-Party Open-Source Attributions |
| [TERMS.md](TERMS.md) | Digital Product Terms of Use & Financial Disclaimer |
| [privacy.html](privacy.html) | Published Privacy Policy for Google Play Store & Web |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System Architecture, Firestore Schema, TWA Asset Links & Release Runbook |
| [docs/PLAYSTORE_LISTING.md](docs/PLAYSTORE_LISTING.md) | Play Store Copy, Graphics Specs & Closed Testing Checklist |

---

## Technology Stack

- **Frontend:** Responsive Mobile-First SPA (`index.html`), Dark/Light Adaptive CSS Variables, Edge-to-Edge Safe-Area Layout
- **Cloud Database & Sync:** Firebase Firestore v10.4.0 with IndexedDB Offline Persistence
- **Charts & Reports:** Chart.js + jsPDF + jsPDF-AutoTable
- **PWA / Offline Layer:** Web App Manifest (`manifest.json`) & Network-First Service Worker (`sw.js`, currently `settleup-v17`)
- **Android Packaging:** PWABuilder Trusted Web Activity (TWA) signed with Google Play App Signing (`APK Signature Scheme v3.1`)
- **Hosting:** Netlify Static Hosting with custom Digital Asset Links rewrite (`well_known/assetlinks.json`)
