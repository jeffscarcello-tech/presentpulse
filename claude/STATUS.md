# PresentPulse status

Updated 2026-12-09 (first chat, v2).

## Installed
- TEST site: https://presentpulsetest.jeffscarcello.workers.dev (Worker `presentpulsetest`, loader L1)
- Database: D1 `presentpulsetest` (id 3c8fb6a4-74fc-4332-821d-93bd172ecec7), bound as `DB`
- Updater: Worker `presentpulse-updater` (D1 `TEST_DB`, secret `HOOK_SECRET`, cron every 5 minutes)
  Status page: https://presentpulse-updater.jeffscarcello.workers.dev
- Builds and source repo: github.com/jeffscarcello-tech/presentpulse, branch `main`, folder `test/` (app.json + build.txt)
- LIVE site: not made yet. Needs Jeff's yes.

## Newest files
- App build: pp-dec09-t2 (label: Wish lists, store links, return-by alerts) in test/app.json. Needs loader L2.
- App source: claude/app-source/src (build with build.mjs)
- Site Worker source: claude/workers/loader.txt = L2, NOT deployed yet (waiting on Jeff's yes). Deployed copy is L1 (SHA-256 393336e7...e536).
- Updater source: claude/workers/updater.txt (deployed, SHA-256 5dc7d3a1...ef4d)
- Tests: tests/server.test.mjs (67 checks), tests/browser.test.mjs (69 checks per size, 390 and 1280 px), tests/qr.test.cjs

## Waiting on Jeff
- Yes to upload site Worker L2 to presentpulsetest (wish lists and store links need it).
- Make the GitHub repo public (Settings, Danger Zone, Change visibility) so the updater can install builds. Until then the site shows "Almost ready".
- Optional: add the GitHub webhook for instant installs (steps in README).
- Confirm the Report a problem address presentpulse@shotpulse.app reaches his inbox.
- Try it on two real phones (Jeff and Leslie).

## Parked (ask before building)
- Nothing yet. Feature ideas are listed in README under Ideas.
