# PresentPulse status

Updated 2026-12-25 (t25).

## Installed
- TEST site: https://presentpulsetest.jeffscarcello.workers.dev (Worker `presentpulsetest`, loader L4)
- Database: D1 `presentpulsetest` (id 3c8fb6a4-74fc-4332-821d-93bd172ecec7), bound as `DB`
- Updater: Worker `presentpulse-updater` (D1 `TEST_DB`, secret `HOOK_SECRET`, cron every 5 minutes)
  Status page: https://presentpulse-updater.jeffscarcello.workers.dev
  GitHub webhook added by Jeff 2026-12-09 (push installs in a few seconds).
- Builds and source repo: github.com/jeffscarcello-tech/presentpulse, branch `main`, folder `test/` (app.json + build.txt)
- LIVE site: not made yet. Jeff said yes on 2026-12-25 to presentpulse.shotpulse.app (live Worker, own empty database, address, updater). Blocked before anything was created: a permission rule stopped the read of the Cloudflare setup, and Jeff was asked about it.

## Newest files
- App build: pp-dec25-t25 (label: Layout check fixes), installed on test 2026-12-25 (read back from the test database, matches test/app.json). Works with loader L4 (deployed). In test/app.json.
- App source: claude/app-source/src (build with build.mjs). Cartoon looks are in src/look.js.
- Site Worker source: claude/workers/loader.txt = L4, deployed to presentpulsetest 2026-12-15 21:00 UTC with Jeff's yes (SHA-256 0271c566...4edc, read back and matched; ADMIN_PASSWORD and DB bindings kept). /api/health shows L4.
- Updater source: u1 is deployed (SHA-256 5dc7d3a1...ef4d, claude/workers/updater.txt on main). u2, which adds the live site, is on branch claude/project-thread-0djzlb with tests/updater.test.mjs (passes); NOT deployed.
- Next build: t26.
- Tests: tests/screens.test.mjs (layout checker: 43 screens and pop-ups, 774 looks, 320 to 1280 px, upright and sideways, light and dark, with and without a notch), tests/layout-check.mjs + tests/layout-selftest.mjs (the checker and its own test), tests/update.test.mjs (old version updates to the new one), tests/server.test.mjs (91 checks), tests/browser.test.mjs (136 checks per size, 390 and 1280 px), tests/welcome.test.mjs (welcome card, 360/390/1280 px, light and dark, 229 checks), tests/layout.test.mjs (every screen and popup at 375/390 px, plus last card clear of the + button, 56 checks), tests/search.test.mjs (search screen: nothing moves while typing, 390 and 1280 px, 39 checks), tests/signback.test.mjs (sign someone back in, 390 and 1280 px, 46 checks), tests/qr.test.cjs (needs jsqr; not run for t6, QR code unchanged)

## Waiting on Jeff
- Layout fixes (t25): on the iPhone, check the picked tab and Delete are easy to read in the dark look, turn the phone sideways in People > pencil > Make a cartoon look, and check the top bar and + still look right from the Home Screen icon.
- Welcome card (t24): once on the iPhone, open Settings > Show the welcome card from Safari and follow the Share steps for real. A test browser can't prove those.
- Live site: he allowed the Cloudflare read on 2026-12-25, but the permission check still blocked it (3 tries). Waiting on how he wants to go on: he does it in the Cloudflare dashboard with written steps, or it waits.
- Scroll to the bottom of a gift list (after Settings shows pp-dec17-t23) and say if the last gift's Bought/Wrapped label is clear of the + now.
- Paste an Amazon link (and any other store) into a gift and say if the price and picture fill in now (L4). Not tried against real Amazon yet; if Amazon blocks Cloudflare the picture may still be missing.
- Type in the gift search on the iPhone (after Settings shows pp-dec15-t21) and say if it still bounces. t19 bounced from the 2nd letter; t20 was worse.
- Try a kid invite (Settings > Invite someone > This is a kid) on a real phone.
- Open the home-screen app, check Settings shows pp-dec10-t18, and say if the top is clear now and the cartoon looks (People > pencil > Make a cartoon look) feel like DingSquad.
- Confirm the Report a problem address presentpulse@shotpulse.app reaches his inbox.
- Try it on two real phones (Jeff and Leslie).

- Check the page no longer slides sideways (t8).

## Parked (ask before building)
- Nothing yet. Feature ideas are listed in README under Ideas.
