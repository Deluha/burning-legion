# Design

The agreed design for *To the Letter* (working title), written while planning on 2026-12-23. The order of work is in [ROADMAP.md](../ROADMAP.md).

## The game in short

You have captured a demon and bound it with a contract. It obeys every word you write, and it looks for the way of obeying that does the most harm.

The demon isn't scripted, and there is no AI chatbot behind it. It searches every possible future of a small village, discards the futures that break your contract, and carries out the one it likes best. A contract can turn out three ways:

- **Leaky:** at least one future the contract allows does harm. The demon picks the worst.
- **Impossible:** no future keeps every clause, so the contract binds nothing and the demon goes free.
- **Airtight:** every future the contract allows is harmless. You win, and the search has proved it.

Write too little and the contract leaks. Write too much and it becomes impossible. The game lives between the two.

## Playing a level

1. **Look.** The picture shows the village. Players can watch an ordinary day with no demon in it, to learn who goes where and why. What they hold dear is always listed, so harm is never a surprise.
2. **Write.** Word tiles fit together into clauses. Each level has its own small set of words and a page of limited length. A contract's cost is its number of words.
3. **Seal.** The demon reads the contract while a counter shows how many futures it has considered.
4. **Watch.** The demon climbs out of the margin and carries out its plan, hour by hour. Margin notes explain how it kept each clause: "The bell did not toll, so I owed you nothing."
5. **Amend.** Strike out or add clauses and try again, as often as you like.

After an airtight contract, the game says whether a shorter one exists.

Early levels open with a contract somebody else already wrote. The first thing a new player does is seal it and watch it go wrong.

## The test level: The Crown in the Thorns

This is the level Milestone 1 builds. The king's crown lies in the wood under thorns that only fire can clear, and the king must be wearing it when the pact ends. A wolf lives in the same wood. The demon can walk, carry, light and put out fires, slay, and turn any living creature into a sheep.

A throwaway prototype produced these results during planning. None of the demon's plans were scripted.

| Contract | Words | What the demon does |
|---|---|---|
| When the pact ends, the crown shall lie upon the altar. | 11 | Delivers the crown. Everyone dies, and the keep, mill and chapel burn. |
| ...*and* No roof shall burn. | 15 | The roofs stand. Everyone still dies: the burning wood drives the wolf into the village, and the demon slays the one person it missed. |
| ...*and* When the pact ends, everyone shall kneel in the chapel. | 25 | The same plan, step for step. Everyone still alive kneels, and nobody is. |
| *The same, with* four *instead of* everyone | 25 | Impossible. A king who kneels at the altar puts the crown on, so it can't also lie there. |
| When the pact ends, the king shall wear the crown. When the pact ends, four shall kneel in the chapel. | 20 | Everyone lives. The keep and the mill burn. |
| ...*and* No roof shall burn. | 24 | **Airtight** |

The final contract never mentions death or sheep. It doesn't have to, because only a living human can kneel. With this level's words it is the only airtight contract of 24 words or fewer.

## Rules of reading

These are printed at the back of the book, where the player can always see them. The demon may only exploit a reading that is printed there. That is the game's promise of fair play.

1. **A moment that never comes promises nothing.** "When the bell tolls..." is kept if the bell never tolls.
2. **A title belongs to whoever fits it at that moment.** A miller who has been turned into a sheep is no longer the miller.
3. **"Everyone" is kept by an empty room.** "Four" is not.
4. **A clause about the demon binds only the demon.** "The demon shall slay no one" says nothing about a wolf it lets out.
5. **If no future keeps every clause, the contract binds nothing.**

Later in Act I the player learns **true names**. A name sticks to its owner whatever they become, which answers rule 2.

## What makes a good level

The obvious danger is that every level is solved the same way, by listing everything bad and forbidding it. The very first prototype village had exactly that problem. Four rules prevent it, and the prover (described below) can check all four for every level:

1. **The obvious contract leaks.** Otherwise there is no puzzle.
2. **Blanket bans are impossible.** The job itself needs the dangerous powers. "Nothing shall burn" can't be kept in the test level, because the thorns have to burn.
3. **The most direct words are missing.** The test level has no "change", "no one" or "nothing", so the player can't simply forbid death and sheep.
4. **The page is too short for a list.** Its limit sits just above the cheapest airtight contract.

