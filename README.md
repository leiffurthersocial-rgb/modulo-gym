# Modulo Gym

An offline-first workout logger for iPad and iPhone in the style of Strong, Hevy and Lyfta. It installs to the home screen as a PWA, and **all data lives on the device**: no account, no backend.

- **Routines** with target sets, rep ranges, RIR and per-exercise rest. "Start next" picks the routine you did least recently (Session A / B rotation).
- **Live workout**: last time's numbers pre-filled, tap "previous" to copy, a ± keypad bar above the keyboard, swipe to delete, set types (warm-up/working/failure), live Epley e1RM and PR badges, progression hints, and autosave on every keystroke.
- **Rest timer**: timestamp-based, so it stays correct when the screen locks. Big panel plus a slim bar, ±15 s, skip, beep. Precedence: routine → exercise → global (or compound/isolation) default.
- **iPad landscape**: two panes, with the exercise list on the left and the active exercise's sets on the right.
- **History**: calendar plus list, workout detail, edit and delete.
- **Stats**: e1RM, best set and volume per exercise, PRs, workouts per week, and weekly **fractional** hard sets per muscle (1 for the primary muscle, ½ for each secondary).
- **Settings**: units, rest defaults, increments, bar weight and plate calculator, theme, keep screen awake, first day of week, backup export/import, persistent-storage status, delete all data.
- **Bodyweight log** with trend chart, and a **rep-max table** (1–12RM, actual and estimated) on every exercise.
- **Optional cloud sync** with Supabase: email-code sign-in, local-first, last-write-wins per record.

## Develop

Requires Node 20+.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest unit tests
npm run typecheck    # tsc, strict
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build (service worker enabled)
npm run icons        # regenerate PNG icons + iOS splash screens from public/icon.svg
```

To try it on your iPad over the LAN: `npm run build && npx vite preview --host`, then open `http://<your-computer-ip>:4173` in Safari. Note that service workers need HTTPS except on localhost, so test install and offline behaviour on the Vercel URL.

## Deploy (GitHub → Vercel)

1. Push this repository to GitHub.
2. In Vercel: **Add New… → Project → Import** the repository.
3. Vercel detects Vite. Leave the defaults (build command `npm run build`, output `dist`). `vercel.json` already contains the SPA rewrite and the cache headers (immutable `/assets/*`, no-cache `sw.js` and manifest).
4. Deploy. Every push to `main` updates production, and every other branch gets a preview URL.

When a new version is deployed, the installed app shows **"A new version of Modulo is ready. Update"**. Tapping it reloads into the new version. Your data is untouched by updates.

## Install on iPad / iPhone

1. Open the Vercel URL in **Safari**.
2. Tap **Share → Add to Home Screen**.
3. Open Modulo from the home screen and complete onboarding there.

> Safari and the installed app keep **separate storage** on iOS. Set up and log in the installed app, not in a Safari tab.
> Deleting the home-screen icon deletes the app's data. Keep backups.

## Back up your data

Settings → Data:

- **Export backup** writes one JSON file with every workout, routine, custom exercise and setting. On iOS the share sheet opens, so choose **Save to Files** (iCloud Drive is ideal) or AirDrop it to your Mac.
- **Import backup** shows a preview (workout count, date range, routines) and asks for confirmation before replacing the data on this device. Backups from older app versions are migrated automatically.
- The Workout tab shows a gentle reminder when you haven't backed up in 30 days.
- **Delete all data** needs two confirmations, including typing `DELETE`.

The backup is plain JSON (`app`, `schemaVersion`, `exportedAt`, `data`), so it stays readable and portable.

## Cloud sync (Supabase), optional

Without configuration the app is 100% local, as before. With Supabase, you sign in with an emailed code and your data syncs between devices and is backed up in the cloud. The app stays local-first: it works offline and syncs when it can. Conflicts keep the most recent edit, per record.

