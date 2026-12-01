# Modulo Gym

An offline-first workout logger for iPad and iPhone in the style of Strong, Hevy and Lyfta. It installs to the home screen as a PWA, and **all data lives on the device**: no account, no backend.

- **Programs and sessions**: group sessions (with target sets, rep ranges, RIR and per-exercise rest) into programs such as "Upper/Lower". One program is active, and "Start next" picks its session you did least recently.
- **Log even when you can't**: tick sets without numbers, or save a workout with "Count unchecked sets as done". Those sets show as *Not logged* and are skipped when pre-filling next time.
- **Live workout**: last time's numbers pre-filled, tap "previous" to copy, a ± keypad bar above the keyboard, swipe to delete, set types (warm-up/working/failure), live Epley e1RM and PR badges, progression hints, and autosave on every keystroke.
- **Rest timer**: timestamp-based, so it stays correct when the screen locks. Big panel plus a slim bar, ±15 s, skip, beep. Precedence: routine → exercise → global (or compound/isolation) default.
- **iPad landscape**: two panes, with the exercise list on the left and the active exercise's sets on the right.
- **History**: calendar plus list, workout detail, edit and delete.
- **Stats**: e1RM, best set and volume per exercise, PRs, workouts per week, and weekly **fractional** hard sets per muscle (1 for the primary muscle, ½ for each secondary).
- **Settings**: units, rest defaults, increments, bar weight and plate calculator, theme, keep screen awake, first day of week, backup export/import, persistent-storage status, delete all data.

## Develop

Requires Node 20+.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest unit tests
npm run typecheck    # tsc, strict
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build (service worker enabled)
npm run icons        # regenerate PNG icons (from public/icon.svg) + iOS splash screens (scripts/generate-splash.mjs)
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

## How your data is protected

Everything stays on the device, saved in two independent places:

1. **localStorage**: the main store. Written synchronously on every change, so a crash or force-quit mid-workout loses nothing.
2. **IndexedDB mirror**: a second full copy, refreshed about a second after each change and whenever the app goes to the background. If localStorage is ever emptied or unreadable, Modulo restores from the mirror automatically on the next launch and tells you.
3. **Restore points** (Settings → Data → Restore points): automatic snapshots once a day, after every finished workout, and before any import or restore. The newest 15 are kept. Restoring first saves your current data as a new restore point, so a restore can always be undone.

All three live inside the app's storage on this device, so deleting the home-screen app removes them too. Keep exporting backups to Files or iCloud Drive.

## Back up your data

Settings → Data:

- **Export backup** writes one JSON file with every workout, routine, custom exercise and setting. On iOS the share sheet opens, so choose **Save to Files** (iCloud Drive is ideal) or AirDrop it to your Mac.
- **Import backup** shows a preview (workout count, date range, routines) and asks for confirmation before replacing the data on this device. Backups from older app versions are migrated automatically.
- The Workout tab shows a gentle reminder when you haven't backed up in 30 days.
- **Delete all data** needs two confirmations, including typing `DELETE`.

The backup is plain JSON (`app`, `schemaVersion`, `exportedAt`, `data`), so it stays readable and portable.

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
- Weights are always stored in **kg**, as unrounded floats, and converted for display, so switching kg/lb is lossless.
- Built-in exercises have stable IDs. Later app versions can add exercises through `SEED_VERSION` without overwriting your edits.

### Tests

`npm test` covers storage migrations (including the pre-migration copy, newer-schema refusal and corrupt-data quarantine), repository persistence and backup round-trips, the Epley e1RM, PR detection (e1RM, rep-max weight, set volume, reps, time), rest-timer precedence, fractional muscle-set counting, progression hints, the A/B rotation and the plate calculator.

## iOS notes and limitations

- **Rest timer sound** uses Web Audio and plays only while the app is in the foreground, because iOS suspends web apps in the background and on the lock screen. The timer itself is timestamp-based and is always correct when you come back.
- **Vibration**: iOS Safari has no Vibration API, so it works only on browsers that support it.
- **Keep screen awake** uses the Screen Wake Lock API (installed PWAs on iOS 18.4+), with a silent looping video as a fallback on older versions.
- **Persistent storage**: the app calls `navigator.storage.persist()` on launch and shows the result in Settings. Home-screen apps on iOS are generally exempt from Safari's 7-day storage eviction, but backups are still your safety net.

## Lighthouse

Production build, mobile emulation: Performance 98 · Accessibility 100 · Best Practices 100. The PWA is installable (web manifest, service worker, offline support). Recharts is code-split into the Stats screen, and drag-and-drop loads only when it's needed.
