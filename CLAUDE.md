# Guide for dev sessions

*To the Letter* is a puzzle game about demon contracts. Before writing any code, read `ROADMAP.md` for the status and the next step, and `docs/DESIGN.md` for how the game works and why.

## Rules that always hold

- `engine/` contains no browser code, network access, clock, randomness or floating-point numbers. The same level, contract and rules version must give the same plan on every machine.
- If a change could alter any verdict, raise the rules version and prove every level again.
- Levels are data files, never code. A level's id never changes and is never reused.
- The demon may only exploit a reading printed in the game's rules of reading.
- Design every screen for an upright phone first. It must also work with only a keyboard, and nothing may be shown by colour alone.
- The game loads nothing from other sites while playing. Before Phase 3, no player data leaves the device.
- Everything is original. Use no Warcraft names, places, characters, art, sounds or quotes in the game, its levels or its store pages.

## Working order

- Take the first unticked step in `ROADMAP.md`. Don't start Milestone 2 until the owner confirms the result of the playtest in step 1.5.
- Steps marked **Owner** need the owner. Ask instead of working around them.
- Before ending a session, run the tests with `npm run check`, tick finished steps, update the status and next step, and log any changed decision.