### 1. Create the project
1. Go to [supabase.com](https://supabase.com) → **New project**. Pick a region near you, set a database password (you won't need it in the app) and wait for it to finish.

### 2. Create the table
1. In the project: **SQL Editor → New query**.
2. Paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. It creates the `records` table, row-level security (each user only sees their own rows) and the `push_records` function. Running it again is safe.

### 3. Turn on email codes
iOS opens magic links in Safari, which has separate storage from the installed app, so Modulo signs in with a **6-digit code** instead.
1. **Authentication → Sign In / Providers → Email**: make sure Email is enabled.
2. **Authentication → Emails → Templates → Magic Link**: replace the body so it shows the code, for example:
   ```html
   <h2>Your Modulo Gym sign-in code</h2>
   <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
   <p>Enter this code in the app. It expires in 1 hour.</p>
   ```
   Do the same in the **Confirm signup** template, which is used the first time an address signs in.
3. Optional but recommended: Supabase's built-in email sender is rate-limited (a few emails per hour). For regular use, add your own SMTP under **Authentication → Emails → SMTP Settings** (Resend, Postmark, etc.).

### 4. Add the keys
1. **Project Settings → API Keys**: copy the **Project URL** and the **publishable key** (`sb_publishable_…`; on older projects, the `anon` `public` key). **Never** use the `service_role`/secret key in the app.
2. **Vercel → your project → Settings → Environment Variables**: add these for Production and Preview:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your publishable key
3. **Deployments → ⋯ → Redeploy**. Vite bakes the values in at build time, so a redeploy is required.
4. For local development, copy `.env.example` to `.env.local` and fill in the same values.

### 5. Use it
1. On the device that has your data (e.g. the iPad): **Settings → Cloud sync**, enter your email, then type the code. Everything on the device uploads.
2. On the second device: during onboarding tap **"Already use Modulo? Sign in to sync"** (or Settings → Cloud sync later). Your data downloads.
3. From then on, it syncs automatically a few seconds after each change, when the app opens or comes back to the foreground, when you come back online, and every 5 minutes. The status row shows "Synced just now", pending changes, or an error.

What syncs: workouts, routines, custom and edited exercises, the bodyweight log and settings. What stays on the device: the in-progress workout and the rest timer.

Notes:
- **Sign out** keeps your data on the device. **Delete cloud copy…** erases your rows in Supabase and signs you out. **Settings → Data → Delete all data** wipes only this device; sign in again to restore it from the cloud.
- Importing a JSON backup while signed in uploads the imported data too.
- Keep exporting the occasional JSON backup as well. Sync is not a substitute for a backup you control.
- To check your data: Supabase **Table Editor → records**.

## Architecture

```
src/
  app/        shell, router, tab bar, onboarding, update prompt, bootstrap
  data/       Repository interface, localStorage backend, migrations, seed exercises, backup format
  domain/     pure logic with no React: types, e1RM, PRs, rest precedence, progression,
              stats (fractional sets), plates, units, formatting
  stores/     Zustand stores plus the write-through sync layer
  features/   workout (live session, rest timer), routines, exercises, history, stats, settings
  ui/         iOS-style primitives: Page, Sheet, List rows, Switch, Segmented, SwipeRow, toasts
  lib/        audio, wake lock, haptics, persistence, theme, dates
```

### Storage, migrations and swapping the backend

- Data lives in `localStorage` under versioned keys: `modulo.v1.meta`, `.settings`, `.exercises`, `.routines`, `.workouts`, `.activeWorkout`, `.restTimer`.
- `meta.schemaVersion` records the data format. At startup, `runStorageMigrations()` copies the raw data to `modulo.backup.pre-vN` and then applies each pending migration in order. Corrupt JSON is quarantined under `modulo.corrupt.*`, never deleted. Imported backups pass through the same migration chain.
- **To change the data format:** bump `CURRENT_SCHEMA_VERSION` in `src/data/migrations/index.ts`, add `{ to: N, description, up }` to `MIGRATIONS`, and add a test with a realistic old snapshot. New *optional* fields and new settings don't need a migration, because the tolerant normalizers in `src/data/normalize.ts` fill in defaults.
- The UI never touches storage. Zustand stores hold state in memory, and `src/stores/sync.ts` diffs every change and forwards it to the `Repository` interface (`src/data/repository.ts`). To move to Supabase or IndexedDB, implement that interface and change one line in `src/data/index.ts`.
- The in-progress workout is written synchronously on every change, so force-quitting or a crash resumes exactly where you left off.
- Sync (`src/sync/`) tracks every local change in an outbox, pulls changed rows by server timestamp, merges them per record by `updatedAt` and pushes through `push_records`, which never lets an older write win. Rows carry their `schema_version`, so records from older app versions are migrated on pull and rows from newer versions are skipped, not mangled.
- Weights are always stored in **kg**, as unrounded floats, and converted for display, so switching kg/lb is lossless.
- Built-in exercises have stable IDs. Later app versions can add exercises through `SEED_VERSION` without overwriting your edits.

### Tests

`npm test` covers storage migrations (including the pre-migration copy, newer-schema refusal and corrupt-data quarantine), repository persistence and backup round-trips, the Epley e1RM, PR detection (e1RM, rep-max weight, set volume, reps, time), rest-timer precedence, fractional muscle-set counting, progression hints, the A/B rotation, the plate calculator, the rep-max table, the v1→v2 migration and two-device sync (last write wins, tombstones, no echo, newer-schema rows skipped, retry after a failed push).

## iOS notes and limitations

- **Rest timer sound** uses Web Audio and plays only while the app is in the foreground, because iOS suspends web apps in the background and on the lock screen. The timer itself is timestamp-based and is always correct when you come back.
- **Vibration**: iOS Safari has no Vibration API, so it works only on browsers that support it.
- **Keep screen awake** uses the Screen Wake Lock API (installed PWAs on iOS 18.4+), with a silent looping video as a fallback on older versions.
- **Persistent storage**: the app calls `navigator.storage.persist()` on launch and shows the result in Settings. Home-screen apps on iOS are generally exempt from Safari's 7-day storage eviction, but backups are still your safety net.

## Lighthouse

Production build, mobile emulation: Performance 98 · Accessibility 100 · Best Practices 100. The PWA is installable (web manifest, service worker, offline support). Recharts is code-split into the Stats screen, and drag-and-drop loads only when it's needed.