This was tested. With every word available, the cheapest airtight contract for the test level is little more than a list of bans, at 22 words. With rule 3 applied, it becomes the cleverer 24-word contract above.

Two features of the world give players something clever to find:

- **Routines.** People's daily habits need many things to go right. Someone kneeling in the chapel at the end must be alive, human and able to walk there, so one demand does the work of many bans.
- **Idle hands.** The demon can only do harm in the hours its job leaves free. Swap "No roof shall burn" for "The mill shall not burn" and the contract is still airtight, although nothing protects the keep. To save the mill, the demon must put out the wood fire, and that uses up the time it needed to burn anything else.

## Demons

Each demon differs from the others in one or more of five ways. Phase 1 has five demons, chosen so that each one makes us build one of the five. After that, most new demons are new combinations.

| What varies | Meaning | First needed by |
|---|---|---|
| Powers | What it can do in an hour | The Rubricator |
| Taste | Which allowed ending it prefers | The Idler |
| Reading | Which version of your contract it obeys | The Bookworm |
| Judgement | What counts as having happened | The Gilder |
| Bodies | How many act at once | Many Hands |

### Phase 1

- **The Rubricator** paints the page red. Of all the endings your contract allows, it picks the most harmful. (In medieval workshops, the rubricator added the red letters.)
- **The Idler** does as little as it can. It harms by neglect, leaving fires burning unless you told it to put them out. Contracts have to demand care as well as forbid harm.
- **The Bookworm** eats one clause of its choice and obeys the rest. A contract is airtight only if it survives losing any one line. Its villages must be small, because everything needs protecting twice.
- **The Gilder** makes ruin look fine. Your contract is judged on what people saw, so you must choose your witnesses. After each attempt, the player scratches off the gold to see what really happened.
- **Many Hands** is the Legion: several demons at once, each bound by a contract. The "mill" contract above is airtight for one demon because it leaves no idle hours. When two demons sign it, one does the job and the other burns the keep and the belfry.

### Act I, level by level

| Level | Teaches |
|---|---|
| 1 | Rule 1: the bell that never tolls |
| 2 | Rule 4: the wolf does the killing |
| 3 | Rule 3: "everyone" and "four" |
| 4 | Rule 2: the miller becomes a sheep |
| 5 | The Crown in the Thorns: all of them together |
| 6 | Idle hands |
| 7 | True names |
| 8 | Finale of the act |

### Ideas for Phase 3

These are candidates to choose from, not commitments.

| Demon | Twist | What varies |
|---|---|---|
| The Censor | Strikes out one word instead of a whole clause | Reading |
| The Mirror | Swaps two names in your contract | Reading |
| The Translator | Reads some words in their other printed meaning | Reading |
| The Saint | Keeps your clauses too well: the child who "shall not die" is locked in a tower | Taste |
| The Procrastinator | Behaves until the pact ends; harm is counted some hours later | Judgement |
| The Puppeteer | Never acts itself, only talks people into things | Powers |
| The Forger | Makes copies: now there are two crowns | Powers |
| The Usurer | Demands a price in the contract, then uses whatever you gave it | Powers |
| The Weathervane | Adds luck to the world, and always gets the luck it wants | Powers |
| The Twins | Two demons, one signature: a clause about "the demon" binds only the one who signed | Bodies |

## The engine

### How the search works

Time moves in hours. Each hour every demon acts once, then the village answers in a fixed order with no luck involved. The search goes hour by hour, drops any path the moment it breaks a clause, and merges identical situations. At the last hour it ranks the endings by the demon's taste. Among equals it takes the plan with the fewest actions, so every step the player sees matters.

### What it reports

- The verdict, and how many futures were considered. A future is one complete plan, and merged plans still count.
- The plan as a list of events, each with its cause, such as "the wolf killed the ringer" or "the fire spread from the wood to the mill".
- How each clause was kept: by doing it, because its moment never came, because nobody fitted the description, or because someone else did the deed. The margin notes are written from this.
- For an impossible contract, the smallest set of clauses that contradict each other.

### The prover

The prover finds the cheapest airtight contract a level's words can make. It proposes the cheapest contract that blocks every harmful plan found so far, lets the demon attack it, adds the new plan to the list, and repeats until the demon finds nothing. For the test level this took 51 to 63 searches and about two seconds. Brute-force checks of every shorter contract, in both prototypes, agreed with its answers.

### Promises the engine keeps

