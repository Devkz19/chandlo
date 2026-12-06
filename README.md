# Chandlo Chopdo (ચાંદલો ચોપડો)

A mobile-first, offline-resilient digital Chandlo (Shagun) ledger for Gujarati weddings—built to replace pen-and-paper notebooks at the wedding counter.

## Features
- **Fast Counter Entry:** Guest Name (with autocomplete), Gaam/City (with quick chips), Amount (with `₹101`, `₹201`, `₹251`, `₹501`, `₹1,001` quick-tap buttons), Payment Mode (`Cash`, `UPI`, `Envelope`), and optional Side/Phone/Note.
- **Bilingual Toggle (`EN | ગુજ`):** Full English and Gujarati (`ગુજરાતી`) UI.
- **Offline-First Sync:** Uses IndexedDB on the phone so entries save locally even if venue Wi-Fi/mobile data drops, and auto-sync when reconnected.
- **Digital Book & Exports:** Search/filter entries, edit/delete with 5-second undo, 1-tap WhatsApp thank-you message, **Excel (`.xlsx`)** download, and **Print / Save PDF**.
- **Local Testing & Demo Mode:** Works locally out-of-the-box using `.local-data/chandlo.json` (no database setup required) or offline Demo Mode.

---

## Step-by-Step Setup & Vercel Deployment Guide

### Step 1: Get a Free PostgreSQL `DATABASE_URL` (using Neon)
1. Go to **[neon.tech](https://neon.tech)** and sign in with GitHub or Google.
2. Click **Create a project** (name it `chandlo`, choose the closest region like Mumbai/Singapore).
3. On the project dashboard, click **Connect** and copy the **Connection string** — it looks like:
   ```text
   postgresql://neondb_owner:npg_xxxxxx@ep-xxxxxx.ap-south-1.aws.neon.tech/neondb?sslmode=require
   ```

### Step 2: Set `DATABASE_URL` Locally & Create Tables
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and replace the placeholder with your Neon connection string:
   ```env
   DATABASE_URL="postgresql://neondb_owner:npg_xxxxxx@ep-xxxxxx.ap-south-1.aws.neon.tech/neondb?sslmode=require"
   ```
3. Push the database tables (`events`, `chandlo_entries`, `entry_audit_logs`) to Neon:
   ```bash
   npm run db:push
   ```

### Step 3: Run Locally (Optional)
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### Step 4: Deploy to Vercel
1. Push this repository to **GitHub**.
2. Go to **[vercel.com](https://vercel.com)** → **Add New → Project** → import your GitHub repo.
3. Under **Environment Variables**, add:
   - **Name:** `DATABASE_URL`
   - **Value:** *(paste your Neon connection string)*
4. Click **Deploy**. Your app will be live on a `https://your-app.vercel.app` link!
