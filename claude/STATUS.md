# PresentPulse status

Updated 2027-01-02 (t28 occasions live. Test site has t29 + loader L5: hide gifts from kid logins).

## Installed
- TEST site: https://presentpulsetest.jeffscarcello.workers.dev (Worker `presentpulsetest`, loader L5)
- Database: D1 `presentpulsetest` (id 3c8fb6a4-74fc-4332-821d-93bd172ecec7), bound as `DB`
- Updater: Worker `presentpulse-updater` u2 (D1 `TEST_DB` and `LIVE_DB`, secret `HOOK_SECRET`, cron every 5 minutes)
  Status page: https://presentpulse-updater.jeffscarcello.workers.dev
  GitHub webhook added by Jeff 2026-12-09 (push installs in a few seconds).
- Builds and source repo: github.com/jeffscarcello-tech/presentpulse, branch `main`. `test/` installs on the test site, `live/` on the live site (each app.json + build.txt)
- LIVE site: https://presentpulse.shotpulse.app (Worker `presentpulse`, loader L4). Made 2026-12-28 with Jeff's yes. Database: D1 `presentpulse` (id 87a195d8-25d6-4d9a-b5bd-3dae46419db0), its own data (see Waiting on Jeff). No ADMIN_PASSWORD on purpose: /admin then refuses every password. The workers.dev address is off. Never change `live/` without Jeff's yes to that build.

## Newest files
- App build: pp-jan02-t29 in test/ (needs loader L5); pp-jan02-t28 (occasions) in live/ since 2027-01-02 with Jeff's yes, works with L4.
- App source: claude/app-source/src (build with build.mjs). Cartoon looks are in src/look.js.
- Site Worker source: claude/workers/loader.txt = L5, deployed to presentpulsetest 2027-01-02 (SHA-256 9890e670...d592, read back and matched; ADMIN_PASSWORD and DB kept). Live still runs L4 (SHA-256 0271c566...4edc, in git before t29).
- Updater source: claude/workers/updater.txt = u2, deployed 2026-12-28 (SHA-256 6f31df94...8a9f, read back and matched; HOOK_SECRET and cron kept). Test: tests/updater.test.mjs.
- Next build: t30.
- Tests: tests/occasions.test.mjs (two phones, updating from t27, and a kid login, 102 checks), tests/screens.test.mjs (layout checker: 60 screens and pop-ups, 320 to 1280 px, upright and sideways, light and dark, with and without a notch), tests/layout-check.mjs + tests/layout-selftest.mjs (the checker and its own test), tests/update.test.mjs (old version updates to the new one), tests/server.test.mjs (98 checks), tests/browser.test.mjs (136 checks per size, 390 and 1280 px), tests/welcome.test.mjs (welcome card, 360/390/1280 px, light and dark, 229 checks), tests/layout.test.mjs (every screen and popup at 375/390 px, plus last card clear of the + button, 56 checks), tests/search.test.mjs (search screen: nothing moves while typing, 390 and 1280 px, 39 checks), tests/signback.test.mjs (sign someone back in, 390 and 1280 px, 46 checks), tests/qr.test.cjs (needs jsqr; not run for t6, QR code unchanged)

## Waiting on Jeff
- t29 + loader L5 (Easter Bunny and Hide from kids): say yes to put both live. Order matters: loader L5 on `presentpulse` first, then copy test/ to live/.
- t28 occasions have not been tried on a real iPhone.
- Layout fixes (t25): on the iPhone, check the picked tab and Delete are easy to read in the dark look, turn the phone sideways in People > pencil > Make a cartoon look, and check the top bar and + still look right from the Home Screen icon.
- Welcome card (t24): once on the iPhone, open Settings > Show the welcome card from Safari and follow the Share steps for real. A test browser can't prove those.
- Live site: Jeff's family list was copied from the test site on 2026-12-28 with their yes (gifts, people, photos; read back and matched). Other families' lists stay on the test site only. Jeff and Leslie each sign in once on the live site with a one-time code (good to 2027-01-04), then use only the live site. The two copies don't sync.
- Scroll to the bottom of a gift list (after Settings shows pp-dec17-t23) and say if the last gift's Bought/Wrapped label is clear of the + now.
- Amazon link fill (L4): Jeff says it worked well (2026-12-28). Other stores not reported on.
- Type in the gift search on the iPhone (after Settings shows pp-dec15-t21) and say if it still bounces. t19 bounced from the 2nd letter; t20 was worse.
- Try a kid invite (Settings > Invite someone > This is a kid) on a real phone.
- Open the home-screen app, check Settings shows pp-dec10-t18, and say if the top is clear now and the cartoon looks (People > pencil > Make a cartoon look) feel like DingSquad.
- Confirm the Report a problem address presentpulse@shotpulse.app reaches his inbox.
- Try it on two real phones (Jeff and Leslie).

- Check the page no longer slides sideways (t8).

## Parked (ask before building)
- Nothing yet. Feature ideas are listed in README under Ideas.
