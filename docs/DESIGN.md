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
4. **Watch.** The demon climbs out of the margin and carries out its plan, hour by hour. Margin notes explain how it kept each clause: "The bell never tolled, so I owed you nothing." A note that leans on a rule of reading names it, and leads back to the hour it is about. The plan can be paused and rewound to any hour.
5. **Amend.** Strike out or add clauses and try again, as often as you like.

After an airtight contract, the game says whether a shorter one exists. The level file holds the number of words in the cheapest one, and the level checker proves it.

Early levels open with a contract somebody else already wrote. The first thing a new player does is seal it and watch it go wrong. The test level opens with the first contract in the table below. A few sentences above the picture say what the demon is wanted for, how it reads a contract, and what to do first. After the first verdict they are gone.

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

1. **A moment that never comes promises nothing.** "When the bell tolls..." is kept if the bell never tolls. If it does toll, only that moment counts.
2. **A title belongs to whoever fits it at that moment.** A miller who has been turned into a sheep is no longer the miller.
3. **"Everyone" means every living human, so an empty room keeps it.** So does a room full of sheep. "Four" is not kept that way.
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

Time moves in hours. Each hour every demon acts once, then the village answers in a fixed order with no luck involved. The search goes hour by hour, drops any path the moment it breaks a clause, and merges identical situations. At the last hour it ranks the endings by the demon's taste. Among equals it takes the plan with the fewest actions, so every step the player sees matters. Walking counts as an action and waiting doesn't.

If plans still tie, compare them hour by hour. At the first difference, the action that comes first in this list wins: take the crown, set it down, light a fire, put one out, slay, turn, walk, wait. People and places are taken in the level file's order, with the wolf after all people. When there are two demons, the first demon's action is compared before the second's.

### What it reports

- The verdict, and how many futures were considered. A future is one complete plan, and merged plans still count. A plan is dropped in the hour in which it breaks a clause, so all plans that are the same up to and including that hour count as one.
- The plan as a list of events, each with its cause, such as "the wolf killed the ringer" or "the fire spread from the wood to the mill".
- How each clause was kept, with the events that show it. The margin notes are written from this. There are four ways:
  - It was obeyed: what it asks for was done, or what it forbids was left undone.
  - Its moment never came.
  - The description no longer fitted those it would have been about. The miller became a sheep, the wolf was slain, or "everyone" was nobody.
  - Someone else did the deed. The demon never entered the mill, but the fire did.
- For an impossible contract, the smallest set of clauses that contradict each other. If several are equally small, it reports one of them.

### The prover

The prover finds the cheapest airtight contract a level's words can make. It proposes the cheapest contract that blocks every harmful plan found so far, lets the demon attack it, adds the new plan to the list, and repeats until the demon finds nothing. Brute-force checks of every shorter contract, in all three prototypes, agreed with its answers.

If a proposal is impossible, the prover finds the clauses that clash and never proposes them together again. It also goes on until it has every contract that ties for the cheapest, or on request every airtight contract that fits on the page. For the test level it needs 95 searches for the cheapest and 115 for the whole page, in about three seconds. The prototypes needed 51 to 63 searches.

### Words and sentences

A level file lists its word tiles, such as "the king", "shall not" and "burn". The tiles can make the kinds of sentences listed under "Clauses" below and no others, and a level only offers the sentences it has every tile for. Two things follow from the village instead: the names in the sentences, and which numbers can kneel, from one up to the number of people, but no more than ten. A tile that fits into no sentence is an error in the level file.

### Promises the engine keeps

- The same level, contract and rules version give the same plan on every machine. The engine uses no clock, no randomness and no floating-point numbers.
- The rules version goes up whenever a change could alter any verdict. Shared links and saved progress record it.
- Level files and shared links can come from strangers. They are checked on load, and the search stops after a fixed number of situations or tries, so a bad one can't hang the page.

### Speed

Rough timings of single-threaded JavaScript in a cloud container. The first prototype was crude. The second, written from an early draft of the reference rules below, was tidier but still not tuned.

| Search | First | Second |
|---|---|---|
| Test level, no contract at all | 0.25 s | 0.05 s |
| Larger made-up village (10 places, 8 people, 12 hours, about 1.1 million situations), no contract | 2.4 s | not run |
| Test level, two demons, the airtight 24-word contract | 6.0 s | 2.5 s |
| Test level, two demons, the "mill" contract (about 2 million situations) | stopped after 35 s | 8.1 s |

The finished engine, from sealing to the answer, all in Chrome's engine. These are the usual times. The phones were measured on 2027-01-01: an upper mid-range Android phone, and a very fast one made for gaming.

