# Roadmap

*To the Letter* (working title) is a puzzle game about binding demons with contracts. How it works, and why, is in [docs/DESIGN.md](docs/DESIGN.md).

- **Status:** Milestone 1 is under way. The test level can be played in a browser on your own computer, by touch or with only a keyboard. It has its final art, and the demon performs its plan. It is published at <https://deluha.github.io/burning-legion/>. On a mid-range phone, one demon answers in under half a second.
- **Next step:** 1.5, which now waits for the **owner** to hold the playtest. [docs/PLAYTEST.md](docs/PLAYTEST.md) says how. The phone has been measured.

| Phase | What comes out | Finished when |
|---|---|---|
| 1. Browser game | Five demons and about 28 levels, playable at a public web address | Version 1.0 is out |
| 2. Phone apps | The same game as an Android app and an iOS app | Both are in their stores |
| 3. Accounts and growth | Sign-in, progress on every device, about 15 demons and 150 levels | The third wave of demons is out |

## Working from this file

Each numbered step is meant to fit one dev session. In a session:

1. Read the design document, then take the first unticked step.
2. Work until its *done when* line is true.
3. Tick the step, update the status above, and add any changed decision to the log at the bottom.

If a step turns out to be too big, split it here. Parts marked **Owner** need a person, because they involve accounts, money, real phones or real players.

## What later phases need from Phase 1

Phases 2 and 3 stay cheap only if Phase 1 makes these choices from the start.

| In Phase 1 | Because later |
|---|---|
| Design every screen for an upright phone first | The apps use the same screens, and people open shared links on phones anyway |
| Load nothing from other sites while playing | The apps must work offline, and stores ask what data leaves the phone |
| Keep browser code out of the engine | The same engine runs in the apps, on the server and in automatic checks |
| Save only the best contract for each level | Progress from two devices can always be merged without a conflict |
| Never change or reuse a level's id, and record the rules version in links and saves | Old links, saves and accounts keep working after updates |
| Pick five demons that each open up a new kind of variation | Most later demons are new combinations of parts that already exist |
| Get our own web address before going public | Browsers tie saved progress to the address, and links must outlive the hosting |

## Phase 1: the browser game

### Milestone 1: one level worth playing

Build the test level from the design document and find out whether the game is fun.

- [x] **1.1 The engine.** Set up the project, its tests and automatic checks. Build the reference village, its clauses and the exhaustive search. Every event records its cause.
  *Done when* every one-demon row under "Expected results" in the design document comes out the same, the rules those rows can't check have their own tests, and the same input always gives the same plan.
- [x] **1.2 Contracts and the prover.** Clauses are built from word tiles and turned into sentences with a word count. Add the prover, the explanation of how each clause was kept, and a command-line tool that checks a level.
  *Done when* the prover finds the 22-word and 24-word answers in the design document, and the tool names the two clauses that clash in the impossible contract.
- [x] **1.3 The book, plainly drawn.** The village picture, word tiles, sealing, verdict, undo and "watch an ordinary day". The search runs in the background so the page never freezes.
  *Done when* the level can be finished by touch on a 360-pixel-wide screen, and with only a keyboard on a computer.
- [x] **1.4 The performance.** The plan plays hour by hour and can be rewound. Margin notes explain each clause. A failed page burns away in green fire. Draw the final art for this one level.
  *Done when* this level looks like the finished game.
- [ ] **1.5 In front of people.** Publish it with GitHub Pages. Measure the search on a real phone and put the numbers in the design document. **Owner:** switch Pages on, measure the phone, and watch five people who don't know the game play it, without helping them. [docs/PLAYTEST.md](docs/PLAYTEST.md) says how.

**Stop and decide here.** Carry on only if at least three of the five solve the level, can explain why the demon's first plan was allowed, and ask for another level. If not, rework the wording, the level or the margin notes and test again. Everything after this multiplies whatever this level is.

### Milestone 2: Act I and a public preview

- [ ] **2.1 Levels as files.** Levels move into data files. Every file is checked automatically against the four level rules in the design document.
  *Done when* breaking any one of the four fails the check, with a message a level author can act on. The check also refuses names too long for the picture and places that can get too crowded for it. Before any level offers the word "change", the book must print that somebody turned and killed within one hour has not changed.
- [ ] **2.2 Levels 1 to 4.** Each teaches one rule of reading, leading up to the test level, which becomes level 5.
- [ ] **2.3 Levels 6 to 8.** Idle hands, true names and the finale of the act.
  *Done when* all eight levels pass the checks, and somebody new gets from level 1 through level 5 without help.
- [ ] **2.4 Saving and sharing.** Progress is kept in the browser, and a progress link moves it to another device. A contract link shows anyone the same contract and the same plan.
  *Done when* both links work between a phone and a computer, and merging two devices keeps the best contract for each level.
- [ ] **2.5 Public preview, version 0.1.** A README with a short recording, and feedback through GitHub issues. **Owner:** settle the game's name, the repository's name and the web address.
  *Done when* Act I is public at its permanent address.