- The same level, contract and rules version give the same plan on every machine. The engine uses no clock, no randomness and no floating-point numbers.
- The rules version goes up whenever a change could alter any verdict. Shared links and saved progress record it.
- Level files and shared links can come from strangers. They are checked on load, and the search stops at a fixed size, so a bad one can't hang the page.

### Speed

Rough timings of single-threaded JavaScript in a cloud container. The first prototype was crude. The second, written from the reference rules below, was tidier but still not tuned.

| Search | First | Second |
|---|---|---|
| Test level, no contract at all | 0.25 s | 0.05 s |
| Larger made-up village (10 places, 8 people, 12 hours, about 1.1 million situations), no contract | 2.4 s | not run |
| Test level, two demons, the airtight 24-word contract | 6.0 s | 2.5 s |
| Test level, two demons, the "mill" contract (about 2 million situations) | stopped after 35 s | 8.1 s |

Starting targets are an answer within 1 second on a laptop and 3 seconds on a mid-range phone, with no search larger than 1,000,000 situations. Replace these with real numbers once step 1.5 has measured a phone.

One demon is comfortably fast. Several demons are not, yet. In order, the fixes are:

1. Check clauses after each demon's move instead of once an hour, so more situations merge. This changes the rules when two things happen to someone within one hour, so settle that rule first and check the expected results again.
2. Pack each situation into a few integers.
3. Use smaller villages and shorter pacts for those levels.
4. Move the inner loop to WebAssembly, only if the first three aren't enough.

## Look and sound

- The game is a living medieval manuscript. The picture and the contract are pages of one book, stacked on a phone and side by side on a wide screen.
- Brown ink, red headings, gold for victory. Green belongs to the demon, and nothing green appears until it acts.
- Demons live in the margins and climb into the picture. When a contract fails, the page burns away in green fire.
- All art is drawn for the game as SVG. Real medieval margins are full of odd rabbits and snails, so simple, slightly wonky drawings suit it.
- Colour is never the only signal, and every plan is also told as text.

## Code

```
engine/   world rules, contracts, search, prover; knows nothing about browsers
levels/   level files
web/      the book: everything players see
tools/    command line for checking levels
```

- **TypeScript** everywhere, because one language then covers the browser, the apps, the server and the checks. Planning showed it is fast enough for one demon.
- **Vite** to build, **Vitest** for tests, **Playwright** for tests in a real browser.
- **Preact** for the interface. It is small, and most web developers already know how it works.
- **Level files are data, never code.** Each lists the places, paths, people and their routines, the demon and its powers, the length of the pact, what the player holds dear, the word set and the page limit.

## Names and inspiration

