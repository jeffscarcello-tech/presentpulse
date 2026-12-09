# PresentPulse status

Updated 2026-12-09 (first chat, v2).

## Installed
- TEST site: https://presentpulsetest.jeffscarcello.workers.dev (Worker `presentpulsetest`, loader L1)
- Database: D1 `presentpulsetest` (id 3c8fb6a4-74fc-4332-821d-93bd172ecec7), bound as `DB`
- Updater: Worker `presentpulse-updater` (D1 `TEST_DB`, secret `HOOK_SECRET`, cron every 5 minutes)
  Status page: https://presentpulse-updater.jeffscarcello.workers.dev
  GitHub webhook added by Jeff 2026-12-09 (push installs in about 20 seconds).
- Builds and source repo: github.com/jeffscarcello-tech/presentpulse, branch `main`, folder `test/` (app.json + build.txt)
- LIVE site: not made yet. Needs Jeff's yes.

## Newest files
- App build: pp-dec09-t4 (label: Sharp top bar) in test/app.json. Needs loader L2 (deployed).
- App source: claude/app-source/src (build with build.mjs)
- Site Worker source: claude/workers/loader.txt = L2, deployed to presentpulsetest 2026-12-09 19:06 UTC with Jeff's yes (SHA-256 512316e1...90dc, read back and matched).
- Updater source: claude/workers/updater.txt (deployed, SHA-256 5dc7d3a1...ef4d)
- Tests: tests/server.test.mjs (67 checks), tests/browser.test.mjs (75 checks per size, 390 and 1280 px), tests/qr.test.cjs

## Waiting on Jeff
- Where DingSquad lives / what its avatars look like (wants PresentPulse avatars like DingSquad). Whizbang has an avatar builder (face, hair, style, backdrop) that may be what he means.
- Confirm the Report a problem address presentpulse@shotpulse.app reaches his inbox.
- Try it on two real phones (Jeff and Leslie).

## Parked (ask before building)
- Nothing yet. Feature ideas are listed in README under Ideas.