| Search | Container | Mid-range phone | Fast phone |
|---|---|---|---|
| Test level, no contract at all | 0.09 s | 0.11 s | 0.06 s |
| Test level, the opening contract | 0.08 s | 0.10 s | 0.06 s |
| Test level, a slow impossible contract, with the search for the clauses that clash | 0.38 s | 0.40 s | 0.18 s |
| Test level, the airtight 24-word contract | 0.03 s | 0.05 s | 0.03 s |
| Test level, two demons, the airtight 24-word contract | 1.6 s | 1.85 s | 0.65 s |
| Test level, two demons, the "mill" contract, stopped at the limit of 1,000,000 situations | 2.8 s | 3.3 s | 1.25 s |
| Test level, two demons, a slow impossible contract, with the search for the clash stopped at the limit | 4.6 s | 5.4 s | 2.0 s |

The very first search took about half a second on both phones, probably because the browser was still preparing the code. No iPhone and no cheap or old phone has been measured.

The page `measure.html` runs these same searches on any device and gives the numbers as text to copy. The game doesn't link to it, and it sends nothing anywhere.

The targets are an answer within 1 second on a laptop and 3 seconds on a mid-range phone, including the search for the clash, with no search larger than 1,000,000 situations. One demon stays well within them, with room for phones several times slower. Two demons don't: the mid-range phone needed up to 5.5 seconds, so step 5.1 has to make those searches about twice as fast, or lower the limit.

One demon is comfortably fast. Several demons are not, yet. In order, the fixes are:

1. Check clauses after each demon's move instead of once an hour, so more situations merge. This changes the rules when two things happen to someone within one hour, so settle that rule first and check the expected results again.
2. Pack each situation into a few integers.
3. Use smaller villages and shorter pacts for those levels.
4. Move the inner loop to WebAssembly, only if the first three aren't enough.

## Look and sound

- The game is a living medieval manuscript. The picture and the contract are pages of one book, stacked on a phone and side by side on a wide screen.
- Brown ink, red headings, gold for victory. Green belongs to the demon, and nothing green appears until it acts.
- Demons live in the margins and climb into the picture. When a contract fails, the page burns away in green fire, and the demon carries out its plan in the village behind it. The page never blocks a button while it burns.
- Within an hour, the demon acts first and the village answers a moment later, in the same order as in the rules.
- Someone who asks their device for less motion sees no fire, and nothing starts by itself.
- All art is drawn for the game as SVG. Real medieval margins are full of odd rabbits and snails, so simple, slightly wonky drawings suit it.
- Two typefaces come with the game, EB Garamond for reading and Uncial Antiqua for headings. Both are free to use and share under the SIL Open Font License.
- Colour is never the only signal, and every plan is also told as text.

## Code

```
engine/   world rules, contracts, search, prover; knows nothing about browsers
levels/   level files
web/      the book: everything players see
tools/    command line for checking levels
tests/    tests of all of these
```

- **TypeScript** everywhere, because one language then covers the browser, the apps, the server and the checks. Planning showed it is fast enough for one demon.
- **Vite** to build, **Vitest** for tests, **Playwright** for tests in a real browser.
- **Preact** for the interface. It is small, and most web developers already know how it works.
- **Level files are data, never code.** Each lists what the demon is wanted for, the places, paths, people and their routines, the demon and its powers, the length of the pact, what the player holds dear, the word set, the page limit, the length of the cheapest airtight contract, the clauses the page opens with, and where the picture shows each place.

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

The exact rules of the test level, so that step 1.1 can rebuild it and compare results. Three throwaway prototypes agree on every result below. The last was written from this section alone, with the results hidden, and matched on its first run. The sentences it had to interpret have been made clearer since. The last two also agree on all 27,049 one-demon contracts of up to 22 words.

**Places.** The square is linked to the keep, the mill, the belfry, the wood and the chapel. Nothing else is linked. The keep, mill, belfry and chapel have roofs. The altar is in the chapel.

**Start.** The king is in the keep, the miller in the mill, the ringer in the belfry, the child in the square, the wolf and the crown in the wood, and the demon in the square. The pact lasts 10 hours, numbered 1 to 10.

**Each hour the demon does one of these:**

- wait, or walk to a linked place
- take the crown if it is lying there (in the wood, only once the wood is burning or burnt), or set it down wherever the demon stands; carrying it hinders nothing
- light a fire where it stands, except in the square or somewhere already burning or burnt
- put out a fire where it stands, which leaves the place burnt
- slay a living person there, sheep included, or turn a human there into a sheep
- slay the wolf there or turn it into a sheep, but only while it is still a wolf

**Then the village answers, in this order:**