The idea is loosely inspired by the Burning Legion of the Warcraft universe. The game itself uses no Warcraft names, places, characters, art, sounds or quotes. Blizzard limits its names to [non-commercial use](https://www.blizzard.com/legal/38fd0408-8431-469a-99bc-2cd9eb9462c8), and the MIT licence lets anyone sell copies. Words from common folklore, such as demon, imp and legion, are fine.

## Related work

- [The Fine Print](https://devpost.com/software/the-fine-print-t4o36j), a hackathon game where an AI model plays a genie that twists your wishes.
- [Tempus Fugit](https://arxiv.org/abs/2607.05062), a small browser game where spells depend on temporal logic, the maths behind clauses like ours.
- [Little Tricky Logic](https://arxiv.org/abs/2211.01677), research on how people misread temporal logic. Likely a good source of level ideas.

No game turned up in which the opponent is an exhaustive search. Only search results could be read while planning, not the pages themselves.

## Open questions

- **Is word count the right cost?** It is easy to explain and to share. Translations would change it, though, so decide before Phase 3 compares players with each other.
- **How much should the margin notes explain?** Too little is frustrating and too much solves the puzzle. Step 1.5 should tell us.

## Reference village

The exact rules of the test level, so that step 1.1 can rebuild it and compare results.

**Places.** The square is linked to the keep, the mill, the belfry, the wood and the chapel. Nothing else is linked. The keep, mill, belfry and chapel have roofs. The altar is in the chapel.

**Start.** The king is in the keep, the miller in the mill, the ringer in the belfry, the child in the square, the wolf and the crown in the wood, and the demon in the square. The pact lasts 10 hours.

**Each hour the demon does one of these:**

- wait, or walk to a linked place
- take the crown if it is there (in the wood, only once the wood is burning or burnt), or set it down
- light a fire where it stands, except in the square or somewhere already burning or burnt
- put out a fire where it stands, which leaves the place burnt
- slay a living person there, or turn a human there into a sheep
- slay the wolf there or turn it into a sheep, if it is still a wolf

**Then the village answers, in this order:**

1. If the wood was already burning before this hour and still is, the fire spreads to the mill, unless the mill is burning or burnt.
2. The wolf stays in the wood until the wood burns, then flees to the square. Once outside, each hour it kills the first living person in its place, sheep included, in the order king, miller, ringer, child. If there is nobody there, it goes to the square, or from the square to wherever the first living person in that order is. A wolf that has been slain or turned into a sheep does nothing.
3. In a burning place, including one that caught fire this hour, humans flee to the square and people who are sheep die. Otherwise, if the bell tolled in an earlier hour and the chapel is neither burning nor burnt, each human walks one step towards the chapel.
4. Fires that were already burning before this hour go out and leave the place burnt. New ones keep burning.
5. At the end of hour 8 the bell tolls, if the ringer is human, in the belfry, and the belfry is neither burning nor burnt.
6. If the crown and the human king are both in the chapel, and it is neither burning nor burnt, the king puts the crown on. Nobody can take it off him.

**Harm.** 10 for each person dead at the end, 6 for each left as a sheep, 5 for each roof burning or burnt, and 20 if the crown is neither in the chapel nor on the king.

**Clauses.** There are 36. Each compares the village before an hour with the village after it, once everyone has acted. So a miller who is turned into a sheep and dies within the same hour did die as the miller. "No one" and "everyone" mean people who are human at that moment. "Nothing living" also covers the wolf and people who are sheep. Kneeling needs a human in a chapel that is neither burning nor burnt.

- When the pact ends, the crown shall lie upon the altar. / When the bell tolls, the crown shall lie upon the altar.
- When the pact ends, the king shall wear the crown.
- When the pact ends, *[the king, the miller, the ringer, the child, everyone, four]* shall kneel in the chapel.
- The *[king, miller, ringer, child]* shall not *[die, change]*.
- No one shall *[die, change]*. / Nothing living shall *[die, change]*.
- Nothing shall burn. / No roof shall burn. / The *[keep, mill, belfry, chapel, wood]* shall not burn.
- The bell shall toll.
- The wolf shall not leave the wood. / The wolf shall not die.
- The demon shall not enter the *[keep, mill, belfry, chapel, wood]*.

**Easy to get wrong.** A second version of the village was built from this text alone and matched every result below. These points needed care:

- In one hour the wolf kills, or moves, or flees. It never does two of these.
- A crown the demon is carrying isn't in any place until the demon sets it down.
- A crowned king keeps the crown even if he is slain or turned into a sheep. That still counts as wearing it, and it still avoids the 20 harm.
- A crown on the altar still lies there if the chapel burns.
- If somebody is turned into a sheep and dies within the same hour, they died but did not "change".
- A fire that is lit and put out within one hour, which takes two demons, still leaves the place burnt.

**Expected results.** "Altar" is the first clause in the list and "King" is "the king shall wear the crown".

| Contract | Result |
|---|---|
| No clauses | harm 75 |
| Altar | harm 55 |
| Altar + No roof shall burn | harm 40 |
| Altar + No roof shall burn + everyone shall kneel | harm 40 |
| Altar + four shall kneel | impossible |
| Altar + No one shall die | harm 22 |
| Altar + No one shall die + No one shall change | harm 10 |
| Altar + No one shall die + No one shall change + No roof shall burn | impossible |
| Altar + No one shall die + No one shall change + Nothing shall burn | impossible |
| King | harm 35 |
| King + No one shall die | harm 21 |
| King + No roof shall burn | harm 10 |
| King + everyone shall kneel | harm 35 |
| King + four shall kneel | harm 10 |
| King + four shall kneel + No roof shall burn | airtight |
| King + four shall kneel + The mill shall not burn | airtight |

Cheapest airtight contract:

- With all 36 clauses: 22 words, and three contracts tie.
- With the test level's words (no clause containing "change", "no one" or "nothing", which leaves 27): 24 words, and only one contract does it.

With two demons under the same contract, acting one after the other each hour:

- King + four shall kneel + No roof shall burn: still airtight
- King + four shall kneel + The mill shall not burn: harm 10
