# The first playtest

This is the owner's part of step 1.5 in the [roadmap](../ROADMAP.md). It decides whether the game goes on as it is.

- The game: <https://deluha.github.io/burning-legion/>
- The page that measures a phone: <https://deluha.github.io/burning-legion/measure.html>

## Put the game online

1. In the repository on GitHub, open Settings, then Pages. Under "Build and deployment", set the source to "GitHub Actions".
2. Open Actions, choose "Publish" on the left, press "Run workflow" and run it on main. Switching Pages on publishes nothing by itself.
3. When the run has a green tick, open the game's address above.

After that, every change that reaches main is published by itself.

## Measure a phone

1. Open the measuring page on an ordinary phone, not the newest one you can find. Turn battery saving off.
2. Type in the model, press "Start measuring", and leave the page open with the screen on until it says "Done."
3. Copy the numbers and send them to the dev session. If the page crashes or never finishes, say so and send what it showed. That is a result too.

Done on 2027-01-01 with two Android phones. The numbers are in the [design document](DESIGN.md#speed). An iPhone or a cheap phone is still welcome, for example from someone who has finished the playtest.

## Watch five people

Pick people who have never seen the game or heard how it works. Watch one at a time, each on a phone. Allow about 30 minutes, and stop earlier if they want to.

Say only this: "This is an unfinished game. I'm testing the game, not you. Please think aloud. I can't help you, but I'm interested in everything you say." Then hand over the phone with the game open. Reload the page before each person, or they will see how the last one ended.

While they play, don't explain, hint, nod or point, even if they are stuck. If they ask something, answer "What would you try?" Write down where they get stuck and what they say.

When they have won or given up, ask these questions, in this order:

1. "What are you trying to do in this game?"
2. "Think of the first contract you sealed. Why was the demon allowed to do what it did?"
3. "Is there anything you would like to do now?" Don't offer another level. If nothing comes, ask: "There is only this one level so far. How do you feel about that?"

## What to note

Use a number for each person and leave out names, because this repository is public.

| Person | Solved it? | Minutes | Contracts sealed, roughly | Could explain the first plan? | Asked for another level? | Where they got stuck, in their words |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |

- **Solved it** means that the game said "Your contract is airtight" without any help from you.
- **Could explain** means that they said in their own words that the contract never forbade it. If they sealed it as they found it, it only asks for the crown to be on the altar, so everything else was allowed. If they changed it first, note what it said.
- **Asked for another level** means that they brought it up, or clearly wanted one when they heard there is only one.

The game goes on if at least three of the five did all three. If not, the notes in the last column show what to rework before testing again with new people.