### Milestone 3: the Idler and the Bookworm

- [ ] **3.1 The Idler**, with five levels.
- [ ] **3.2 The Bookworm**, with five levels.

*Each is done when* its levels pass the checks and testers can say, in their own words, how this demon differs from the last one. The same goes for every demon below.

### Milestone 4: the Gilder

- [ ] **4.1 Appearances.** The village tracks what each thing looks like and who has seen it, and contracts are judged on that.
- [ ] **4.2 The Gilder**, with five levels, and gold leaf that players scratch off to see the truth.

### Milestone 5: Many Hands

- [ ] **5.1 Several demons, fast enough.** Work through the list of speed fixes in the design document.
  *Done when* the two-demon results in the design document come out the same, within the speed targets, on a mid-range phone. That means about twice as fast as in step 1.5. The two-demon rules those results can't check have their own tests.
- [ ] **5.2 Many Hands**, with five levels including the finale of the game.

### Milestone 6: version 1.0

- [ ] **6.1 Sound.** Quill, bell, fire and footsteps, with a mute button.
- [ ] **6.2 Playable by everyone.** Plans told as text for screen readers, a reduced-motion setting, strong contrast, and nothing shown by colour alone.
- [ ] **6.3 Contributing.** A guide to adding a level by pull request, with the automatic checks doing most of the review.
- [ ] **6.4 Release.** One last playtest from start to finish, then version 1.0. **Owner:** announce it.

## Phase 2: the phone apps

Both apps wrap the web game's own code using [Capacitor](https://capacitorjs.com/), because a separate phone version would mean maintaining two games. Android comes first. It can be built on Linux, and Google charges [US$25 once](https://support.google.com/googleplay/android-developer/answer/6112435). iOS has to be built on a Mac, which GitHub provides [free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions), and Apple charges [US$99 a year](https://developer.apple.com/programs/whats-included/).

### Milestone 7: Android

