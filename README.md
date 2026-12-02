# Casava Construction Hub

One place for Casava Construction's projects, schedules, budgets, extra costs (variations), profit & loss and trades.

The staff guide for day-to-day use is **[HOW-TO-USE.md](HOW-TO-USE.md)**. This page is for whoever sets the app up and looks after it.

---

## 1. What you need (one time)

- A computer (Mac, Windows or Linux) that stays on while people use the app. For office use, the office PC is fine.
- **Node.js**, the "LTS" version, from <https://nodejs.org>. Install it like any other program.
- **Git**, from <https://git-scm.com>. Only needed to download the app and its updates.

## 2. Install it (one time)

Open **Terminal** (Mac) or **Command Prompt** (Windows) and run these one at a time.

Download the app:
```bash
git clone -b casava-construction-hub https://github.com/richard16072005-code/https-github.com-obra-superpowers casava-construction-hub
```

Go into its folder:
```bash
cd casava-construction-hub
```

Install what it needs (takes a minute or two):
```bash
npm install
```

Create the database with the sample projects:
```bash
npm run setup
```

`npm run setup` creates a `.env` file holding a random secret that keeps logins safe, creates the database, and loads the sample data. It's safe to run again: it never wipes a database that already has projects in it.

## 3. Start it

**For trying it out:**
```bash
npm run dev
```
Then open <http://localhost:3000>.

**For everyday use** (faster), build it once, then start it:
```bash
npm run build
```
```bash
npm start
```

Keep the Terminal window open while people use the app. Closing it stops the app.

**Using it from tablets on site:** the app must be reachable from the tablet. On the office Wi-Fi, use the address the Terminal prints as "Network" (e.g. `http://192.168.1.20:3000`). From outside the office it needs proper hosting with HTTPS. Ask whoever looks after your IT, or see section 8.

## 4. Sign in

The sample accounts all use the password **`Casava2026!`**:

| Who | Email |
|---|---|
| Owner | owner@casava.com.au |
| Project Manager | pm@casava.com.au |
| Admin / Bookkeeper | admin@casava.com.au |

**Before real use:** in **Settings**, replace the sample company ABN and bank details (they're printed on client invoices). Then go to **Settings → Who can sign in**. Change these to your real people and emails, and give everyone their own password. Each person can then change their own password under **Settings → Your password**.

Roles: the **Owner** can do everything, including managing who can sign in. **Project Managers** and **Admins** can do everything else.

## 5. Start fresh with your own data

To clear out the sample projects, trades and money records, delete each sample project, then each sample trade (Delete is on their Edit page). Or start with an empty database:

1. Stop the app.
2. Delete the file `prisma/casava.db`.
3. Run these two commands:
   ```bash
   npx prisma migrate deploy
   ```
   ```bash
   npx tsx scripts/create-owner.ts "Your Name" you@example.com "a-strong-password"
   ```
4. Start the app and sign in with that email and password.

## 6. Backing up (please do this weekly)

Everything lives in two places inside the app folder:

| What | Where |
|---|---|
| The database (projects, budgets, money, invoices, bills, extra costs, trades, users) | `prisma/casava.db` |
| Photos, project files, bill attachments and an uploaded logo | the `uploads` folder |

**The easy way:** in the app, go to **Settings → Download Backup**. You get one `.zip` file with both. Save it somewhere safe that isn't the app's computer, such as Google Drive, OneDrive or a USB stick. Keep a few weeks of backups.

**To restore a backup:**
1. Stop the app (close the Terminal window, or press Ctrl+C in it).
2. Unzip the backup.
3. Copy `casava.db` into the app's `prisma` folder, replacing the one there.
4. Copy the `uploads` folder into the app folder, replacing the one there.
5. Start the app again.

## 7. Getting updates

In the app folder, run these one at a time:

Download the latest version:
```bash
git pull
```

Install anything new:
```bash
npm install
```

Update the database structure (your data is kept):
```bash
npx prisma migrate deploy
```

Rebuild the app:
```bash
npm run build
```

Then start it again with `npm start`. Download a backup before updating, just in case.

## 8. Technical notes

- **Stack:** Next.js 15 (App Router) + TypeScript, Tailwind CSS with shadcn/ui-style components (Radix), Prisma + SQLite, Recharts, FullCalendar, @react-pdf/renderer, ExcelJS.
- **Money:** all amounts are stored as whole cents **excluding GST**. All money maths is in `src/lib/money.ts` (integer cents, never floating point). Percentages are stored as basis points (10% = 1000). Project calculations (budget lines, forecast profit) are in `src/lib/finance.ts`.
- **How forecast profit works:** contract value plus approved client-paid extra costs, minus for each budget line (except Profit Margin) whichever is bigger, its budget or what's spent plus committed. Completed jobs use actual costs only. Full details are at the top of `src/lib/finance.ts`.
- **Tests:** `npm test` runs the unit tests (GST, markup, margin, forecast profit, budget rules, extra-cost steps, invoices and bills, P&L periods, alerts, dates, ABN).
- **Invoices:** a sent or paid invoice keeps one Money In entry in step with it, and moves any extra costs on it to Invoiced or Paid (`src/lib/invoice-sync.ts`). Drafts don't count anywhere.
- **Dates:** stored as the calendar day (midnight UTC). "Today" uses Sydney time by default. Set `BUSINESS_TIMEZONE` in `.env` (e.g. `Australia/Perth`) to change it.
- **Financial year:** runs July–June.
- **Switching to Postgres later:** change `provider` in `prisma/schema.prisma` to `postgresql`, set `DATABASE_URL` to the Postgres address, then create fresh migrations. Note that the "Download Backup" button uses SQLite's `VACUUM INTO` and would need changing.
- **Hosting:** use HTTPS. Sign-in cookies are only sent over HTTPS when running `npm start`. For a local network without HTTPS, set `INSECURE_COOKIES=true` in `.env`.
- **Useful commands:**

| Command | What it does |
|---|---|
| `npm run db:studio` | Opens a spreadsheet-like view of the database (careful: changes are live) |
| `npm run db:seed -- --force` | **Wipes** all projects, trades and money records and reloads the samples |