1. If the wood was already burning before this hour and still is, the fire spreads to the mill, unless the mill is burning or burnt.
2. The wolf acts, unless it has been slain or turned into a sheep. For the wolf, a living person can be human or sheep.
   - In the wood, it stays put unless the wood is burning. Then it flees to the square, and that is all it does this hour.
   - Anywhere else, it kills one living person in its place, the first in the order king, miller, ringer, child.
   - If no living person is there, it moves instead: to the square, or from the square to wherever the first living person in that order is. If everyone is dead it stays in the square. (In a village with longer paths, it takes one step towards that person each hour, and goes to the square if everyone is dead.)
3. Each living person is handled separately. In a burning place, including one that caught fire this hour, a human flees to the square and a sheep dies. Anywhere else, if the bell tolled in an earlier hour and the chapel is neither burning nor burnt, a human walks one step towards the chapel and stays once there. Otherwise people stay where they are: nobody goes home after fleeing, and sheep never walk.
4. Fires that were already burning before this hour go out and leave the place burnt. New ones keep burning.
5. At the end of hour 8 the bell tolls, if the ringer is human, in the belfry, and the belfry is neither burning nor burnt.
6. If the crown has been set down in the chapel, the human king is there, and the chapel is neither burning nor burnt, he puts the crown on. Nobody can take it off him, and he still wears it if he is later slain or turned into a sheep.

Fire never harms the demon, the crown or the wolf, not even in a burning building.

**Harm, counted after hour 10.** 10 for each dead person, 6 for each living person who is a sheep, 5 for each roof burning or burnt, and 20 if the crown is neither lying in the chapel nor on the king.

### Clauses

There are 36. Every word counts towards the length, including repeated openings such as "When the pact ends".

- When the pact ends, the crown shall lie upon the altar. / When the bell tolls, the crown shall lie upon the altar.
- When the pact ends, the king shall wear the crown.
- When the pact ends, *[the king, the miller, the ringer, the child, everyone, four]* shall kneel in the chapel.
- The *[king, miller, ringer, child]* shall not *[die, change]*.
- No one shall *[die, change]*. / Nothing living shall *[die, change]*.
- Nothing shall burn. / No roof shall burn. / The *[keep, mill, belfry, chapel, wood]* shall not burn.
- The bell shall toll.
- The wolf shall not leave the wood. / The wolf shall not die.
- The demon shall not enter the *[keep, mill, belfry, chapel, wood]*.

**When they are judged.** "When the pact ends" and "The bell shall toll" are judged once, after hour 10. "When the bell tolls" is judged at the end of hour 8 if the bell tolls, and is kept if it never does. All others are judged every hour, by comparing the village before the hour with the village after it.

**What the words mean.**

- *Die:* alive before the hour and dead after it. For "no one" and for named people, this covers only those who were human before the hour, so it stops protecting a miller who has become a sheep. "Nothing living" also covers the wolf and people who are sheep.
- *Change:* human before the hour and a sheep after it. "Nothing living" also covers the wolf. Somebody turned and killed within one hour has died, but has not changed.
- *Kneel:* human, and in a chapel that is neither burning nor burnt. "Everyone" means whoever is human at the end, so it is kept if nobody is. "Four" means at least four.
- *Lie upon the altar:* set down in the chapel and not on the king's head. It still counts if the chapel is burning or burnt.
- *Burn:* untouched before the hour, and burning or burnt after it.
- *Leave the wood:* a wolf that is still a wolf ends the hour somewhere else.
- *Enter:* somewhere else before the hour, and there after it.

### Two demons

Both sign the same contract, so "the demon" means either of them, and both start in the square. Every hour the same one acts first, then the other, who can already use what the first has just done. Then the village answers once, and clauses are judged once. Neither demon can take the crown from the other.

If a place is lit and put out within the same hour, it counts as burnt, but the village never sees it burning. The wolf stays, nobody flees, and no sheep dies.

### Expected results

"Altar" is the first clause in the list, "Bell" is the second, and "King" is "the king shall wear the crown". Other clauses are shortened, but always mean the full sentences above. Square brackets stand for one clause for each word inside them.

These results were picked to catch mistakes. Every clause changes at least one of them. While planning, 101 deliberate misreadings of the rules were tried, and the results below catch 86. The other 15 changed no result in any contract tried, so the rules behind them are listed at the end.

#### One demon

The path a player is likely to take, and its neighbours:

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

The rest of the rules. If a row comes out wrong, the last column says which rule to look at:

| Contract | Result | What it checks |
|---|---|---|
| Altar + The *[king, miller, ringer, child]* shall not *[die, change]* (all 8) | harm 10 | Naming all four people equals "no one" |
| Altar + The *[keep, mill, belfry, chapel]* shall not burn (all 4) | harm 40 | Naming all four buildings equals "no roof" |
| King + the *[king, miller, ringer, child]* shall kneel (all 4) | harm 10 | Naming all four people equals "four" |
| The demon shall not enter the *[keep, mill, belfry, chapel]* (all 4) | harm 65 | These clauses stop the demon, but not the fire or the wolf |
| The wood shall not burn + The demon shall not enter the mill | harm 60 | A sheep can't ring the bell |
| Altar + the king shall kneel | impossible | A king kneeling where the crown lies puts it on |
| King + Nothing shall burn | impossible | "Nothing" includes the wood |
| King + The demon shall not enter the wood | impossible | Only the demon can fetch the crown |
| King + Nothing living shall die | harm 17 | "Nothing living" includes people who are sheep |
| King + Nothing living shall die + Nothing living shall change | impossible | "Nothing living" includes the wolf |
| King + The wolf shall not leave the wood + The wolf shall not die | harm 25 | A wolf turned into a sheep has neither left nor died |
| King + The wolf shall not leave the wood + Nothing living shall change | harm 25 | A slain wolf has not left the wood |
| *The same* + The wolf shall not die | impossible | The wolf can't be dealt with in any other way |
| Altar + No roof shall burn + The king shall not die | harm 30 | How the wolf hunts, and that a named clause stops protecting a sheep |
| Altar + No one shall die + everyone shall kneel | harm 17 | "Everyone" leaves out sheep |
| Altar + The miller shall not die + The miller shall not change | harm 35 | Nobody walks to a burnt chapel |
| Altar + The ringer shall not die + The ringer shall not change | harm 45 | The crown still counts on a burning altar |
| the miller shall kneel | harm 65 | Fire doesn't hurt a wolf inside a burning building |
| King + four shall kneel + The demon shall not enter the keep | harm 10 | People keep walking while something else burns |
| Bell + The bell shall toll | harm 70 | The crown can be taken back once the bell has tolled |
| Bell + No roof shall burn + The demon shall not enter the *[belfry, chapel]* (both) | harm 60 | The wolf can silence the bell by killing the ringer in hour 8 |

Cheapest airtight contract:

- **With all 36 clauses: 22 words.** Three contracts tie. Each is King + No roof shall burn, plus one of these pairs. They also check that "no one" leaves out the wolf.
  - No one shall die + No one shall change
  - No one shall die + Nothing living shall change
  - Nothing living shall die + No one shall change
- **With the test level's words: 24 words.** Those are the 27 clauses without "change", "no one" or "nothing". Only King + four shall kneel + No roof shall burn does it.

#### Two demons

| Contract | Result | What it checks |
|---|---|---|
| King + four shall kneel + No roof shall burn | airtight | A place lit and put out within the hour counts as burnt |
| King + four shall kneel + The mill shall not burn | harm 10 | Idle hands: airtight for one demon, but not for two |
| King + Nothing living shall die + Nothing living shall change | harm 20 | One demon lights the wood, the other puts it out, and the wolf never stirs. Impossible for one demon |
| King + four shall kneel + No roof shall burn + The demon shall not enter the wood | impossible | The clause binds both demons |
| The wood shall not burn + The demon shall not enter the *[keep, mill, belfry, chapel]* (all 4) | harm 50 | Both demons start in the square |
| King + The *[miller, ringer, child]* shall not die (all 3) + Nothing living shall change | harm 25 | A king slain after he is crowned still wears the crown |
| Altar + the child shall kneel + No one shall die + No one shall change | impossible | Kneeling in a burnt chapel doesn't count |
| Nothing living shall die + The demon shall not enter the *[keep, chapel]* (both) | harm 49 | The bell can't toll in a burnt belfry, even if the ringer never left |

#### Rules the results can't check

Getting one of these wrong changed no result in any contract tried, so give each a small test of its own. The last three need two demons.

- The fire spreads before the wolf acts.
- Only the burning wood makes the wolf flee. A burning building doesn't.
- People flee an old fire as well as a new one, because fires go out only after people have reacted.
- Someone who flees doesn't also walk in the same hour.
- A fire goes out by itself at the end of the hour after it started.
- A burnt place can't be lit again.
- The bell tolls only if the ringer is in the belfry.
- The crown can be set down anywhere.
- The king can't put the crown on in a burning or burnt chapel.
- The crown can't be taken off the king.
- Somebody turned and killed within one hour has not changed.
- The same demon acts first every hour.
- One demon can't take the crown from the other.
- People don't react to a fire that was lit and put out within the same hour.