- [ ] **7.1 Installable web game.** It works offline from a home-screen icon. This rehearses the apps, and it protects progress on iPhones, where Safari can [clear a site's data](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) after seven days of browsing without a visit.
- [ ] **7.2 The Android app.** The back button, vibration, the phone's own share menu, contract links that open in the app, and progress links that bring progress over from the browser. Capacitor 9 needs Node 24, and cloud sessions had Node 22 when this was planned.
  *Done when* a signed test version, built automatically, runs well on a real phone.
- [ ] **7.3 Google's test period.** New personal accounts must first run a test with [at least 12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465). **Owner:** open the account early and recruit testers from the preview's players.
- [ ] **7.4 Android release.** Store page, age rating and privacy form. The game collects nothing at this point, which keeps the form simple.

### Milestone 8: iOS

- [ ] **8.1 The iOS app.** Built on GitHub's Macs and tested through TestFlight. [Apple's rules](https://developer.apple.com/app-store/review/guidelines/) turn away apps that are only a repackaged website, so offline play, vibration and sharing have to feel native. **Owner:** an Apple developer account and an iPhone to test on.
- [ ] **8.2 iOS release.**
  *Done when* the app is in the store, and one version number releases the website and both apps together.

## Phase 3: accounts and growth

### Milestone 9: accounts and saved progress

- [ ] **9.1 Choose the service.** A decision session with no code. We need sign-in without passwords, easy export and deletion of a player's data, a way for contributors to run it on their own computer, a low bill at small scale, and a server that can run our engine. Compare at least Supabase and Cloudflare, then write the choice and its monthly cost in the log.
- [ ] **9.2 Sign-in.** Accounts are always optional, and the whole game stays playable without one. Store an email address and progress, and nothing else. **Owner:** approve the privacy policy.
  *Done when* a player can sign in, download their data and delete the account.
- [ ] **9.3 Progress on every device.** The first sign-in merges the progress on that device into the account. Anything played offline is added later.
  *Done when* two devices used offline both end up with the best of the two.
- [ ] **9.4 Accounts in the apps.** Apple requires that accounts can be deleted inside the app. If we offer a login such as Google's, we must also offer one that keeps the player's email private.

### Milestone 10: the level workshop

- [ ] **10.1 The workshop.** Build a village in the browser while the prover checks it live. We need this ourselves to make levels in these numbers.
- [ ] **10.2 Players' levels.** Share a level by link, or send it in. Only reviewed levels are listed publicly, so we avoid open moderation and Apple's extra rules for user-generated content.

### Milestone 11: more demons and levels, in three waves

Each wave adds three or four demons and about 40 levels. A wave takes several sessions and is planned in detail when it starts, choosing from the ideas in the design document. Every wave reaches the website and both apps together.

- [ ] **11.1 Wave one:** demons that vary reading or taste, which need the least new engine work.
- [ ] **11.2 Wave two:** demons with new powers, which need new village rules and art.
- [ ] **11.3 Wave three:** combinations, and whatever players liked most.

### Milestone 12: extras, if we still want them after wave one

- [ ] **12.1 A daily contract.** Generate levels and keep the ones that pass the checks. Ship it only if testers enjoy them as much as the hand-made ones.
- [ ] **12.2 How others did it.** A chart for each level of the word counts players reached. The server checks each different contract once with the engine, so scores can't be faked.

## Decisions for the owner

| Decision | Needed by | Suggestion |
|---|---|---|
| The game's name | 2.5 | "To the Letter". One search found no game with that title, but check the app stores too. The MIT licence lets anyone publish a copy, so a distinctive name matters. |
| The repository's name | 2.5 | Rename it to match the game, because "Burning Legion" is Blizzard's. GitHub redirects the old links. |
| Web address | 2.5 | Buy a domain. Saved progress and shared links depend on it, and it lets us change hosting later. |
| Price of the apps | 7.4 | Free, without ads. It keeps the store forms simple. |
| Service and monthly budget for accounts | 9.1 | Decide in that session. Until then, the only running cost is the domain, plus the store fees from Phase 2. |

## Risks

| Risk | What we do about it |
|---|---|
| The puzzles are correct but not fun | The stop after step 1.5, before any more content is made |
| Every level is solved by listing bans | The four level rules, checked automatically. Planning tests showed they work on one level |
| Several demons are too slow to search | Planning runs with two demons took between 2.5 and 8 seconds, and the target is 1. Step 5.1 has an ordered list of fixes, and those levels can use smaller villages |
| Phones are slower than the computers we test on | A real phone is measured in step 1.5, and the limits come from that |
| Changing a rule breaks old contracts | Links and saves record the rules version, and every level is proved again on each change |
| The art isn't good enough | One level gets its final art in step 1.4, so we find out early |
| A complaint over Warcraft names | Everything in the game, the store pages and the level files is original |

## Log

| Date | Decision | Why |
|---|---|---|
| 2026-12-23 | Build the contract game | The owner chose it over two other ideas, a fallen titan strategy game and an enemy army that evolves in this repository |
| 2026-12-23 | Three phases: browser, phone apps, then accounts with many more demons and levels | The owner's request |
| 2026-12-23 | Make both Android and iOS apps, Android first | One codebase covers both, and Android is cheaper and easier to start with |
| 2026-12-23 | Save progress on the device from Phase 1, with accounts in Phase 3 | Losing progress on closing the tab would spoil the preview |
| 2026-12-23 | Write the engine in TypeScript | Fast enough for one demon in tests, and it runs everywhere we need it |
| 2026-12-23 | Levels leave out the most direct words | In tests this turned the best contract from a list of bans into a cleverer one |
| 2026-12-31 | Settle ties between plans by a written rule (see "How the search works" in the design document) | Plans then don't depend on how the search is written, so step 5.1 can speed it up without changing any |
| 2026-12-31 | The engine already runs two demons, slowly | It cost little, and it lets the two-demon results check the rules from the start. Step 5.1 is still needed for speed |
| 2026-12-31 | Word tiles can only make the kinds of sentences listed in the design document | Free combinations would allow clauses nobody has checked. New kinds can be added later, and then every level is proved again |
| 2026-12-31 | The test level's page has room for 26 words | The cheapest airtight contract has 24, and the leaky 25-word contract a player is likely to try still has to fit |
| 2026-12-31 | Use TypeScript 6, not 7, for now | The linter that guards the engine's rules doesn't support 7 yet |
| 2026-12-31 | The level file says how many words its cheapest airtight contract has, and the level checker proves it | Proving it while playing takes about 95 searches, which is slow on a phone and gives the same answer every time |
| 2026-12-31 | The browser tests are a separate command, `npm run test:browser`, and run in Chromium and WebKit on GitHub | They need a browser to be downloaded, which `npm run check` shouldn't ask of everyone |
| 2026-12-31 | Rule of reading 3 now says that "everyone" means every living human | The demon already kept it by turning people into sheep, and it may only use readings that are printed. No verdict changes |
| 2026-12-31 | The page burns before the plan plays, not after | The fire then opens the view on the village, and it is always on the screen. The contract is copied, so amending it costs nothing |
| 2026-12-31 | Rule of reading 1 now adds that only the moment itself counts | The demon already took the crown back once the bell had tolled, and it may only use readings that are printed. No verdict changes |
| 2026-12-31 | The game brings its own two typefaces | Android has no suitable one, and the game loads nothing from other sites. They add about 120 KB |
| 2026-12-31 | The test level opens with the 11-word contract that somebody else wrote, below a brief of a few sentences | The design wanted this for early levels, and in the playtest this is the first level anyone sees. Nothing else said what the player is there for |
| 2026-12-31 | A page of its own measures the search on a phone | It asks the demon in the same way as the game does, and the owner can send the numbers without any tools |
| 2027-01-01 | Keep the speed targets and the search limit | A mid-range phone answers in under half a second with one demon. With two it needs up to 5.5 seconds, which step 5.1 has to fix before any level uses them |
