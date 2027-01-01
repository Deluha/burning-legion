# To the Letter

*Working title. The game is being built. [One level can be played now.](https://deluha.github.io/burning-legion/)*

A puzzle game about binding demons with contracts. The demon obeys every word you write, and it does as much harm as your wording allows.

> **You write:** When the bell tolls, the crown shall lie upon the altar.
>
> **The demon:** makes sure the bell never tolls.

Nobody scripts the demon's tricks. It searches every possible future of a small village for the worst one your contract permits. You win when that search proves there isn't one.

The plan has three phases: a browser game, then Android and iOS apps, then accounts with many more demons and levels.

- [Roadmap](ROADMAP.md): what gets built, in what order, and what comes next
- [Design](docs/DESIGN.md): how the game works and why

## Working on it

You need [Node](https://nodejs.org/) 22.13 or newer.

```
npm ci
npm run check
```

That checks the types, the code style, every test and the build. The slowest test only runs on GitHub. To run it too, use `CI=1 npm test`.

To play, run `npm run dev` and open the address it prints.

To see how long the demon's search takes on a device, open `measure.html` at the same address.

After changing anything players see, also test it in a real browser. The first line is only needed once:

```
npx playwright install chromium
npm run test:browser
```

GitHub runs the same tests in WebKit too, which is what every browser on an iPhone is built on.

## Checking a level

This finds every airtight contract that fits on a level's page. It fails if there is none, or if the level file is wrong about how many words the cheapest has:

```
npm run level -- levels/crown-in-the-thorns.json
```

Add clauses to see what the demon makes of them. It tells the plan and how each clause was kept, or which clauses clash:

```
npm run level -- levels/crown-in-the-thorns.json "The bell shall toll." "No roof shall burn."
```

## Inspiration and licence

The idea is loosely inspired by the Burning Legion of the Warcraft universe. This is an independent project. It isn't affiliated with or endorsed by Blizzard Entertainment, and the game uses none of Blizzard's names, art or lore.

Released under the [MIT licence](LICENSE), except for the two typefaces in `web/fonts`. EB Garamond and Uncial Antiqua belong to their authors and come under the [SIL Open Font License](web/public/font-licences.txt).
