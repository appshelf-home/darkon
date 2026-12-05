// ================= "מה חדש" - CHANGELOG (management group; split from content/version.js in diet-groups, 11.62.0 - APP_VERSION and APP_DATE stay there, the hot spot of every update) =================
const CHANGELOG = [ // 10.14.0 (guide diet Q5): empty until the first version distributed to someone (the owner decides; app.json activeUsers) - from
  // then one entry per update a user receives (the open entry is updated while unreleased; a line a later change made untrue is dropped)
  // 11.55.1 (whatsnew-split; kind z): 11.47.0 was released (23.11.2026), so by the rule above ("a new entry - the previous version was
  // released") the entry splits in two: 11.47.0's entry below holds exactly its 41 lines as released (its release.json at ad0e44aa, the
  // satellite line in its 11.47.0 wording, "ועוד" last), and this entry only the lines added after it - 23: the satellite line's later
  // wording (the relief left it, the terms page's version 1.7), 11.48.0's two, 11.49.0's six, 11.50.0's two, 11.51.0's one, 11.52.0's two,
  // 11.53.0's one, 11.54.0's two and 11.55.0's six (each merge's "For the merge"); no "ועוד" here - its small fixes are 11.47.0's. A user
  // updating from 11.47.0 reads only what is new. tests/t1220.py guards it: no unreleased entry repeats a line of a released one
  // (dist/release.json liveRelease). The comments from 11.47.1 to 11.55.0 below say how this entry's lines came; the chain before
  // them, 11.47.0's entry. 11.55.1's own fix (the add-place search's placeholder fits) is unseen.
  // 11.47.1 (one-way with arch-guard; kind z, no behavior change) joins it too: the entry moves to it and gains no line - one implementation
  // per kind, the guards, the saving format's register and errors naming their part are unseen
  // 11.48.0 (tl-paths with ride-km; kind y) joins it too: the entry moves to it and gains two lines, before "ועוד" - the Timeline's path cleaned,
  // walk and ride, hidden by choice (work.md tl-paths item 6) and "ק״מ בנסיעות" (ride-km item 5); items 7 (the offline maps' view after a
  // move by hand) and 8 (a long choice from a bottom sheet) fix what the set already promises - silent
  // 11.48.1 (review-fixes-11471; kind z) joins it too: the entry moves to it and gains no line - the map's status line taking its tap, the
  // long names that fit, the placeholder escaped, ⛶ beside the trip picture's head and the build's fixed ZIP are fixes inside the same set
  // 11.49.0 (the parallel day's merge: skill-install, map-side-view, memory-photos with trip-replay, hebrew-map, relief-phone; kind y) joins
  // it too: the entry moves to it and gains six lines, before "ועוד" - each branch's own line(s) from its summary's "For the merge"; the
  // satellite-and-relief line drops the relief (relief-phone: the relief is no longer Esri's) and names the terms page's version 1.5
  // 11.50.0 (the parallel day's second merge: card-actions; kind y) joins it too: the entry moves to it and gains two lines, before "ועוד",
  // from the branch's "For the merge" (the cards' actions; the closing step's switcher)
  // 11.51.0 (the parallel day's third merge: map-3d; kind y) joins it too: the entry moves to it and gains one line, before "ועוד", from
  // the branch's "For the merge" (the tilted 3D map)
  // 11.52.0 (the parallel day's fourth merge: private-names, off-roads, terms-inside; kind y) joins it too: the entry moves to it and gains
  // two lines, before "ועוד", from the branches' "For the merge" (the offline maps' roads; the terms page inside the app) - private-names
  // has none (wording only); the terms page's line names its version 1.7 (map-3d raised it to 1.6, private-names to 1.7)
  // 11.53.0 (the parallel day's fifth merge: wait-look, 3d-find; kind y) joins it too: the entry moves to it and gains one line, before
  // "ועוד", from wait-look's "For the merge" (the one "in progress" look); 3d-find adds none - it rewords map-3d's line to point to the menu
  // 11.54.0 (the parallel day's sixth merge: storage, off-prune; kind y) joins it too: the entry moves to it and gains two lines, before
  // "ועוד", from the branches' "For the merge", each without its leading emoji (t1043): the storage section; the update that frees
  // 11.55.0 (the parallel day's seventh merge: along-drive, countries-visited, off-frame, survival-words, passport-book, walk-time; kind y)
  // joins it too: the entry moves to it and gains six lines, before "ועוד", from the branches' "For the merge", each without its leading
  // emoji (t1043; the reviews of countries-visited, survival-words, along-drive)
  // 11.56.0 (the parallel day's last merge: countries-globe; kind y) joins it too: the entry moves to it and gains one line, last, from
  // the branch's "For the merge" (the globe and a list row that shows its country)
  // 11.56.1 (legal-credits-2; kind z) joins it too: the entry moves to it and gains one line, last (the credits and licences brought up to
  // date); the first line's terms page version becomes 1.9 (walk-time raised it to 1.8, legal-credits-2 to 1.9: jsDelivr no longer reached)
  // 11.56.2 (legal-privacy-2; kind z) joins it too: the entry moves to it; the two lines naming the terms page say version 1.10 (what
  // "along the drive" sends, the report's work list, others' names) and the credits line gains the report window's notice
  // 11.56.3 (trip-picture-credits; kind z) joins it too: the entry moves to it; the credits line gains the illustrated picture's credits,
  // stamped by the app (and "בעיבוד" for photos drawn by the look); the labels' providers and the kit's wording are unseen
  // 11.56.4 (access-statement; kind z) joins it too: the entry moves to it; the two lines naming the terms page say version 1.11, and the
  // credits line gains the accessibility statement and its link in settings
  // 11.56.5 (hidden-data; kind z) joins it too: the entry moves to it and gains one line, last (what files and pages carry about photos and
  // about the people who travelled with you)
  // 11.56.6 (limits-and-safety; kind z) joins it too: the entry moves to it and gains one line, last (the check line on safety facts, the
  // wait and the time limit of "along the drive"); the two lines naming the terms page say version 1.12 (FOSSGIS through the shared queue,
  // the viewed tiles kept until their 200 MB); the services' pace and the queue are unseen
  // 11.56.7 (along-time-field; kind z) joins it too: the entry moves to it and gains one line, last (the look fixes of phone round 6 a
  // user notices); the logo's tap highlight, the request line, the closing step's text and the tests' waits go unnamed
  // 11.57.0 (round6-behaviour; kind y) joins it too: the entry moves to it and gains one line, last (the 3D compass, the maps coming back by
  // themselves, the plan's day titles); back closing a menu, a marked row staying put, the memory picture's background and the routes' pace go unnamed
  // 11.58.0 (add-key; kind y) joins it too: the entry moves to it and gains one line, last (the places the user added come back once, the
  // doubled merged once); the kit's addKey and the checker's errors go unnamed
  // 11.59.0 (kit-install; kind y) joins it too: the entry moves to it, its skill line names Gemini, and it gains one line, last ("לא רלוונטי"
  // dropped); the blocks that fold, "עוזר אחר", the ZIP's manifest and the weather line's place go unnamed
  // 11.60.0 (ride-no-home; kind y) joins it too: the entry moves to it; the ride-km line says the km are inside the trip, without the way
  // from home and back (the line is unreleased - rewritten, not a second line); the two lines naming the terms page say version 1.13 ("AI
  // אחר", wording only); typing that kept the keyboard (G133), the picture editor's search and the guide's install line go unnamed
  // 11.61.0 (diet-mechanism; kind y) joins it too: the entry moves to it, with no line of its own - the AI's screens, the draft and the
  // proposal now load on demand, saved on the phone with the app; nothing the user sees changes (the failure message only with no network)
  // 11.62.0 (diet-groups; kind y) joins it too: the entry moves to it, with no line of its own - the memories, the special maps and the
  // management screens now load on demand as well, saved on the phone with the app; nothing the user sees changes
  // 11.62.1 (build-deterministic; kind z) joins it too: the entry moves to it, with no line of its own - the build compresses through one
  // pinned deflate, the same bytes in every environment; nothing the user sees changes
  // 11.62.2 (whatsnew-close; kind z) joins it too: the entry moves to it, with no line of its own - then 11.60.0, released live on
  // 25.11.2026, is closed by shared/whatsnew/close_entry.py (the release chat's step from now on, PROCESS.md section 6): its 31 lines were
  // all this entry's (11.61.0-11.62.2 added none a user notices), so 11.60.0 gets its own entry and the open entry, left empty, is removed
  // (the standard: nothing noticeable, no entry) - a user updating from 11.60.0 reads nothing again; the next noticeable line opens one
  // 11.63.0 (two-windows; kind y): the next noticeable line opens a new entry - a stale second window no longer writes back what was
  // deleted or changed in another window (decisions 2026-11-25 · Deleted trips came back: two windows of the app; idea imwwdymj1)
  // 11.63.1 (t830-steady; kind z) joins it too: the entry moves to it, with no line of its own - a page for people no longer carries the app's
  // services' state (another trip's addresses waiting for the network, a provider down); nothing the user sees changes
  // 11.63.2 (friend-page-map; kind z): the entry moves to it with one line - the friends' page's live map draws its tiles again, its map type
  // switches and its full screen fills the screen (phone round 6, G128-G130)
  // 11.63.3 (nav-short-page; kind z) joins it too: the entry moves to it, with no line of its own (the task: a fix of a look) - the bottom bar
  // returns when the page stops scrolling, a credit never breaks inside itself, the picture's numbers count what it shows, the memory map's
  // filter sits in its title row, "עיון מלא" opens its own trip, the 3D view waits with the one "in progress" bar (phone round 7, G135-G139)
  // 11.64.0 (prev-recs; kind y): the entry moves to it with one line - "המלצות קודמות", the anonymous summary of others' visits and ratings
  // on every place, and the share window's box that adds mine (decisions 2026-11-24 · A new trip based on another trip, Q5-Q15)
  // 11.65.0 (trip-base-plus; kind y): the entry moves to it with one line - "⧉ טיול חדש על בסיסו" copies the schedule, travels, lodging and
  // the trip's own places, also from a trip file a friend sent (decisions 2026-11-24 · A new trip based on another trip, Q2-Q4, Q14, Q17, Q18)
  // 11.65.1 (archive-redraw; kind z) joins it too: the entry moves to it, with no line of its own - an archive view ends only by an explicit
  // action (a redraw of a covered screen never ends it), and two fixes inside 11.64.0's "המלצות קודמות" line (a place I added carries my
  // contribution; my own marks back through a friend's base not counted as others') - decisions 2026-11-26 · Reviews of steps 1-4, 5 and 6
  // 11.66.0 (name-lead; kind y): the entry moves to it with one line - a place shows one name per line, the local one for hotels and places
  // whose Hebrew name is only a transliteration; a setting "שם המקומות" and ⇄ in a place's window (decisions 2026-11-26 · Which of a
  // place's two names leads, Q1-Q10). Item 9's banners' outline is a look fix, with no line
  // 11.67.0 (big-dest-search; kind y): the entry moves to it with one line - places in a large destination are found near where the
  // travellers are that day, and places not found before are looked up once more (decisions 2026-11-26 · Finding places in a large
  // destination, Q2-Q4); item 8 (Google's search by the name on the sign) is a small fix inside 11.66.0's line, with no line of its own
  // 11.67.1 (ai-names; kind z): the entry moves to it with one line - the AI doors' clearer names and an example per door (decisions
  // 2026-11-26 · Clear names for the AI doors, Q2-Q3); item 4a's WhatsApp line in the share window has no line of its own (that decision, Q1)
  // 11.67.2 (diet-room; kind z) joins it too: the entry moves to it, with no line of its own - parts not needed at an ordinary opening moved
  // into groups loaded on demand (four new: proposal, discoveries, pages, editors, door), saved on the phone with the app; nothing the user
  // sees changes (decisions 2026-11-26 · Review of `big-dest-search`, Q1); item 5 reads the AI doors' words from the dictionary, unchanged
  // 11.68.0 (file-over-existing; kind y): the entry moves to it with one line - a full file of a trip or destination already on the phone
  // updates it and keeps what was done on the phone; "לתקן עם AI" beside the count of places not found (decisions 2026-11-26 · An updated
  // trip file for a trip already on the phone, Q2-Q5); item 6 (the demo files brought to the current kit) is unseen
  // 11.69.0 (destination-view; kind y): the entry moves to it with three lines - a destination's places without opening a trip; back leaves a
  // memory's full view; deleting a place says which trips use it (decisions 2026-11-26 · A destination's places without opening a trip, Q1-Q6)
  // 11.70.0 (trip-cards; kind y): the entry moves to it with one line - every trip has the same card, a tap opens it, ✏️ 📤 ⋯ in the same
  // place, "מחכה לסגירה" leads to the closing (decisions 2026-11-26 · The trips screen's cards behave differently in every state, Q2-Q8)
  // 11.71.0 (ai-fix-mine; kind y): the entry moves to it with one line - what an AI finds wrong in what you set comes as a suggestion you
  // decide on, instead of being dropped (decisions 2026-11-26 · An AI's correction of what the user set reaches the user, Q2-Q5)
  // 11.71.1 (step-bar; kind z): the entry moves to it with two lines - in closing a trip "הבא" and "הקודם" always at the screen's bottom
  // (decisions 2026-11-26 · The next step always in reach, Q1-Q3); an open day's "רשימה | מפה" across the row and "גובה" a row of its own
  // under it (decisions 2026-11-26 · A day's controls in the plan, Q1); item 6 (the Santiago day's numbers) changed nothing - unseen
  // 11.71.2 (tl-zigzag; kind z): the entry moves to it with one line - the Timeline path no longer zig-zags between two places, a re-import
  // of the file needed (decisions 2026-11-26 · The Timeline path's remaining jumps, Q1)
  // 11.72.0 (passport-look; y): one line - the passport book's new look (decisions 2026-11-26 · "הדרכון שלי" feels like a real booklet)
  // 11.72.1 (draw-no-write; kind z): the entry moves to it with one line - a range of numbers or times reads left to right ("3–5 דקות"), and
  // the windows' short motion is back on the site (decisions 2026-11-27 · Review of night chain steps 1-4 after 11.67.1, Q8, Q10); the draw
  // that wrote (Q3) and the suites are unseen
  // 11.73.0 (map-credit-line; kind y): the entry moves to it with one line - the map's sources in one thin line at its bottom, a tap shows
  // them all (decisions 2026-11-27 · The map's credits take over the map, Q1-Q5)
  // 11.74.0 (page-look; kind y): the entry moves to it with one line - the pages sent look like the app, and their live map opens from a
  // mail's file (decisions 2026-11-27 · The pages for people in the app's current look, Q1-Q3; G128 reopened); the passport's smoother paper (G146) is unseen as a line
  // 11.74.1 (ai-origin; kind z): the entry moves to it with no line - one rule for a file from an AI (decisions 2026-11-27 · Review of
  // night chain steps 1-4 after 11.67.1, Q6) and no blue tap background (G145) bring back what was meant, unseen as a line
  // 11.74.2 (dup-both-names; z): one line - a place known by its other name too (decisions 2026-11-27 · Duplicates by either of a place's names), and G147's walk
  // 11.74.3 (chain-followups; z): the entry moves to it with no line - a name join only when near, the kit's check on the app's rule
  // 11.74.4 (pages-live-map; z): 11.74.3 was released live (28.11.2026), so a new open entry above its own - one line: the recommendations'
  // live map opens from a file on the phone as the summary's does (G128), and where no live map opens the picture keeps its line (G149)
  // (decisions 2026-11-28 · Phone round 11's follow-up)
  // 11.74.5 (pack-fresh-state; z): the open entry moves to it with no line - the page's map from what the app is, never from its state at
  // that moment, and the line under the picture only after the live map's own wait: the line above stays true (decisions 2026-11-28 · Review of `pages-live-map`)
  // 11.75.0 (install-help; kind y): the open entry moves to it with one line - install instructions for every browser with drawn steps, the
  // bar "פתיחה בדפדפן" inside another app, the window after the install naming the app drawer, the install page to send (decisions
  // 2026-11-28 · Clear install instructions, Q2-Q7)
  // 11.76.0 (toast-swipe; kind y): the open entry moves to it with one line - a sideways swipe dismisses a pop-up message, and the view
  // choices (map type, dark map, theme, text size, the places' name) leave the undo and the log (decisions 2026-11-28 · Pop-up messages and the map type's undo)
  // 11.76.1 (round12-fixes; kind z): the open entry moves to it with two lines - "פתיחה מחדש" goes to the reopened trip (decisions 2026-11-29 ·
  // After "פתיחה מחדש" the reopened trip becomes the open trip); "רענון" in one tap, Samsung's install steps and the one tap that installed nothing
  // 11.76.2 (round12-fixes-2; kind z): the open entry moves to it; its line on the one tap says from which update it works (decisions
  // 2026-11-29 · Review of `round12-fixes`, Q3) - the fix runs in the open page and its worker, so it shows from the update after it
  // 11.76.3 (round12-fixes-3; kind z): the open entry moves to it, its lines unchanged - the worker's refusal after "רענון" gets an end and the
  // saved page's background refresh a limit of 5 s (decisions 2026-11-29 · Review of `round12-fixes-2`, Q1-Q2): the same line's promise, kept
  // 11.76.4 (round13-fixes; kind z): the open entry moves to it with one line - an accepted install that made no app says so, and the iPhone's
  // steps, icon and status bar (decisions 2026-11-29 · Phone round 13's follow-up); Samsung's install itself is not promised until the lab and
  // phone round 14 show it installs
  // 11.76.5 (lab-test-only; kind z): the open entry moves to it with one line - phone round 14 showed Samsung Internet installs Darkon, so
  // Samsung's steps lead to its menu's install, not to the home-screen shortcut (G156); the install lab's removal is unseen
  // 11.77.0 (brochure-page; kind y): the open entry moves to it with one line - the brochure, a page of the site (/about) to send by link,
  // and its link in settings; the worker's /about and the install page's shared wiring are unseen
  // 11.77.1 (round15-fixes; kind z): the open entry moves to it with one line - the map's ＋ no longer hides the map's credits, settings' links
  // two by two, the install instructions' "כבר התקנתם?" where the browser cannot tell; the brochure's line names ⋮'s new row and the page's
  // full name (decisions 2026-11-30 · Phone round 15's follow-up, Q2-Q3: a line a later change made untrue is updated); the page's own fixes are unseen in the app
  // 11.78.0 (open-trip-picture; kind y): 11.77.1 was released live (30.11.2026), so a new open entry above it, with one line - every trip's
  // cover: my photo, else the main destination's Wikipedia picture with its credit, else the drawn one; "תמונת שער" in the trip's editor
  // (decisions 2026-11-30 · A picture for a trip not yet closed, Q1-Q7); the storage screen's line naming the covers is unseen
  // 11.79.0 (brochure-page-2; kind y): 11.78.0 is not released, so the open entry moves to it and gains one line - the page "על מחתימים
  // דרכון" reworked by the review of `brochure-review` (decisions 2026-11-30, Q1-Q23): shorter, the AI loop and "why" up front, the top
  // bar that folds; in the app, the install section's installed form shows only on that page (unseen in the app)
  // 11.79.1 (trip-flags-once; kind z): 11.79.0 is not released, so the open entry moves to it and gains one line - one flag per country on a
  // trip's card (decisions 2026-11-30 · One flag per country on a trip's card, Q1); the brochure's repeated map line (3.1.1) is unseen in the app
  // 11.80.0 (places-by-days; kind y): 11.79.1 is not released, so the open entry moves to it and gains one line - the places screen's fourth
  // order "לפי ימים" (decisions 2026-11-30 · Sorting the places by days and hours, Q1-Q7)
  // 11.81.0 (past-trips; kind y): 11.80.0 is not released, so the open entry moves to it and gains one line - a new trip whose dates have
  // passed asks to close now, close later, or fix the dates (decisions 2026-11-30 · Past trips straight into memory, Q1-Q8)
  // 11.81.1 (past-dates-fix; kind z): 11.81.0 is not released, so the open entry moves to it and gains one line - a trip draft warns of a
  // travel, a hotel or a program line outside the trip's days (decisions 2026-12-01 · Review of night chain steps 1-2, Q1); Claude's mark in a
  // destination's ⋯ (dest-ai-mark) is a look fix, unseen as a line
  // 11.81.2 (round17-fixes; kind z): 11.81.1 is not released, so the open entry moves to it with no new line - the cover button's shorter
  // words ("תמונה אוטומטית", phone round 17 G177) are a word change (the first line's "ולחזור לאוטומטית" stays true); the brochure's
  // underline (G178, brochure 3.1.2) is unseen in the app
  // 11.81.3 (brochure-variety; kind z): 11.81.2 is not released, so the open entry moves to it with no new line - the change is the brochure's
  // page (/about, brochure 3.2.0: the memory chapter over four trips, the before/after slider, the replay's loop), not the app
  // 11.81.4 (cover-not-found with replay-redraw; kind z): 11.81.3 is not released, so the open entry moves to it and gains one line - a
  // destination whose name is no Wikipedia page gets its cover by a name search, then a known place around it (decisions 2026-12-01 · A cover
  // for a destination whose name is no Wikipedia page, Q1-Q5); the replay that no longer stops (replay-redraw) is a fix, unseen as a line
  // 11.81.5 (countries-line-under; kind z): no entry - 11.81.4 below is released (1.12.2026) and stays as it is; the countries line beneath
  // a screen opened in the app's first moments showing its count on return (decisions 2026-12-01 · Review of `crawl-archive-drop`, Q1) is a
  // fix, unseen as a line
  // 11.81.6 (round18-fixes; kind z): 11.81.4 is the released entry, 11.81.5 had none - an open entry of its own with one line for phone
  // round 18's two seen changes: a way out at the draft's head (G181, Q2) and the replay's day line without the hotel (G194, Q3); a cover
  // missed before an update asked again at once (G180) is a fix, unseen as a line
  // 11.81.7 (brochure-round18; kind z): 11.81.6 is not released, so the open entry moves to it and its line gains the replay's route line,
  // drawn stronger over the map (phone round 18 G194); the rest of the task is the brochure's (/about 3.3.0)
  // 11.82.0 (suggest-more; kind y): 11.81.7 is not released, so the open entry moves to it and gains one line - the AI's suggestions reach the
  // booking, the price, the layer and the area of a place the user set (decisions 2026-11-30 · An AI's suggestions for more of what the user set)
  // 11.83.0 (plan-check; kind y): 11.82.0 is not released, so the open entry moves to it and gains one line - the plan's check, its door
  // and its count (decisions 2026-12-01 · A check of a trip's plan)
  // 11.83.1 (round18-found; kind z): 11.83.0 is not released, so the open entry moves to it and gains one short line - a page for people's live
  // map opens with all its places in view (decisions 2026-12-02 · Review of the chain after round18-fixes, Q4); "לאורך הדרך" kept through a
  // redraw is a fix, unseen as a line
  // 11.83.2 (hostile-hour; kind z): 11.83.1 is not released, so the open entry moves to it and gains one short line - an illustrated picture that
  // comes from a file or a share asks before it replaces the trip's picture (decisions 2026-12-02 · Review of `quality-review-2`, Q1, S1), and an
  // app file from a link or a share opens only after a window naming where it came from (Q4) - one line; the escaped hours and the door's
  // form for every time and date are unseen
  // 11.83.3 (bad-coords; kind z): 11.83.2 is not released, so the open entry moves to it with no new line - a centre or a coordinate of the
  // wrong shape that no longer freezes the memory screen or empties the map is a fix, unseen as a line (decisions 2026-12-02 · Review of
  // `quality-review-2`, Q2)
  // 11.84.0 (points-lookup; kind y): 11.83.3 is not released, so the open entry moves to it and gains one line - places are found in more
  // places, and a point the app is not sure of is no longer shown as sure (decisions 2026-12-02 · Points that find themselves, Q3-Q4)
  // 11.85.0 (points-background; kind y): 11.84.0 is not released, so the open entry moves to it and gains one line - places are looked up in
  // the background for every trip, destination and memory, the ring in the top bar, a memory keeps getting its points (decisions 2026-12-02 ·
  // Points that find themselves, Q6-Q7)
  // 11.86.0 (points-mark; kind y): 11.85.0 is not released, so the open entry moves to it and gains one line - a place with no point or a
  // doubtful one is marked on the cards, the screens and the maps, and one list by days holds them with their fixes (decisions 2026-12-02 ·
  // Points that find themselves, Q5; the management group's ceiling raised for it - decisions 2026-12-03 · Review of `points-background`, Q1)
  // 11.87.0 (points-names; kind y): 11.86.0 is not released, so the open entry moves to it and gains one line - the memories' old points
  // checked once (fixed, or marked to check), and a place found by any of its names on the map (decisions 2026-12-03 · Review of
  // `points-lookup`, Q2; Review of `points-background`, Q1-Q2: the management group's ceiling raised for it)
  // 11.88.0 (points-kit; kind y): 11.87.0 is not released, so the open entry moves to it and gains one line - the AI writes each place's
  // point with its source and its other names, and the app checks it against the search, in a draft too (decisions 2026-12-02 · Points that
  // find themselves, Q4; Review of `points-lookup`, Q2)
  // 11.89.0 (points-strict; kind y): 11.88.0 is not released, so the open entry moves to it and gains one line - a place's point only when
  // the lookup is sure it is the place (not a hotel of its name, another branch, a namesake), and a promenade or a scenic route by its name
  // (decisions 2026-12-03 · Review of `points-names`, Q1; Review of `t477-setup`, Q1)
  // 11.89.1 (picture-freeze, with t1102-steady's fix; kind z): 11.89.0 is not released, so the open entry moves to it and gains one line - a
  // trip picture with a city far away no longer freezes the app (decisions 2026-12-03 · Review of `t1102-steady`, Q1)
  // 11.89.2 (main-room; kind z): 11.89.1 is not released, so the open entry moves to it with no new line - only the moment the trip and
  // place editors load changed (decisions 2026-12-03 · Review of `points-mark`, Q1)
  // 11.89.3 (harness-gaps; kind z): 11.89.2 is not released, so the open entry moves to it with no new line - the management group (this
  // part's) had no byte left under its ceiling; the line it would have had is named in notes/harness-gaps-summary.md for a spec chat
  // 11.90.0 (points-context; kind y): 11.89.3 is not released, so the open entry moves to it and gains two lines - harness-gaps' line
  // (decisions 2026-12-04 · Review of `harness-gaps`, Q1) and a vague place known by its day (decisions 2026-12-03 · A place known by its context, Q1)
  // 11.90.1 (fold-choice; kind z): 11.90.0 is not released, so the open entry moves to it with no new line - the management group
  // had 5 bytes left under its ceiling; the task's line is named in notes/fold-choice-summary.md for a spec chat
  // 11.90.2 (menu-scroll): a fault's fix - the general line at the end (decisions 2026-12-05 · Review of fold-choice, Q3)
  // 11.90.3 (plan-check-fixes; kind z): 11.90.2 is not released, so the open entry moves to it and gains the night's line (its task file
  // gives it a line of its own - the same Q3); the plan check's list losing "סיום" is in the general line
  // 11.90.4 (replay-lines; kind z): 11.90.3 is not released, so the open entry moves to it and gains the replay's line (its task file
  // gives it one line - decisions 2026-12-05 · Review of fold-choice, Q3)
  // 11.90.5 (archive-undo; kind z): a fix unseen as a line - the open entry moves to it, the general line covers it
  // 11.91.0 (ai-update-door; kind y): the open entry moves to it and gains the direct door's line (fold-choice review, Q3)
  // 11.92.0 (mem-all-places; kind y): 11.91.0 is not released, so the open entry moves to it and gains the memory map's line
  // (decisions 2026-12-03 · Every place of the trip's destinations on the memory map)
  // 11.92.1 (layer-split; z): no line - the open entry moves
  // 11.93.0 (points-gate; y): the open entry moves to it and gains the gate's line
  // 11.94.0 (points-one-path; y): the open entry moves to it and gains the one lookup's line
  // 11.95.0 (points-candidates; y): the open entry moves to it and gains the candidates' line
  // 11.95.1 (points-dest-area; z): the open entry moves to it and gains the destination's area line
  // 11.95.2 (points-memory-fix; z): the open entry moves to it and gains the memory's fix line
  // 11.95.3 (points-link-row; z): the open entry moves to it and gains the row's Google link and map line
  // 11.95.4 (points-none-kept; z): the open entry moves to it and gains the AI's "none:" and the kept old point's line
  // 11.95.5 (marks-fixes; z): the open entry moves to it and gains the row's tap and the map's label line
  { version: '11.95.5', date: '5.12.2026', items: [
    'במפת הזיכרון, "גם מקומות שלא היינו בהם" בסינון מראה עכשיו את כל המקומות של היעדים של הטיול, באפור ומקובצים כשצפוף. ובסיכום הטיול אפשר לבחור לצרף אותם למפה.',
    'מקום שנמצא בשמו אבל רחוק מהיום שלו בטיול לא מונח יותר על המפה כבטוח: הוא מסומן "לבדיקה", עם המקום שנראה נכון יותר לידו.',
    'מיקום נמצא באותה דרך בכל מדינה, וה-\u2068AI\u2069 כותב לכל מקום גם את שמו בשפת המדינה, כדי שיימצא לפיו.',
    'ברשימת המקומות שלא על המפה, מקום לבדיקה או בלי מיקום מראה עד שלושה מקומות אפשריים על מפה קטנה, ו"זה המקום" קובע אותו בנגיעה. "אישור כולם" קובע בבת אחת את מי שיש לו מקום אחד ברור.',
    'מקום שאינו ביום של הטיול נבדק מול שטח היעד, ומה שנמצא מחוץ לו מסומן "לבדיקה". וכתובת שהיא מקום בעצמה, כמו טרמינל בשדה התעופה, נבדקת מול המקום הזה.',
    'גם מקום בזיכרון שאין לו מיקום, או שהמיקום שלו לבדיקה, אפשר לתקן ביד מהרשימה: לבחור מקום אפשרי, לחפש או לבחור על המפה.',
    'מכל שורה ברשימה אפשר להדביק קישור מגוגל מפות, והמקום נמצא לפיו במפה. מקום שהמפה לא מכירה נשמר עם הקישור, "מקושר לגוגל · בלי נקודה". ו"על המפה" נפתח על המקומות של אותו יום.',
    'מקום שה-\u2068AI\u2069 כתב שאין לו נקודה אחת, כמו רכס הרים, נהר או אוסף פזור בעיר, כבר לא מונח על המפה לפי החיפוש: מה שנמצא מסומן "לבדיקה" עם הסיבה שה-\u2068AI\u2069 כתב. ומיקום ישן שהבדיקה מחדש לא מצאה לא נמחק: הוא נשאר "לבדיקה" במקומו הקודם, עד שמאשרים.',
    'ברשימת המקומות שלא על המפה, נגיעה בשורה מביאה אל המקום: מקום לבדיקה נפתח במפה עם הכרטיס שלו, ומקום בלי מיקום בכרטיס שלו ביום שלו, ו"חזרה" מחזירה לרשימה. והתווית בראש המפה סופרת גם מקומות לבדיקה.',
  ] },
  // 11.91.0 released: split off by shared/whatsnew/close_entry.py with exactly its 13 released lines (darkon/dist/release.json at 70bb51b9b)
  { version: '11.91.0', date: '5.12.2026', items: [
    'מקומות נמצאים על המפה גם כשהם רחוקים מהמלון, לפי הכתובת המלאה או השם עם העיר. ומיקום שהאפליקציה לא בטוחה בו כבר לא מוצג כאילו הוא בטוח: מקום שלא נמצא בוודאות נשאר בלי מיקום, ומיקומים שנמצאו קודם נבדקים פעם אחת מחדש.',
    'מיקומים חסרים נמצאים ברקע בכל הטיולים והזיכרונות; טבעת בסרגל העליון אומרת כמה נותרו.',
    'מקום בלי מיקום, או שהמיקום שלו לבדיקה, מסומן בכרטיס של הטיול ושל הזיכרון, בראש המסך ועל המפה, ורשימה אחת לפי ימים מראה את כולם עם התיקונים: לאשר, לחפש, לבחור על המפה או לשלוח ל-\u2068AI\u2069.',
    'מיקומים ישנים בזיכרונות נבדקים פעם אחת: מה שנמצא במקום אחר מתוקן, עם ביטול, ומה שלא אומת מסומן לבדיקה. ומקום נמצא גם לפי השמות האחרים שלו במפה.',
    'ה-\u2068AI\u2069 כותב עכשיו לכל מקום את המיקום שלו ומאיפה לקח אותו, וגם את שמו בשפה המקומית ושמות אחרים שהוא מוכר בהם. האפליקציה בודקת כל מיקום כזה מול החיפוש, ומה שנמצא רחוק ממנו מסומן לבדיקה - כבר בטיוטה.',
    'מקום מקבל מיקום רק כשבטוח שזה הוא: לא מלון שנושא את שמו, לא סניף אחר של אותה רשת ולא מקום אחר באותו שם. וטיילת או דרך נוף נמצאות עכשיו לפי השם שלהן.',
    'תמונת טיול עם עיר רחוקה לא תוקעת עוד את האפליקציה.',
    'עדכון של ה-\u2068AI\u2069 לטיול שנבנה באפליקציה עובר עכשיו את הבדיקה גם בטיול בלי תאריכים, ומקום שלא ידוע אם צריך להזמין אליו מסומן "לבדוק אם צריך הזמנה".',
    'מקום כללי בתוכנית, או שם שיש לו כמה מקומות, מזוהה לפי שאר המקומות של אותו יום: ה-\u2068AI\u2069 קורא את היום סביבו, והאפליקציה לוקחת את המקום הקרוב ליום ולא מקום באותו שם שרחוק ממנו.',
    'בתכנון, כל יום מראה בסופו את המלון של אותו לילה ("הלילה: ..."), גם יום שעוד אין בו כלום.',
    'בניגון הטיול במפת הזיכרון, הקווים עוברים בדיוק על הקווים של המפה, גם הקשת של טיסה, וקו היום מתחיל להצטייר רק כשהמפה הגיעה אליו.',
    'עדכון הטיול עם \u2068AI\u2069 נמצא עכשיו ישר ב-⋯ של כל טיול, גם של זיכרון, בלי לעבור דרך "שיתוף". וביעד שפותחים בלי טיול - "עדכון עם \u2068AI\u2069" בפס שלמעלה.',
    'ועוד תיקוני תקלות ושיפורים קטנים',
  ] },
  // 11.83.3 released: split off by shared/whatsnew/close_entry.py with exactly its 5 released lines (darkon/dist/release.json at 83bf405c4)
  { version: '11.83.3', date: '2.12.2026', items: [
    'בטיוטה אפשר לזרוק את הטיוטה גם מהכפתור שבראש המסך, בלי לגלול עד הסוף. ובניגון הטיול במפת הזיכרון, מתחת ל"יום N מתוך M" מופיעים רק היום והתאריך, וקו המסלול בולט יותר על המפה.',
    'הצעות התיקון של ה-\u2068AI\u2069 מגיעות עכשיו גם להזמנה, למחיר, לשכבה ולאזור של מקום שקבעתם: בחלון "קובץ התקבל" רואים את שלכם ואת המוצע זה מול זה, ו"לתקן" מחליף את כל השדה.',
    'בדיקת התכנון: מסך התכנון מראה מספר כשיש לילה בלי מלון, נסיעה שלא מגיעה ליעד של המלון, תאריך מחוץ לימי הטיול או יום עמוס מדי, ונגיעה בממצא מובילה לתיקון. מה שבכוונה - "לאשר", והוא יורד מהספירה.',
    'בדפים לחברים, המפה החיה נפתחת עם כל המקומות בתוך המסגרת.',
    'קובץ של האפליקציה שמגיע מקישור או משיתוף נפתח רק אחרי אישור, בחלון שמראה מאיפה הגיע, מה הוא ומה שמו. וגרסה מאוירת של תמונת הטיול שואלת קודם אם להחליף את התמונה.',
  ] },
  { version: '11.81.4', date: '1.12.2026', items: [
    'תמונה לכל טיול: בכרטיס הטיול, גם לפני הנסיעה, מופיעה התמונה של היעד הראשי מוויקיפדיה, עם שם הצלם בתחתית - נגיעה בו מציגה את הפרטים. בעריכת הטיול ← "תמונת שער" אפשר לשים תמונה משלכם ולחזור לאוטומטית. התמונה נשמרת בטלפון ומוצגת גם בלי רשת, וגם זיכרון בלי תמונות מקבל תמונה של היעד.',
    'הדף "על מחתימים דרכון" התחדש: קצר יותר, מראה כבר בהתחלה איך מתכננים עם צ\'אט ה-\u2068AI\u2069 ומה שונה באפליקציה, והתפריט שלמעלה מתקפל כשגוללים למטה וחוזר כשורה דקה עם "תוכן".',
    'בכרטיס של טיול: דגל אחד לכל מדינה, גם כשיש בה כמה יעדים.',
    'חדש במסך המקומות: מיון "לפי ימים" - קודם מה שכבר בתכנון, לפי סדר הימים והשעות, ובסוף מה שעוד לא שובץ. אפשר לבחור אותו במשפך ← מיון, או כברירת מחדל בהגדרות ← התאמה אישית.',
    'טיול שכבר היה? בהוספה שלו - מקובץ או בעורך הטיול - האפליקציה אומרת שהתאריכים עברו ומציעה להכניס אותו ישר לזיכרון, לסגור אותו אחר כך או לתקן את התאריכים.',
    'בטיוטה של טיול: אזהרה כשמלון, נסיעה או שורה בלו״ז הקבוצה נמצאים מחוץ לימי הטיול, עם מה שלא מתאים. אפשר לתקן בשיפור הטיוטה עם \u2068AI\u2069, או אחרי השמירה בעריכת הטיול. "יש טעות בתאריכים" בטיוטה פותח את שיפור הטיוטה, והטיוטה נשארת פתוחה.',
    'גם יעד שאין לו ערך בוויקיפדיה בשמו מקבל עכשיו תמונת שער - של היעד או של מקום מוכר בתוכו.',
  ] },
  { version: '11.77.1', date: '30.11.2026', items: [
    'דף ההמלצות לחברים: המפה החיה נפתחת עכשיו גם מקובץ בטלפון, כמו בסיכום הטיול. איפה שהיא לא נפתחת (למשל בוואטסאפ), תמונת המפה מוצגת עם הסבר.',
    'התקנה קלה יותר: ב-⋮ ← "התקנה כאפליקציה" הוראות בציורים לדפדפן שלכם (כרום, ספארי, סמסונג ועוד) וכפתור לשליחתן למי שנתקע. קישור שנפתח בתוך וואטסאפ או אפליקציה אחרת מציע למעלה "פתיחה בדפדפן", ואחרי ההתקנה חלון אומר איפה האייקון - במסך הבית או במגירת האפליקציות.',
    'הודעה שקופצת למטה אפשר להחליק הצידה כדי להעלים אותה, והביטול נשאר ב-⋮. שינוי סוג המפה, בהיר או כהה, גודל הטקסט ושם המקומות כבר לא מציגים "ביטול" ולא נרשמים ביומן - אותו כפתור מחזיר אותם.',
    '"פתיחה מחדש" של זיכרון הופכת אותו לטיול הפתוח ועוברת אליו, גם כשטיול אחר היה פתוח. "ביטול" בהודעה מחזיר את הטיול לזיכרונות ואת הטיול הקודם.',
    'מהעדכון הבא, נגיעה אחת ב"רענון" בפס "יש גרסה חדשה" מביאה את הגרסה החדשה, והכפתור מראה שהוא עובד. הוראות ההתקנה בסמסונג אינטרנט מתאימות למה שרואים בטלפון (⋮ בסרגל התחתון), והתקנה בנגיעה אחת שלא הושלמה אומרת זאת ומציגה את השלבים.',
    'התקנה שאישרתם ולא הושלמה תוך כמה שניות אומרת זאת ומציגה את השלבים. באייפון ההוראות מתאימות לספארי החדש (≡ בשורת הכתובת ← "שיתוף"), ובהוספה חדשה למסך הבית מופיע האייקון של דרכון.',
    'בסמסונג אינטרנט דרכון מותקן עכשיו כאפליקציה, וההוראות מובילות להתקנה שבתפריט ⋮ ולא לקיצור במסך הבית.',
    'דף חדש מציג את דרכון למי שעוד לא מכיר: ⋮ ← "על מחתימים דרכון" (וגם בהגדרות). שולחים לחברים את הקישור, הוא נפתח בוואטסאפ עם תמונה, ומשם מתקינים.',
    'במפה כפתור ה-＋ כבר לא מסתיר את שורת המקורות שבתחתית המפה, והקישורים שמתחת לגרסה בהגדרות מסודרים שניים בשורה. בהוראות ההתקנה, בדפדפן שלא יודע אם דרכון כבר מותקן, שורה אומרת מאיפה פותחים אותו.',
  ] },
  { version: '11.74.3', date: '28.11.2026', items: [
    'דף ההמלצות לחברים וסיכום הטיול: המפה החיה מוצגת שוב, אפשר להחליף בה סוג מפה ולפתוח אותה במסך מלא.',
    'המלצות קודמות: כל מקום מראה כמה מטיילים אחרים היו בו ואיך דירגו - בלי שמות. כששולחים לחבר טיול שנסגר, אפשר לצרף גם את ההמלצות שלכם.',
    'טיול חדש על בסיס טיול אחר מעתיק עכשיו גם את הנסיעות, הלינות והמקומות של הטיול, וגם מקובץ טיול שחבר שלח: "לבנות ממנו טיול חדש שלי" בטיוטה. בלי הזיכרונות, הדירוגים וההזמנות שלו.',
    'שם המקום כמו על השלט: מלונות ומקומות ששמם בעברית הוא רק תעתיק מוצגים בשם המקומי, וכל השאר בעברית - שם אחד בכל שורה. ב-⋮ ← הגדרות ← "שם המקומות" אפשר לבחור תמיד עברית או תמיד השם המקומי, ובחלון של מקום נגיעה בשם השני מחליפה ביניהם.',
    'יעד גדול: מקומות נמצאים עכשיו ליד המקום שבו אתם באותו יום - המלון של הלילה, האזור, ואם צריך כל היעד או כל המדינה. מקומות שלא נמצאו קודם מחפשים שוב פעם אחת, והודעה אומרת כמה נמצאו.',
    'שמות ברורים לעבודה עם \u2068AI\u2069: "שיפור הטיוטה" לפני האישור, "עדכון הטיול" או "עדכון היעד" אחריו, ובכל חלון דוגמה למה לכתוב.',
    'קובץ של טיול או יעד שכבר בטלפון מעדכן אותו: התוכן החדש נכנס, ומה שעשיתם בטלפון נשאר ("להחליף לגמרי" - רק אם בוחרים). ליד מקומות שלא נמצאו - "לתקן עם \u2068AI\u2069".',
    'המקומות של יעד בלי לפתוח טיול: במסך הטיולים, נגיעה ביעד תחת "יעדים בטלפון" פותחת את המקומות, המפה והמידע הכללי שלו. עורכים ומוסיפים כמו בטיול.',
    'חזור בעיון מלא בזיכרון מחזיר למסך הזיכרון, ובתצוגת יעד - למסך הטיולים.',
    'מחיקה של מקום יעד אומרת באילו טיולים הוא בתוכנית או במועדפים, ומוציאה אותו מכולם. מקום מוסתר נשאר בתוכנית, מסומן "מוסתר".',
    'במסך הטיולים לכל טיול אותו כרטיס, ברשימה אחת "הטיולים שלי": נגיעה בכרטיס פותחת את הטיול, עריכה, שיתוף ו-⋯ תמיד באותו מקום, ו"מחכה לסגירה" מוביל לסגירה. לזיכרון וליעד יש ⋯ משלהם.',
    'מה שה-\u2068AI\u2069 מוצא לא נכון במה שקבעתם בעצמכם (מקום שהוספתם, שם שתיקנתם, מקום שסימנתם "נסגר") כבר לא נזרק: הוא מגיע כהצעה עם הסיבה, ואתם מחליטים - "לתקן" או "להשאיר שלי". הצעה שלא הוחלטה מחכה על המקום וב"כללי".',
    'בסגירת טיול "הבא" ו"הקודם" תמיד בתחתית המסך - לא צריך לגלול עד הסוף כדי להמשיך.',
    'יום פתוח בתוכנית: "רשימה | מפה" לרוחב כל השורה, ו"גובה" בשורה משלו מתחת, עם העלייה והירידה כשהן ידועות.',
    'מסלול ההליכה מציר הזמן כבר לא קופץ הלוך ושוב בין שני מקומות קרובים (למשל משני צדי נהר). כדי לראות את זה בטיול שכבר יובא - לייבא שוב את הקובץ.',
    'הדרכון שלי: עיצוב חדש - נייר, כריכה, דפדוף כמו בספרון, עמוד פרטים ועמוד לחותמת הבאה.',
    'מספרים ושעות בטווח (כמו "\u20663–5\u2069 דקות" או "\u206610:00–12:00\u2069") נקראים עכשיו נכון, משמאל לימין, וחלונות ומסכים נפתחים שוב בתנועה קצרה.',
    'מקורות המפה בשורה דקה אחת בתחתית כל מפה, במקום הגוש שכיסה חלק ממנה. נגיעה בשורה מציגה את כל המקורות והקישורים.',
    'הדפים שאתם שולחים - סיכום הטיול וההמלצות לחברים - נראים עכשיו כמו האפליקציה: אותם צבעים, כרטיסים וסמלים, בהיר או כהה לפי הטלפון. המפה החיה בהם נפתחת גם מקובץ שהגיע במייל.',
    'מקום שכבר יש לכם מזוהה גם בשמו השני: "Cerro Santa Lucía" מציע את "גבעת סנטה לוסיה", גם ב"מה יש כאן" ובקובץ שחזר מ-\u2068AI\u2069. מסלול הליכה מציר הזמן מגיע עד הסוף - לייבא שוב את הקובץ.',
  ] },
  // 11.63.0 released: split off by shared/whatsnew/close_entry.py with exactly its 1 released lines (darkon/dist/release.json at b66ac31b6)
  { version: '11.63.0', date: '25.11.2026', items: [
    'האפליקציה פתוחה בשני חלונות? חלון ישן כבר לא מחזיר דברים שמחקתם או שיניתם בחלון השני - הוא מתרענן לבד.',
  ] },
  // 11.60.0 released: split off by shared/whatsnew/close_entry.py with exactly its 31 released lines (darkon/dist/release.json at 2327b79c8)
  { version: '11.60.0', date: '25.11.2026', items: [
    'הלוויין עובד לכולם דרך המפתח של האפליקציה (מפתח Esri משלכם עדיין אפשרי); מקום מציר הזמן ליד הבית או מקום קבוע מוצע בלי שם ולא נשלח לחיפוש - גם אחרי שמוסיפים אותו לטיול ונותנים לו שם; הגופנים נטענים מהאפליקציה עצמה. דף "תנאי שימוש ופרטיות" עודכן בהתאם (גרסה 1.13).',
    'המסלול מציר הזמן נקי יותר: הליכה בקו מלא, נסיעות בקו מקווקו, בלי קפיצות - ואפשר להסתיר אותו בסינון של מפת הזיכרון ובתמונת הטיול.',
    'בזיכרון של טיול מסלול: ק״מ בנסיעות בתוך הטיול, בלי הדרך מהבית ובחזרה - טיסות, רכבות, אוטובוסים ורכב - עם פירוק בלחיצה. אפשר להוסיף אותו גם לתמונת הטיול.',
    'התקנת הסקיל עודכנה, כולל \u2068ChatGPT\u2069, \u2068Gemini\u2069 ו-\u2068Copilot\u2069, והאפליקציה מזכירה כשיש הוראות חדשות ל-\u2068AI\u2069.',
    'גובה לאורך הדרך: ביום עם הליכה או נסיעה, בכרטיס של נסיעה ברכב ובימים של הזיכרון - נגיעה ב"גובה" מראה מפה וגרף עם העליות, הירידות והקטע התלול, ואצבע על הגרף מזיזה נקודה על המפה. הגבהים נשמרים, ואחרי הפעם הראשונה הם זמינים גם בלי רשת.',
    'תמונות במפת הזיכרון: תמונה של רגע שיא מופיעה במפה במקום שלו, וגם במפה של הסיכום לחברים. "תמונות" בסינון המפה מכבה אותן.',
    'לנגן את הטיול: במפת הזיכרון, יום אחרי יום - המסלול מצטייר והמקומות נדלקים, עם עצירה, קפיצה ליום ומהירות.',
    'מפה בעברית: סוג מפה חדש עם שמות בעברית איפה שיש להם שם בעברית, בהיר או כהה, וגם בלי רשת באזורים שהורדו; ובמצב כהה גם "מפה" הרגילה מתכהה (אפשר להשאיר אותה בהירה בהגדרות).',
    'התבליט במפה מצויר עכשיו בטלפון מנתוני גובה פתוחים: חד יותר בהרים, נראה טוב גם במצב כהה, ולא צריך בשבילו מפתח של Esri.',
    'כרטיסים ושאלות מסודרים יותר בטלפון: פעולה ראשית אחת לרוחב השורה, והשאר כטקסט שקט מתחתיה, בחלקים שווים.',
    'בסגירת הטיול, ב"איפה היינו": המתג על כל השורה, ו"היינו בהכל" מתחת לחצי של "עוד לא סומנו".',
    'תלת־ממד: בוחרים "תלת־ממד" בתפריט סוגי המפה (במפה, במפה של יום ובמפת הזיכרון) והמפה נפתחת במסך מלא - ההרים, העמקים והבניינים בנפח, עם המקומות והמסלול של הטיול. צריך רשת, ובפעם הראשונה מוסבר כמה זה עולה.',
    'במפות לשימוש בלי רשת: נגיעה בכביש ברשימה מראה אותו על המפה, ונגיעה בכביש על המפה מדליקה את השורה שלו ברשימה.',
    'תנאי השימוש והפרטיות וטקסט הרישיונות נפתחים עכשיו בתוך האפליקציה, בגודל הטקסט ובתצוגה שלה, וחזור מחזיר בדיוק למקום שממנו נפתחו.',
    'המתנה לשירות נראית עכשיו אותו דבר בכל מקום, ובהורדת מפות רואים כמה נשאר.',
    'אחסון במכשיר בהגדרות: כמה תופס כל דבר ומה אפשר לפנות; אריחי המפה תופסים הרבה פחות.',
    'עדכון של מפות בלי רשת מפנה מהטלפון אזורים שהוצאו - השורה למעלה אומרת כמה יתפנה, ושום דבר לא נמחק לפני "עדכון מפות".',
    'לאורך הדרך: מה שווה עצירה לאורך נסיעה ברכב, לפי סדר הדרך - ומה שמוסיפים נעשה עצירה של הנסיעה.',
    'מדינות שביקרנו: מפת עולם של כל הטיולים שנסגרו, ואפשר להוסיף מדינות מלפני האפליקציה. נכנסים מ-⋮ או מ"זיכרונות" במסך הטיולים.',
    'מפות בלי רשת: מסמנים אזור במסגרת על המפה, ומשנים גודל ומקום של כל אזור - שורת הגודל אומרת כמה מקום הוא לוקח.',
    'מילון הישרדות: עשר מילים בשפת היעד ועוד כמה מקומיות, איך אומרים ואיך כותבים - ונגיעה במילה מראה אותה בגדול.',
    'הדרכון שלי: כל טיול שנסגר מחתים את הדרכון - חותמת לכל יעד. נפתח מ"זיכרונות" במסך הטיולים.',
    'מה במרחק הליכה: שלוש טבעות של 10, 20 ו-30 דקות הליכה מכל נקודה במפה, וכמה מהמקומות שלך בתוכן - אפשר להשוות עד שלוש נקודות.',
    'מדינות שביקרנו: אפשר לעבור לגלובוס ולסובב אותו באצבע, ונגיעה במדינה ברשימה מראה איפה היא.',
    'קרדיטים ורישיונות מעודכנים: כל ספק במפות עם הקישור שלו, הגבהים עם Copernicus, טבעות ההליכה עם "לתקן את המפה", ובתמונת הטיול גם הכתובת של הרישיון של כל תמונה. "מקורות ורישיונות" ודף "תנאי שימוש ופרטיות" (גרסה 1.13) עודכנו - הדף אומר גם מה נשלח בחיפוש "לאורך הדרך", וחלון הדיווח אומר מה קורה בלי פרטי קשר ואיפה הזכויות שלכם. תמונת טיול מאוירת מקבלת את הקרדיטים מהאפליקציה עצמה, ותמונה שהפכה לציור מסומנת "בעיבוד". ובהגדרות, ליד התנאים: "הצהרת נגישות" - מה נעשה, מה עוד לא נגיש ואיך פונים.',
    'מה יוצא בקבצים ובדפים: תמונה שמגיעה בקובץ נשמרת בלי פרטי המיקום והמכשיר שבה; בדף לחברים כל תמונה רק בחיתוך שרואים, ובלי "התמונות" אין בו תמונות בכלל (ובהמלצות לחברים התמונות נכנסות רק כשבוחרים אותן); בקובץ טיול לחבר, הדירוגים של מי שטייל איתכם נכנסים רק כשמסמנים אותם, וכל חלק אומר אילו מילים והערות יש בו.',
    'מידע שכדאי לוודא: בסעיפי הבטיחות והחירום ונציגות ישראל ב"כללי" שורה שמזכירה לוודא באתר רשמי מספרים וטלפונים; ובחיפוש "לאורך הדרך", כששירות מבקש להמתין רואים כמה זמן נשאר, ואחרי שתי דקות מוצג מה שנמצא עם הקטעים שחסרים.',
    'תיקוני תצוגה: שדות שעה ותאריך שלא נחתכים, "ביקרנו ב…" ו"הדרכון שלי" יחד בראש "זיכרונות", הסינון של מפת הזיכרון מעל המפה, וגרף הגובה קריא עד הקצה.',
    'בתלת־ממד המצפן מסובב את המפה לצפון למעלה וההטיה נשארת; מפה שלא נטענה כשלא הייתה קליטה נטענת לבד כשהקליטה חוזרת; והכותרת של כל יום בתוכנית אומרת את שם העיר.',
    'מקומות שהוספתם ושלחתם ל-\u2068AI\u2069 להשלמה חוזרים פעם אחת - שלכם, עם הפרטים שהוא השלים. מקומות שכבר הוכפלו כך מאוחדים פעם אחת כשהגרסה נפתחת, עם ביטול.',
    'ב"כללי" אין יותר "לא רלוונטי ליעד הזה": ה-\u2068AI\u2069 כותב כל סעיף חסר, גם בשורה קצרה כשאין מה לומר, והשורה "חסר מידע" נעלמת.',
  ] },
  // 11.15.1: the first entry (a first user since 15.11.2026) - the update from the released 11.13.0: 11.14.0, 11.15.0 and 11.15.1 together;
  // 11.16.0 (phone-round-1-followups) joins the same release: the entry moves to it, and gains no line - its changes (a number on a very
  // light layer colour, an unnamed Timeline offer, one status line at 320, obsolete country codes) are in "small fixes" or unseen
  // 11.17.0 (night chain step 2: review-11.16.0-followups + content-may-be-wrong) joins the same release: the entry moves to it and gains one
  // line, the notes that content may be wrong; the country table and the unnamed place's stored name are unseen
  // 11.18.0 (night chain step 3: timeline-offers + place-hide-delete) joins the same release: the entry moves to it and gains two lines
  // 11.19.0 (night chain step 4: trip-travel-days + small-fixes 21) joins the same release: the entry moves to it and gains two lines
  // 11.20.0 (night chain step 5: place-search-upgrade) joins the same release: the entry moves to it and gains one line
  // 11.21.0 (review-night-chain-followups) joins the same release: the entry moves to it; the search line says the way out at the end of every
  // list and the form kept across Google Maps; Israel's polygon, the one "from Claude" test and the last day's suggestion are unseen
  // 11.21.1 (form-keep-everywhere) joins the same release: the entry moves to it and gains no line - the search line already says "the same
  // form as you left it"; every form now does so, a stale form is gone, the Claude copy's quieter row and the polygon's border are unseen
  // 11.21.2 (test-address) joins the same release: the entry moves to it and gains no line - the test marks are seen only on the test app
  // 11.21.3 (form-keep-context) joins the same release: the entry moves to it and gains no line - the search line already says "the same
  // form as you left it", now true for a new place's day and suggestions too; the polygon's Jordan Valley points are unseen
  // 11.21.4 (backup-ids) joins the same release: the entry moves to it and gains one line - a backup with a destination named in Hebrew
  // (or a picture point named in letters with spaces) was refused by 11.13.0 and now always restores
  // 11.21.5 (time-zone-cache) joins the same release: the entry moves to it and gains one line - the plan draws about four times faster
  // (a day with a travel no longer builds thousands of time-zone formatters per redraw; on a phone it could freeze and close the app)
  // 11.21.6 (phone-round-2-fixes) joins the same release: the entry moves to it and gains one line - a Google link with a name and an
  // address but no point (Google's share links now) finds the place; the badge, the closing's dates and the stored keys are unseen
  // 11.21.7 (phone-round-2b-fixes P2, P3; P1 went to a spec chat): a new entry - 11.21.6 was released; the closing's dates and the
  // offline areas of two hotels in one region are things a user meets. The 11.21.6 line on Google links stays (history); not claimed here
  // 11.22.0 (place-gid-1, chain step 1) joins the same release: the entry moves to it and gains four lines - a place linked to Google Maps
  // (the exact opening, relink and unlink), a share of a place already in the trip, a Google link with no point (decisions 2026-11-18 ·
  // Review of the 11.21.7 summary, Q3: never that it finds the point), the Timeline import by Google's id; the one-time move of ids out of
  // links, the file door and a file's place that is already on the phone ("כבר קיים" in the draft) are unseen or self-explaining
  // 11.23.0 (place-gid-2, chain step 2) joins it too: the entry moves to it and gains one line - places from anywhere are linked in the
  // background; the server, the monthly pause and the re-checks are unseen
  // 11.23.1 (gid-fixes-jordan, night chain 19.11 step 2) joins it too: the entry moves to it and gains no line; the Timeline line drops
  // "ומקום שזוהה לפי המרחק נשמר מקושר" (decisions 2026-11-18 · Review of the 11.22.0 summary, Q1 - a place matched by distance no longer
  // takes the visit's id); a directions link, the day's pause, a destination's update moving a place, Israel's polygon and the plan's
  // first opening after a share are unseen
  // 11.23.2 (phone-round-2b-fixes P4-P14, night chain 19.11 step 3) joins it too: the entry moves to it; the offline-maps line gains the
  // hotel's name (P5); four lines - "איך היה" (P4), every hidden place counted (P7), a travel end's proposal (P11), the route kept (P13) -
  // and one "ועוד" line for the small ones (P9, P12, P10, P8, P14); the underline (P6) is unseen
  // 11.24.0 (small-ui-set, night chain 19.11 step 4; kind y) joins it too: the entry moves to it and gains four lines - the opening screen
  // on a trip day (A), the trip editor's "כולו בדרך" rows (B), "זיכרונות" as a grid (C), the trip picture's map area (D)
  // 11.25.0 (picker-rule, night chain 19.11 step 5; kind y) joins it too: the entry moves to it and gains one line - filters apply at
  // once with no "סיום", a choice that changes the plan or fills a field is kept on "✓ סיום" (replaces nothing: 11.21.6's line was released)
  // 11.26.0 (closing-where, night chain 19.11 step 6; kind y) joins it too: the entry moves to it and gains one line - the closing's "where we
  // were": one mark on every row, "עוד לא סומנו" | "הכל", the Timeline's offers as rows, another place from the search, resuming at the last step
  // 11.27.0 (closed-day-drop, night chain 19.11 step 7; kind y) joins it too: the entry moves to it and gains one line - a plan card dragged
  // onto a closed day: released on its head it moves there, held a moment the day opens
  // 11.28.0 (area-search, night chain 19.11 step 8; kind y) joins it too: the entry moves to it and gains one line - the destination's centre
  // and the picture's city search areas, each row with its kind and country, a pick fills the empty country and name, "לחפש גם מקומות"
  // 11.28.1 (sched-draft-all; kind z) joins it too: the entry moves to it and gains no line - 11.25.0's line says the scheduling window is kept
  // on "✓ סיום" and now names all of it: days, parts of the day, times, a row's ✕ and another time in the same day
  // 11.28.2 (area-search-he; kind z) joins it too: the entry moves to it and gains one line - an area typed in Hebrew is found through
  // Wikidata's English name, the English hint when nothing is found, and a Google link with a name only searched in the trip's area first
  // 11.29.0 (launch-fast; kind y) joins it too: the entry moves to it and gains one line, first - the app opens from the copy on the phone
  // (also with no signal) on the app's blue launch screen; a new version through the bar or at the next opening. Leaflet's later load is unseen
  // 11.29.1 (sw-bar-quiet; kind z) joins it too: the entry moves to it and gains one line, second (after the opening's) - the bar shows only
  // when the open page is older than the waiting version; the status bar always blue and the install that keeps the saved page are unseen
  // 11.30.0 (wx-one-place; kind y) joins it too: the entry moves to it and gains one line, third (after the bar's) - "מזג אוויר ולבוש" in one
  // place: Claude's words on the climate and what to wear under each destination's months, by the trip's season, sunrise and sunset in every day;
  // "רענון" that always reloads (item 7) is unseen
  // 11.31.0 (photo-frame; kind y) joins it too: the entry moves to it and gains one line, fourth (after the weather's) - each photo's framing,
  // from "מסגור" in the full view; a near day's sunrise and sunset with no forecast (item 7) and the instructions' season names (item 8) are unseen
  // 11.32.0 (place-find; kind y) joins it too: the entry moves to it and gains one line, fifth (after the framing's) - a Google link with no
  // point finds the place by its name in the address's city, never a street's point; the editor's "where" apart from Google's link. The
  // Hebrew search abroad through Wikidata, the place that comes again at the same point (G67) and back after a share (G68) are in the line
  // or unseen
  // 11.33.0 (text-size; kind y) joins it too: the entry moves to it and gains one line, sixth (after the place's) - settings › "גודל טקסט":
  // like the phone (the default, snapped to the five sizes) or a fixed size; the icons, buttons and rows grow with the text
  // 11.34.0 (phone-round-3-fixes; kind y) joins it too: the entry moves to it and gains one line, after the closed day's drag - a line of the
  // group's schedule moves to another day like any card; the other fixes of phone round 3 (the file picker, closing on the last day, the
  // friends' page map line, a refused drop over a closed day, the memories' grid, the report's row, the bottom bar, the switch row, the
  // mark's halves, "היינו בהכל") are fixes, in the lines already there or unseen
  // 11.35.0 (size-fixes; kind y) joins it too: the entry moves to it and gains one line, after the text size's - a place search puts a
  // transit stop named for a place below the place itself; the large sizes' fixes (the map's measuring ways, the way lines' icon and distance,
  // the night's tag, the touch sizes at "קטן") are in the text size's line ("nothing cut") and unseen; the guide's trim is unseen
  // 11.35.1 (size-fixes-2; kind z) joins it too: the entry moves to it and gains no line - every mirrored icon beside text tied to its word
  // (the measuring's walk estimate, the flight countdown, a place's or a program item's icon beside its name) is in the text size's line
  // ("nothing cut") and unseen
  // 11.36.0 (back-exit; kind y) joins it too: the entry moves to it and gains two lines, after the opening screen's - back on a main screen
  // asks for a second press (settings › "יציאה מהאפליקציה"), and a pull down no longer reloads; a trip loaded from a file opening at the
  // top of its screen with the bottom bar is in "ועוד"
  // 11.36.1 (value-no-cut; kind z) joins it too: the entry moves to it and gains no line - a measured value never cut by "…" (the map's
  // measuring title wraps) and a " · " never opening a line are in the text size's line ("nothing cut") and unseen
  // 11.37.0 (phone-round-4-fixes; kind y) joins it too: the entry moves to it and changes one line - the area pick's line says a new pick
  // replaces what an earlier pick filled (P3); the rest is fixes (a memory offers no closing, a day's program places on the filtered map, a
  // report kept without its photo, the tour's whole mark on the bottom bar) or unseen
  // 11.37.1 (back-exit-fix; kind z) joins it too: the entry moves to it and gains no line - the back line already says what happens; no
  // scroll jump at the first back, a confirmation dialog closed by back on its own, and "ביטול" kept under the exit message make it true
  // 11.38.0 (value-tie-source; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - a distance and a length of
  // time read the same on every screen (one format each: the timeline's "2.5 שע׳" is "2:15 ש׳"), never parted from their unit at a line's end
  // 11.38.1 (code-seams; kind z) joins it too: the entry moves to it and gains no line - parts of the source split at their seams, nothing seen
  // 11.38.2 (privacy-server; kind z) joins it too: the entry moves to it and gains no line - the server functions limited and checked
  // (their new addresses), the map library with its integrity hash, invented test data: nothing a user sees changed
  // 11.39.0 (legal-page; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - the terms and privacy page and
  // "מקורות ורישיונות" under the version in settings, and the page's link in the report window; the copyright line's name is unseen
  // 11.40.0 (legal-credits; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - the Commons photos' author and
  // licence in the trip picture and what is sent of it, Wikipedia's text with its source and licence in the friends' pages, their live map from
  // OpenFreeMap and its buttons' icons back; the registry's terms, the map credits' printed address and Open-Meteo's credit are small and in passing
  // 11.41.0 (legal-server; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - the satellite and relief maps for everyone
  // through the app's own key, offers near home not sent for a name, the fonts from the app itself, and the terms page's update (version 1.2;
  // decisions 2026-11-21 · Review of the legal-page summary, Q2: a page change is named in "מה חדש"); the shared queue on the server, Google's id
  // found inside a box and a Wikipedia photo held back until its credit arrives are unseen or in the lines already there
  // 11.41.1 (phone-round-4b-fixes P1; kind z) joins it too: the entry moves to it and gains no line - a share whose short link the server
  // could not open is found by the name in the share's text, and the share opens sooner; the Google line already says a place from a link
  // with no point is found by its name
  // 11.41.2 (legal-server-fixes; kind z) joins it too: the entry moves to it and gains no line - the 11.41.0 line now says a place near home
  // is not sent for a search also once it is added and named, and the page's version 1.4 (decisions 2026-11-21 · Review of the legal-server
  // summary, Q1: the page's change named in "מה חדש"); the queue's time limit, the edge's wait and the fonts' precache are unseen
  // 11.42.0 (booking-price; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - booking and price chosen from a
  // list, an entry price with the month it was checked (decisions 2026-11-20 · Booking and price as structured fields, Q4 addition 3: the
  // conversion is silent, one line in "מה חדש" only); the hotel's price per night or for the stay is in the same line's words
  // 11.43.0 (info-complete; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - the General screen's row for
  // missing general info, sent to Claude, which also checks the existing info with approval; "not relevant" from its ⋮; the season follows
  // the tapped month (work.md info-complete item 5: one line)
  // 11.44.0 (any-ai; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - work with any AI chat, tested with
  // Claude (work.md any-ai item 5); the entry's own words for the assistant become "AI" (decisions 2026-11-20 · any AI assistant, Q1)
  // 11.44.1 (price-level-note; kind z) joins it too: the entry moves to it and gains no line - a price level with one word in parentheses
  // read as that level, a price note with a digit whole on the card, layout gaps at 320 wide; the 11.42.0 line's words still hold
  // 11.45.0 (kit-fixes; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - a place's local name under its
  // name, found by the search, with its field in the editor (work.md kit-fixes item 10: one line; the rest - the AI instructions 3.8.0, a
  // program line naming a destination place, a price range read as one level - is silent or in the lines already there)
  // 11.46.0 (phone-round-4c-fixes; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - a share from Google Maps
  // opens "מקום חדש" at once and says what it is doing until the point fills (P3); back on a main screen, "כמו בטלפון" while the app is
  // open, a quiet place in a destination, "חלקי היום" at ענק and a price word with "ו" are fixes of what the lines already promise (silent)
  // 11.47.0 (off-map-areas; kind y) joins it too: the entry moves to it and gains one line, before "ועוד" - the offline maps' map: each area
  // its number on its row and on its pin, a row tap shows its area, a pin tap zooms in, "כל האזורים" back (work.md off-map-areas item 4)
  { version: '11.47.0', date: '23.11.2026', items: [
    'האפליקציה נפתחת מהר יותר, גם בלי קליטה: מהעותק שבטלפון, על מסך פתיחה בכחול של האפליקציה. גרסה חדשה מגיעה ב"יש גרסה חדשה · רענון" או בפתיחה הבאה.',
    'הפס "יש גרסה חדשה" מופיע רק כשבאמת מחכה גרסה חדשה יותר מזו שפתוחה - ולא אחרי כל עדכון.',
    'מזג האוויר והלבוש במקום אחד, ב"כללי": מתחת לחודשים של כל יעד - מה ללבוש ומה לארוז בעונה של הטיול (שאר העונות מקופלות), וזריחה ושקיעה בכל יום בטיול.',
    'אפשר לבחור איך כל תמונה ממוסגרת: בתמונה במסך מלא, "מסגור" - מזיזים ומגדילים פעם אחת, וכל מקום שמראה אותה (הרשת, תמונת השער, העיגול בתמונת הטיול, תמונת המלון) חותך את הצורה שלו סביב מה שבחרתם.',
    'מקום מגוגל מפות בלי מיקום נמצא לפי השם שלו בעיר של הכתובת - הסניף ברחוב הנכון, עם "נמצא במפה … כדאי לוודא על המפה"; כשלא נמצא, המפה נפתחת על הרחוב ובוחרים בה (לעולם לא נקודה של רחוב). בעריכת מקום, "מיקום" הוא רק איפה המקום, ו"פתיחה בגוגל מפות" עבר ל"פרטים". חיפוש בעברית בחו"ל מוצא יותר מקומות.',
    'אפשר לבחור גודל טקסט: הגדרות › גודל טקסט. "כמו בטלפון" (ברירת המחדל) הולך לפי גודל הגופן של הטלפון, או אחד מחמישה גדלים קבועים, מ"קטן" עד "ענק" - והאייקונים, הכפתורים והשורות גדלים עם הטקסט.',
    'בחיפוש מקום, תחנה שנקראת על שם של מקום (כמו תחנת אוטובוס "אצטדיון סמי עופר") מופיעה אחרי המקום עצמו - חוץ מכשמחפשים תחנה.',
    'ב"מרכז המפה" של יעד מחפשים אזור - עיר, אי, אגם, פארק לאומי או רכס הרים - בכל העולם, וכל תוצאה אומרת מה היא ובאיזו מדינה. הבחירה ממלאת את המדינה (ואיתה מטבע ושעון) ואת השם, ובחירה חדשה מחליפה מה שבחירה קודמת מילאה - מה שבחרתם או כתבתם בעצמכם נשאר. כך גם "עיר שעברנו בה" בתמונת הטיול, ו"לחפש גם מקומות" מחפש את הכל.',
    'חיפוש אזור בעברית מוצא גם אזורים שאין להם שם עברי במפה, כמו כרתים או טוסקנה. כשלא נמצא כלום, מוצעת כתיבה של השם באנגלית. קישור מגוגל שיש בו רק שם המקום מחפש קודם באזור הטיול.',
    'בתכנון, כרטיס שגוררים אל יום סגור: משחררים על השורה של היום והוא עובר אליו, לאותו חלק ביום - או מחזיקים רגע, היום נפתח וממשיכים לגרור לתוכו.',
    'שורה מהלו״ז של הקבוצה עוברת ליום אחר כמו כל כרטיס - בגרירה, גם ליום סגור. בחלון שלה כתוב מאיזה יום הוזזה, ו"חזרה למקור" מחזירה אותה ליום ולשעה שלה.',
    'בסגירת טיול, ב"איפה היינו": סימון אחד לכל מקום (✓ היינו | לא הגענו), "עוד לא סומנו" או "הכל" כדי לתקן, הצעות מציר הזמן מסומנות באותה שורה, "＋ עוד מקום שהיינו בו" מוצא גם מקום שלא היה בטיול - והסגירה נפתחת בשלב שבו עצרתם.',
    'סינון (ימים, יעדים, מקורות) חל מיד, בלי "סיום". שיבוץ מקום לימים - ימים, חלק ביום, שעה, ✕ בשורה ו"עוד פעם ביום הזה" - ו"לבחור ימים" ל-\u2068AI\u2069 נשמרים רק ב"✓ סיום" - כפעולה אחת שמבטלים בבת אחת - וסגירה בלי "סיום" לא משנה כלום.',
    'בימי הטיול האפליקציה נפתחת בתכנון של היום. מי שמעדיף את המקומות של היום בוחר את זה בהגדרות › מסך הפתיחה.',
    'חזור במסך ראשי לא יוצא מיד מהאפליקציה: מופיעה הודעה, ולחיצה נוספת על חזור יוצאת. מי שמעדיף לצאת בלחיצה אחת בוחר את זה בהגדרות › יציאה מהאפליקציה.',
    'משיכה למטה בראש המסך כבר לא מרעננת את האפליקציה.',
    'בעורך הטיול, מתחת לתאריכים, שתי שורות "… כולו בדרך" ליום הראשון ולאחרון, ולכל אחת הסבר משלה.',
    '"זיכרונות" במסך הטיולים: רשת שממלאת את השורה, עד שתי שורות, ו"כל הזיכרונות" פותח את כולם.',
    'המפה בתמונת הטיול מכסה את כל המקומות שהייתם בהם, עם שוליים, ולא מתקרבת יותר מגודל של שכונה.',
    'מקום שהגיע מקישור של גוגל מפות מקושר למקום עצמו בגוגל: "Maps" בחלון המקום פותח בדיוק אותו, ובעריכת המקום אפשר לקשר מחדש או לבטל את הקישור.',
    'גם מקומות מה-\u2068AI\u2069, מהחיפוש או מבחירה על המפה מתקשרים לגוגל מפות לבד, ברקע, כשיש רשת - כשגוגל מכירה מקום באותה נקודה.',
    'שיתוף מגוגל מפות של מקום שכבר ברשימה פותח את החלון שלו, ולא "מקום חדש".',
    'קישור מגוגל שאין בו מיקום שומר את שם המקום ומבקש לבחור אותו על המפה.',
    'ייבוא ציר הזמן של גוגל מזהה מקום מקושר גם כשהוא גדול או צפוף בין מקומות אחרים.',
    'בחלון התאריכים של טיול שהתקיים, היום האחרון לא נקבע אחרי היום - גם כשהטיול תוכנן ליותר ימים.',
    'ב"מפות לשימוש בלי רשת", אזור של מלון נקרא בשם המלון (ושם האזור מתחתיו), ו-✕ עליו מוציא רק אותו - גם כשיש עוד מלון באותו אזור.',
    'בסגירת טיול, "איך היה" מציג כל מקום שסומן "היינו" - גם כשחוזרים אחורה ומסמנים עוד.',
    'כל מקום מוסתר נספר ב"מוסתרים" בסוף רשימת המקומות, מכל יעד ומכל סוג.',
    'הצעת מיקום לקצה של נסיעה מגיעה רק מקרבת היעד, ולטיסה קודם שדה תעופה. כשאין התאמה טובה - "חסר מיקום".',
    '"כל המסלול" נשמר כמו כל בחירת ימים כשעוברים למסך אחר וחוזרים למפה.',
    'מרחק וזמן נכתבים באותה צורה בכל מסך - בתכנון, במפה, בציר הזמן ובזיכרון (למשל "1.2 ק״מ", "2:15 ש׳") - ומספר לא נפרד מהיחידה שלו בסוף שורה.',
    'בהגדרות, מתחת לגרסה: "תנאי שימוש ופרטיות" - מה האפליקציה שולחת ולאן, ומה היא לא אוספת - ו"מקורות ורישיונות" של השירותים, המפות, הגופנים והאייקונים. הקישור לדף מופיע גם בחלון הדיווח.',
    'תמונה מוויקיפדיה בתמונת הטיול נושאת את שם הצלם והרישיון שלה - גם כשהתמונה נשלחת או מודפסת - וטקסט מוויקיפדיה בדפים לחברים את המקור והרישיון. בדפים לחברים המפה החיה מגיעה מ-OpenFreeMap, והכפתורים שלה מופיעים שוב.',
    'הלוויין והמפה עם התבליט עובדים לכולם דרך המפתח של האפליקציה (מפתח Esri משלכם עדיין אפשרי); מקום מציר הזמן ליד הבית או מקום קבוע מוצע בלי שם ולא נשלח לחיפוש - גם אחרי שמוסיפים אותו לטיול ונותנים לו שם; הגופנים נטענים מהאפליקציה עצמה. דף "תנאי שימוש ופרטיות" עודכן בהתאם (גרסה 1.4).',
    'הזמנה ומחיר נבחרים מרשימה: האם צריך להזמין (לא ידוע, לא צריך, מומלץ, חובה) עם הערה איך ומתי, ומחיר כ"$$\u00a0· בינוני", חינם או סכום - ומחיר כניסה מופיע עם החודש שבו נבדק. במלון - המחיר ששילמתם, ללילה או לכל השהות.',
    'ב"כללי", כשחסר מידע ביעד (למשל שפה או נציגות ישראל, או מזג אוויר בלי עונות) מופיעה מתחת למידע שורה של ה-\u2068AI\u2069: נגיעה שולחת את היעד להשלמה, וה-\u2068AI\u2069 גם בודק שהמידע הקיים עדיין נכון ומבקש אישור לכל שינוי. סעיף שלא רלוונטי ליעד מסמנים ב-⋮ של השורה. במזג האוויר, נגיעה בחודש פותחת את העונה שלו.',
    'אפשר לעבוד עם כל צ\'אט \u2068AI\u2069: האפליקציה כותבת "\u2068AI\u2069" במקום שם של צ\'אט אחד, ובמדריך פרק "עבודה עם \u2068AI\u2069". האפליקציה נבדקה עם קלוד ועובדת איתו הכי טוב.',
    'למקום יכול להיות שם מקומי - כמו בשלטים ובגוגל מפות - מתחת לשם בחלון המקום; החיפוש מוצא את המקום גם לפיו, ובעריכת מקום יש לו שדה "שם מקומי".',
    'שיתוף מגוגל מפות פותח את "מקום חדש" מיד, עם שם המקום, ופס מתקדם אומר מה קורה עכשיו - "קוראים את הקישור…", "מחפשים את המקום…" - עד שהמיקום מתמלא והמפה מתמקדת בו.',
    'מפות לשימוש בלי רשת: כל אזור מסומן במספר - בשורה שלו וגם על המפה - ונגיעה בשורה מראה אותו על המפה; נגיעה במספר על המפה מתקרבת לאזור, ו"כל האזורים" מחזיר את כולם.',
    'ועוד: טיול שנטען מקובץ נפתח בראש המסך עם הסרגל שלמטה, "חסר מיקום" ב"כללי" פותח את עריכת הנסיעה, ✕ סוגר את הכרטיס במפת המסלול, המרת המטבע נקראת בסדר הנכון, דיווח שנשלח ברקע אומר את זה, ותמונות לרוחב ולאורך באותו גודל.'
  ] },
  { version: '11.21.6', date: '17.11.2026', items: [
    'חלון שנפתח מתוך חלון נפתח באותו חלון, עם חץ חזרה בראש הכותרת: החץ והחזרה של הטלפון חוזרים צעד אחד, ומשיכה למטה סוגרת את הכל.',
    'עורך עולה מלמטה מעל החלון שממנו נפתח, ורשימת בחירה (מדינה, שכבה, יום) עולה מעל העורך - מה שמתחת לא זז. בחירה של כמה ערכים נגמרת ב"✓ סיום".',
    'שינוי שלא נשמר לא הולך לאיבוד: לפני מעבר ללשונית אחרת, לטיול אחר או לקובץ שנפתח באפליקציה - שואלים אם לשמור.',
    'גרירה בתוכנית היום: החלק ביום שיקבל את המקום נדלק, וסימן הנחיתה נשאר גלוי מעל האצבע.',
    'שיתוף של קובץ טיול פותח את רשימת האפליקציות לשליחה (במקום להוריד אותו), ופתיחת קובץ מראה "קורא את הקובץ…".',
    'בחירת מדינה ליעד ממלאת לבד את המטבע והשעון שלו.',
    'בלי רשת, תחזית מזג האוויר אומרת מאיזו שעה היא. המפה הקטנה זזה ומתקרבת בשתי אצבעות בלי קפיצות.',
    'קלוד ושירותי המפות יכולים לטעות: טיוטה מקלוד, חלונות קלוד ותוצאה שנבחרה בחיפוש מזכירים לבדוק, ובמדריך פרק חדש - "מידע שכדאי לבדוק".',
    'כל מקום אפשר גם להסתיר וגם למחוק: הסתרה עם סיבה (חוזר מהמוסתרים), מחיקה לסל - ועדכון של היעד לא מחזיר מקום שנמחק.',
    'ציר הזמן של גוגל: שדה התעופה מזוהה כמקום של הטיול, ואין הצעות מלפני היציאה מהבית, מאחרי הנחיתה בחזרה או מישראל בטיול לחו״ל.',
    'בעורך הטיול, "ימים שכולם בדרך": יום ראשון או אחרון שכולו טיסה או נסיעה נשאר כמו שבחרתם, ונסיעה שמתאימה רק מציעה. ובמקום "מי טס" - "מי נוסע".',
    'לשכבת האוכל סמל חדש: סכין ומזלג.',
    'חיפוש מקום טוב יותר: עד 20 תוצאות באזור היעד (ועוד בלחיצה) ושמות בעברית כשיש במפה. בסוף כל רשימה - "לחפש בגוגל מפות" או "לבחור על המפה", ושיתוף מגוגל מפות חוזר לדרכון, לאותו טופס כמו שהשארתם אותו.',
    'כל גיבוי שהאפליקציה עשתה נפתח בשחזור - גם כשיש בו יעד חדש בשם בעברית.',
    'התוכנית נפתחת ומתעדכנת מהר יותר, בעיקר בימים של טיסה או נסיעה.',
    'קישור ששיתפתם מגוגל מפות או מחיפוש בגוגל, גם בלי נקודה על המפה, מוצא את המקום לפי השם והכתובת שבו.',
    'תיקונים קטנים במראה ובמפות.'
  ] }
];
