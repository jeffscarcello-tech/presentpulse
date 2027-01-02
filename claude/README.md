# PresentPulse: how it works

Gift tracker (Christmas, birthdays and any other occasion) that Jeff and Leslie share between their phones.

## The app
- One file built from claude/app-source/src: index.html, app.css, app.js, occasions.js, qr.js, look.js, sw.js, manifest.json, icon.svg, assets/*.png.
- Build: `node claude/app-source/build.mjs` writes dist/app.json and dist/build.txt. Copy both to test/ and push to main. Icons come from src/assets (redraw with make-icons.mjs if the logo changes), or from the previous bundle (BASE).
- Every version: new build name in version.json (no apostrophes in the label). The build name is the service-worker cache name (`presentpulse-<build>`) and is shown in Settings.
- `window.__presentpulse` exposes internals for tests.

## Welcome card (first time only)
- `#wl` in index.html, showWelcome/closeWelcome in app.js. Browser: Home Screen steps for that phone (or both on a computer), then Get started. Home Screen icon: straight to Get started. Then the usual name / code screen.
- Shown when there is no sign-in and no `pp.welcome` flag, never on a sign-back link (`/j/CODE?m=`). The flag is set by the Get started button, or once signed in. Note pp.v1 is saved even before sign-in, so it does not mean "has used the app".
- An invite code shows on the first card (the icon has its own storage and loses the link). The code is only looked up after the card closes.
- Way back: Settings > Show the welcome card. Other tests set `pp.welcome` so the card stays away.

## Occasions (t28, src/occasions.js)
- The tabs at the top of Gifts and People. Christmas is always built in; the + opens Occasions (11 ready-made ones, or make your own). Each has a name, picture, colour and a when: each person's own day, same day for everyone, or no date. Easter, Mother's Day, Father's Day, Valentine's and Hanukkah work out their own date.
- No server change, on purpose, and old app versions ignore it all safely:
  - An occasion is a record in the `wish` box with `occasion: 1` and `deleted: true` (so nothing older shows it as a wish). `off: true` = removed; its gifts are kept and adding it again brings them back. Ready-made ids are fixed (`occbday`, `occgrad`...) so two phones adding Birthdays get one. `occxmas` only holds `off` for Christmas.
  - A gift's occasion is its `type`: xmas, santa, stocking = Christmas; otherwise the occasion's id. The server passes `type` on with a fake gift, so a fake shows on the right occasion. Don't move this to another field without a loader change.
  - Who is on it: `person.occ[id]` = 1 or 0; dates: `person.days[id]` = {m, d, y optional}. Nothing set = on Christmas only. A new person starts only on the occasion where they were added.
- Each occasion has its own totals, people and year (`ui.occ`, `ui.oy`). Someone taken off still shows while they have a gift there that year.
- "No gift yet" banner: 21 days before, not for yourself, Not this time hides it for that year. Wishes are per person and work for every occasion. Search also shows gifts from other occasions.
- Kid logins see the tabs but can't add or change occasions. The server hides Santa and stocking gifts from them, and any gift with `noKid: 1` (L5). On Easter that is Kind of gift > Easter Bunny; on other occasions it is Kid logins > Hide from kids, shown when the family has a kid login. Moving a hidden gift between occasions keeps it hidden (`moveKind`): at Christmas it becomes a Santa gift. Never name Santa or the Bunny in news.json: kids read it too.
- Selling plan (not built): one list per group of people with all occasions inside it, so occasions have no invites of their own.
- Test: `node tests/occasions.test.mjs`.

## Data and sync
- Kid logins (L3): see Recent changes 2026-12-10. Hidden gifts: KID_HIDDEN_TYPES or `noKid` in loader.txt. Install the loader before an app that uses `noKid`.
- A family list (household) is made by the first phone. Others join with a one-time 6-letter code, QR or link `/j/CODE?p=<personId>`. No accounts or passwords; each device has its own key (stored hashed on the server).
- Records: gifts and people, one record each, newest change wins (by `updated`), server keeps a sequence number so phones only fetch what changed. Phones check every 10 seconds while open, right after every change, when the app comes back on screen and when signal returns. Changes made offline wait on the phone ("N waiting" pill).
- Photos are shrunk on the phone (about 100 to 200 KB), kept in IndexedDB and copied to the server.
- Secret gifts: if a gift is for someone who uses the app, the giver picks Show a fake (decoy name such as "A lump of coal"), Hide it, or Not secret. The server never sends the real gift, price, store, note or photos to that person; they get only the fake name (or nothing). Only the giver can change it. Fake gifts do not count in totals.
- Costs of a gift for several people are split evenly between them for the per-person totals.
- Years: each gift has a Christmas year. Unbought gifts from earlier years can be brought forward (banner). "Save for later" moves a gift to the Later tab.
- Wish lists (Wishes tab): anyone adds wishes for any person (record kind `wish`). "Add to gifts" opens the gift editor filled from the wish (photos copied) and marks the wish `claimedBy` the giver. The server never sends the claim to the person who wished, and keeps the claim when they edit the wish.
- Store links: paste a link into the name or link box (or tap Fill in). The server (/api/unfurl, signed-in only, 60 an hour per family) reads the page's product name, price, store and picture: JSON-LD Product, og/twitter/product meta tags, microdata (itemprop price/image), and Amazon's own page parts (productTitle, priceAmount/a-offscreen, landingImage data-old-hires/hiRes), since Amazon has no meta tags. It tries a phone browser, then a desktop browser if blocked (captcha) or price/picture missing. Google ad links (aclk adurl=) and Facebook/Instagram/Reddit redirect links are unwrapped to the store; a.co short links are followed. Picture type is sniffed if the CDN sends a wrong one. Some big stores block this; the link is still saved.
- Return-by: bought gifts get a Return by date (quick 14/30/90 days from the bought date). A red banner shows returns due within 14 days; Keeping it or Returned it clears it. Returned gifts no longer count in totals. Return dates are listed under Later > Coming up and can go to the calendar.
- Avatars: a person's `photo` (photo id, 320 px square), `look` (cartoon), `emoji` or `color`, used in that order. Person photos sync like gift photos.
- Cartoon looks (src/look.js, styled after Jeff's DingSquad "My look"): `look` = {g, skin, hair, hairC, eye, glasses, height, top, topC, bot, botC, extra, freckles}. Drawn as SVG (round head, or whole body in the builder). Every value is checked against the lists in LOOK before drawing, because looks come from other phones. Christmas extras: Santa hat, elf hat, antlers, Xmas sweater.
- Top bar: iOS home-screen apps now get a frosted strip over the top ~90 pt that smears whatever is under it. The bar is one solid colour (no gradient, shadow, overlay, snowflakes) and, in the home-screen app, its words start 34 px below the status bar so they sit under the strip, not in it.
- Reminders: title + date on a gift, listed under Later > Coming up, with Add to my calendar (/api/ics file) and Google Calendar.

## Server (claude/workers/loader.txt)
- Serves the app from D1 (appmeta `cur`, chunks in apppart), `/api/health` {build, loader, updater}, `/admin` backup upload (secret ADMIN_PASSWORD, 5 wrong tries lock that network for an hour).
- API: /api/family/create, /peek, /join, /invite, /rename, /leave, /api/sync (kinds gift, person, wish), /api/photo, /api/photo/<id>, /api/unfurl, /api/ics.
- Limits are named constants at the top of the file.

## Updates
- **What's new** (Dec 31 2026): every new version needs an entry at the top of `claude/app-source/news.json`: none to three short, plain lines on what users can now do or what is fixed. Behind-the-scenes changes: leave the list empty (`"t": []`). The build stops when the entry is missing. The lines show above Update now, and once after updating (`claude/app-source/whatsnew.js`); new people see nothing. No server part: the build adds the lines to the end of `sw.js`, and an older page reads them there. Test: `node tests/whatsnew.test.mjs`; the other tests switch the list off. Nobody reads a list twice (Dec 31, Jeff's report): what was shown above Update now does not come again after the update (`<key>_told`), and an older build named by a server copy that lags is not offered as new (`WhatsNew.now`).
- Push test/app.json + test/build.txt to main (live/ the same way, only after Jeff's yes to that build). presentpulse-updater installs within 5 minutes (or about 20 seconds with the webhook). Phones show "A new version is ready" with Update now; Settings has Check for updates.
- Webhook (optional, Jeff in browser): repo Settings > Webhooks > Add webhook. Payload URL https://presentpulse-updater.jeffscarcello.workers.dev/hook, content type application/json, secret = HOOK_SECRET (in project memory), just the push event.

## Tests
- `node tests/updater.test.mjs`: test and live sites each get only their own build.
- `node tests/server.test.mjs`: real Worker code on an SQLite stand-in.
- `node tests/browser.test.mjs`: Jeff and Leslie phones (separate storage), 390 and 1280 px, including offline and secrets.
- `node tests/layout.test.mjs`: every screen and popup at 375 and 390 px; fails on sideways overflow, things off screen, buttons sticking out, cut text, typing boxes under 16 px.
- `node tests/screens.test.mjs`: Jeff's layout-checker on every screen and pop-up with awkward data; pictures go to /tmp/pp-shots (look at the sheet-*.png files). Add new screens and pop-ups to its list. Things allowed on purpose are listed there with the reason.
- `node tests/layout-selftest.mjs`: proves the checker itself. Run it after changing layout-check.mjs.
- `node tests/update.test.mjs`: Update now moves an open phone to the new version.
- `node tests/welcome.test.mjs`: the welcome card per phone kind, first time only, invite codes.
- `node tests/signback.test.mjs`: a signed-out phone gets back on the same login, no twin.
- `node tests/search.test.mjs`: typing in the gift search keeps the same box, focus, letters and spot on screen (390 and 1280 px).
- `JSQR=<path to jsqr> node tests/qr.test.cjs`: QR codes decode.

## Ideas (not built)
Budget per person, push notifications for return dates, a share link so kids or grandparents can add wishes without the app, "who still needs a gift" nudges, wrapping-night checklist, Santa-gift reveal on Christmas morning (decoys flip to the real gift), stocking-stuffer ideas, export a year as PDF.

## Recent changes
- Jan 2 2027, `pp-jan02-t29` (t29) + loader L5: **Easter Bunny gifts** and anything else can be hidden from kid logins.
- Jan 2 2027, `pp-jan02-t28` (t28): **occasions**. Birthdays, Easter, graduations or your own, each with its own people, dates, colour and totals; bring people over from another occasion. Colours of the top bar and main buttons follow the occasion. Tagline is now "Every gift, sorted. Together." No server change.
- Dec 31 2026, `pp-dec31-t26` (t26): **what's new**. Up to three plain lines above Update now, and once after updating.
- 2026-12-28 live site: presentpulse.shotpulse.app with build t25 and loader L4, updater u2. Going live from now on = copy the approved test/app.json and build.txt to live/ on main.
- 2026-12-25 pp-dec25-t25: layout check. Dark look: picked tab, picked choice, Delete, invite code and More were too dim (now --wlred and --gtxt). Sideways phone (max-height 500 px): pop-up buttons sit in one row so the form has room; the cartoon look builder had no room at all and now shows the figure beside the choices; tabs and + stay clear of the notch. Small buttons are 44 px (or have a 44 px tap area). Big totals shrink to fit (.long). Messages let taps through except Undo, and close when a form opens. fitTop also follows the bar with a ResizeObserver. First gold avatar colour is darker (old saved #c98a12 is shown as #946000).
- 2026-12-23 pp-dec23-t24: first-time welcome card (see Welcome card above) and Settings > Show the welcome card. build.mjs now writes app.json as plain ASCII, so an emoji can't be split between two stored parts and fail an install.
- 2026-12-17 pp-dec17-t23: the last card on a list (its Bought/Wrapped label) was under the big + button. The page now has 164 px of room at the bottom (was 84), so the last card scrolls clear of the +. tests/layout.test.mjs checks the last card on Gifts, Wishes, People and Later sits above the +.
- 2026-12-15 loader L4: Jeff's links never filled price or picture. Most were Amazon (no og/JSON-LD tags) and two were Google ad links. unfurl() now reads Amazon page parts, microdata, unwraps ad/redirect links, retries with a desktop browser, sniffs picture type. App unchanged (still pp-dec15-t22). Server tests cover Amazon (captcha then desktop), Amazon phone page, a.co, Google ad + microdata.
- 2026-12-15 pp-dec15-t22: Leslie's phone lost its saved sign-in (server still had her; iPhone keeps the Home Screen app's storage apart from Safari's), and Invite someone skipped people already on the app. Now Invite someone has "Signed out? Sign them back in" (🔑 name chips, link `/j/CODE?m=<memberId>`, tells them to use the Home Screen icon). The join screen lists people already on the app first (tap your name to sign back in), typing a name that matches one signs that person back in instead of making a twin, iPhone Safari warns that signing in there does not sign in the Home Screen app, and the Home Screen welcome explains it needs its own sign-in. The app asks for persistent storage once signed in. No server change. tests/signback.test.mjs.
- 2026-12-15 pp-dec15-t21: t20's forced scroll-back fought iPhone and was worse, so it is gone (and so is t19's partial redraw). Tapping the search box on Gifts now opens a full-height Search gifts screen (sheet key `search`, no slide animation, box at the top, keyboard opens at once). Typing changes only the results inside it (#sres); the page under it never changes. Results cover this year's gifts for everyone. Show on my list (or ✕) closes it and the Gifts list shows the matches; ✕ on the box clears. Lesson: on iPhone don't change the page under a focused box, and never fight its scrolling.
- 2026-12-15 pp-dec15-t20: t19 still bounced on iPhone from the 2nd letter. Now tapping the gift search moves the box to just under the top bar (above the keyboard), the list is at least a screen tall while it has focus, and pinSearch() puts the box back there after every letter and when the keyboard changes size (visualViewport).
- 2026-12-15 pp-dec15-t19: typing in the gift search no longer redraws the search box (it used to be rebuilt and refocused on every letter, which made iPhone jump the page). render() redraws only #gtop (above) and #glist (below) while #q has focus, so the 10-second sync can't drop the box or the keyboard either. While the box has focus the list keeps its height, so fewer results don't shorten the page. tests/search.test.mjs.
- 2026-12-10 pp-dec10-t18: name boxes (gift, wish, person, store, invite, join, welcome) use autocapitalize=words, so the phone keyboard starts each word with a capital.
- 2026-12-10 pp-dec10-t17: in the gift form the For (names) picker moved below Kind of gift (order: name, link, cost+status, kind, for, photos...).
- 2026-12-10 pp-dec10-t16: My look has Who is it? Person / Dog / Cat. Pets (look.sp dog|cat, petClean/petSVG in look.js): ears (dog floppy/pointy/folded/long, cat pointy/folded/tufted/round), fur colour, markings (dog spots/eye patch/white face, cat tabby/tuxedo/calico/Siamese) + marking colour, eyes (cat odd-eyed), nose, size, collar (or none), extras Santa/elf hat, antlers, Xmas sweater, bandana, bow. Drawn sitting. Random stays on the chosen kind.
- 2026-12-10 pp-dec10-t15 + loader L3: kid logins. Invite has "This is a kid". Server: members.kid and invites.kid/only columns (added by ALTER in ensure). A kid never receives Santa or stocking gifts (sent as gone, photos 404, can't overwrite them, their own gifts forced to type xmas). Kid codes can only sign in as a kid; a kid's own code only adds their other device. person.kid is set only by the server. App hides Kind of gift, Invite and Rename for kids; a grown-up's new gift for a kid starts as Hide it.
- 2026-12-10 pp-dec10-t14: a new gift starts as Bought (Jeff: most common). Ideas for later and wishes moved to gifts still start as On the list.
- 2026-12-10 pp-dec10-t13: Gifts list shows newest first, with a Sort box (newest, oldest, price high/low, name, person, status; saved in ui.sort, per phone). Status order everywhere is Bought, On the list, Wrapped (tapping the status on a card still cycles To buy > Bought > Wrapped). Store link hint shortened so it fits, with a line under it.
- 2026-12-10 pp-dec10-t12: People tab has ↕ Reorder (▲▼ arrows, Done). Order is saved as `order` on each person record, so it syncs and the Gifts/Wishes chips follow it. People with no order fall back to: you, app users, then A-Z.
- 2026-12-10 pp-dec10-t11: gift, wish, person and look forms keep their scroll place when a button inside them is tapped (openSheet key: same form redrawn = keep scrollTop). A newly opened form still starts at the top.
- 2026-12-10 pp-dec10-t10: a gift for several people shows that person's share as the price when their name is picked on Gifts ("$60", "of $180 ÷ 3" under it); on Everyone it shows the full price with "$60 each".
- 2026-12-09 pp-dec09-t9: on the Later tab, the big 💡 (or "Add an idea for later", or the +) opens the gift form as "Idea for later"; saving puts it straight on Later.
- 2026-12-09 pp-dec09-t8: page no longer slides sideways on iPhone (store link box was under 16 px so iPhone zoomed in; all typing boxes now 16 px+, maximum-scale=1, no sideways overflow). People chips wrap instead of running off the edge. Long names cut to two lines with ... on lists. Calendar buttons shortened and equal width. New tests/layout.test.mjs checks every screen and popup at 375 and 390 px.
- 2026-12-09 pp-dec09-t7: the big present (and star on Wishes) in the empty list opens Add, like the +. Return-by date now full width with three equal 14/30/90 days buttons; date boxes styled the same as other boxes on iPhone; store link row heights match.
- 2026-12-09 pp-dec09-t6: cartoon avatar builder like DingSquad (22 hair styles, colours, glasses, height, tops incl. Xmas sweater, bottoms, Santa/elf hat, antlers, freckles, Random). Top bar is solid and its words moved below the iPhone frosted strip; snowflakes setting removed.
- 2026-12-09 pp-dec09-t5: still blurry for Jeff after t4, so: no animation inside the top bar (snowflakes are still), no position:sticky anywhere (sheets scroll in the middle instead). Tests check both.
- 2026-12-09 pp-dec09-t4: top bar is position fixed (sticky headers are blurry on iPhone; same fix as Scarce), fitTop() pads the page; softer snowflakes.
- 2026-12-09 pp-dec09-t3: person avatars (photo cropped square, Christmas emoji faces, or a colour with the first letter), shown on People, chips and gift cards. No server change.
- 2026-12-09 pp-dec09-t2 + loader L2: shared wish lists that move onto the gift list (claim hidden from the wisher), paste a store link to fill in a gift or wish, return-by dates with alert banner, Keeping it / Returned it.
- 2026-12-09 pp-dec09-t1: first version. Family list with invite code/QR, gifts with people, cost split, photos, receipt, store, note, reminder + calendar, status, Christmas/Santa/Stocking, save for later, bring forward from past years, secret gifts with funny fakes, totals per person, backup/restore, update check, report a problem, dark mode, snow.
