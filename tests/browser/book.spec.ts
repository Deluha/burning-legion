/** Plays the test level in a real browser. */
import { expect, test, type Page } from '@playwright/test';

const KING = ['when the pact ends', 'the king', 'shall', 'wear the crown'];
const FOUR = ['when the pact ends', 'four', 'shall', 'kneel in the chapel'];
const ALTAR = ['when the pact ends', 'the crown', 'shall', 'lie upon the altar'];
const ROOFS = ['no roof', 'shall', 'burn'];
const OPENING = 'When the pact ends, the crown shall lie upon the altar.';
const MILL = ['the mill', 'shall not', 'burn'];

const tile = (page: Page, word: string) =>
  page.getByRole('group', { name: 'Words' }).getByRole('button', { name: word, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const verdict = (page: Page) => page.locator('#verdict');

async function write(page: Page, ...clauses: string[][]) {
  for (const word of clauses.flat()) await tile(page, word).click();
}

/** Goes to the end of this hour, whatever the story is doing. */
const goTo = (page: Page, hour: number) => page.getByRole('slider', { name: 'Hour' }).fill(String(hour));
const picture = (page: Page) => page.getByRole('img');

/** Opens the game and strikes out what somebody else has written. */
async function openEmpty(page: Page) {
  await page.goto('/');
  await button(page, `Strike out: ${OPENING}`).click();
  await expect(page.locator('#count')).toHaveText('0 of 26 words');
}

async function seal(page: Page, says: string) {
  await button(page, 'Seal the contract').click();
  await expect(verdict(page)).toHaveText(says);
}

test.describe('on a phone 360 pixels wide', () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

  test('the level can be finished by touch', async ({ page }) => {
    await page.goto('/');
    await button(page, 'Read the contract').tap();
    await expect(page.getByRole('heading', { name: 'Your contract', exact: true })).toBeInViewport();
    await page.waitForTimeout(600); // The first half second after the jump doesn't count, in case of a double tap.
    await button(page, `Strike out: ${OPENING}`).tap();
    for (const word of [KING, FOUR, ROOFS].flat()) await tile(page, word).tap();
    await expect(page.locator('#count')).toHaveText('24 of 26 words');
    await button(page, 'Seal the contract').tap();
    await expect(verdict(page)).toHaveText('Your contract is airtight');
    await expect(verdict(page)).toBeInViewport();
    await expect(page.getByText('No shorter contract is airtight.')).toBeVisible();
  });

  test('nothing sticks out, and every button is big enough for a finger', async ({ page }) => {
    await openEmpty(page);
    const check = async () => {
      const width = await page.evaluate('document.documentElement.scrollWidth');
      expect(width).toBeLessThanOrEqual(360);
      for (const each of await page.getByRole('button').all()) {
        const box = (await each.boundingBox())!;
        expect(box.height, await each.innerText()).toBeGreaterThanOrEqual(44);
        expect(box.width, await each.innerText()).toBeGreaterThanOrEqual(44);
      }
    };
    await check();
    await write(page, ALTAR, ROOFS);
    await seal(page, 'Your contract leaks');
    await check();
    // Someone who needs text twice as large.
    await page.addStyleTag({ content: ':root { font-size: 212.5% !important; }' });
    await check();
  });
});

for (const anchoring of ['auto', 'none']) {
  test(`the tiles stay under the finger when a clause is finished (scroll anchoring: ${anchoring})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openEmpty(page);
    // Not every browser keeps the page still by itself.
    await page.addStyleTag({ content: `* { overflow-anchor: ${anchoring} !important; }` });
    await write(page, ALTAR);
    await seal(page, 'Your contract leaks');
    await write(page, ROOFS.slice(0, 2));
    const top = async () => (await tile(page, 'burn').boundingBox())!.y;
    const before = await top();
    await tile(page, 'burn').click();
    await expect(page.locator('#count')).toHaveText('15 of 26 words');
    expect(Math.abs((await top()) - before)).toBeLessThan(3);
  });
}

test('the level can be finished with only a keyboard', async ({ page }) => {
  await page.goto('/');
  const focused = page.locator(':focus');
  /** Presses Tab until this button has the focus, the way a player would. */
  const press = async (name: string) => {
    for (let i = 0; i < 60; i++) {
      // In one step, because the focus may be about to move.
      const label = await page.evaluate('document.activeElement.ariaLabel ?? document.activeElement.innerText');
      if (label === name) return page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
    }
    throw new Error(`Tab never reached "${name}"`);
  };
  await press('Read the contract');
  await expect(focused).toHaveText('Your contract');
  await page.waitForTimeout(600); // The first half second after the jump doesn't count, in case of a double tap.
  await press(`Strike out: ${OPENING}`);
  // A mistake first, so that striking out and undoing are part of it.
  for (const word of [...MILL, ...KING]) await press(word);
  await press('Undo');
  await press('wear the crown');
  await press('Strike out: The mill shall not burn.');
  await expect(focused).toHaveAttribute('aria-label', /^Strike out: When the pact ends, the king/);
  for (const word of [...FOUR, ...ROOFS]) await press(word);
  await press('Seal the contract');
  await expect(verdict(page)).toHaveText('Your contract is airtight');
  await expect(verdict(page)).toBeFocused();
  await press('Later');
  await expect(page.getByText('Hour 1 of 10')).toBeVisible();
});

test('a leaky contract shows what the demon did and how it kept each clause', async ({ page }) => {
  await openEmpty(page);
  await write(page, ALTAR, ROOFS);
  await seal(page, 'Your contract leaks');
  await expect(page.locator('.verdict')).toContainText('the most harm: 40.');
  await expect(page.locator('.note')).toHaveText([
    'I set the crown on your altar in hour 7, as you asked.', 'Not one roof burned.',
  ]);
  for (let i = 0; i < 10; i++) await button(page, 'Later').click();
  await expect(page.locator('.gone')).toContainText('Dead: king, miller, ringer, child.');
  await expect(page.locator('#harm')).toHaveText('40');
  await expect(page.locator('.lost')).toHaveText(['The king is dead.', 'The miller is dead.', 'The ringer is dead.', 'The child is dead.']);
  await expect(page.locator('.grave')).toHaveCount(4);
  await expect(picture(page)).toHaveAttribute('aria-label', /chapel: demon, crown/);

  // A note leads back to the hour it is about.
  await button(page, 'See hour 7').click();
  await expect(page.getByText('Hour 7 of 10')).toBeVisible();
  await expect(page.locator('.events')).toContainText('The demon sets the crown down in the chapel.');

  // Amending keeps the last verdict, and says that it belongs to an older contract.
  await button(page, 'Strike out: No roof shall burn.').click();
  await expect(page.locator('.verdict')).toContainText('You have changed it since.');
  await button(page, 'Undo').click();
  await expect(page.locator('.verdict')).not.toContainText('You have changed it since.');
});

test('the page opens with a contract that somebody else wrote, and it goes wrong', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.brief')).toContainText('You have captured a demon to fetch it.');
  await expect(page.locator('.clauses')).toContainText(OPENING);
  await expect(page.locator('#count')).toHaveText('11 of 26 words');
  await expect(button(page, 'Undo')).toBeDisabled();
  await seal(page, 'Your contract leaks');
  await expect(page.locator('.verdict')).toContainText('the most harm: 55.');
  await expect(page.locator('.brief')).toHaveCount(0);
});

test('an impossible contract names the clauses that clash', async ({ page }) => {
  await openEmpty(page);
  await write(page, ROOFS, ALTAR, FOUR);
  await seal(page, 'Your contract is impossible');
  await expect(page.locator('.verdict').getByRole('listitem')).toHaveText([
    'When the pact ends, the crown shall lie upon the altar.',
    'When the pact ends, four shall kneel in the chapel.',
  ]);
  await expect(button(page, 'Watch the demon')).toHaveCount(0);
  // The demon marks both, and leaves the clause that isn't to blame alone.
  await expect(page.locator('.note')).toHaveCount(2);
  await button(page, 'Amend the contract').click();
  await expect(page.getByRole('heading', { name: 'Your contract', exact: true })).toBeFocused();
});

test('the plan plays by itself once the page has burned, and can be paused and rewound', async ({ page }) => {
  await openEmpty(page);
  await write(page, ALTAR, ROOFS);
  await seal(page, 'Your contract leaks');
  await expect(page.locator('.leaf.burns')).toHaveCount(1);
  await expect(page.locator('.leaf')).toHaveCount(0);
  await expect(page.getByText('Hour 1 of 10')).toBeVisible();
  // The demon acts first, and the village answers a moment later.
  await expect(page.locator('.events')).toContainText('The demon sets fire to the wood.');
  await expect(page.locator('.events')).not.toContainText('flees');
  await expect(page.locator('.events')).toContainText('The wolf flees from the wood to the square.');
  await button(page, 'Pause').click();
  const paused = await page.locator('.events').innerText();
  await page.waitForTimeout(1500);
  expect(await page.locator('.events').innerText()).toBe(paused);
  await goTo(page, 1);
  await expect(page.getByText('Hour 1 of 10')).toBeVisible();
  await expect(picture(page)).toHaveAttribute('aria-label', /square: child\..*wood: wolf, demon, crown/);
  await goTo(page, 9);
  await button(page, 'Play').click();
  await expect(page.getByText('The pact ends.')).toBeVisible();
  await button(page, 'Play again').click();
  await expect(page.getByText('The start')).toBeVisible();
});

test('nothing moves unless a story is playing, so that a phone can rest', async ({ page }) => {
  await openEmpty(page);
  const moving = () => page.evaluate(`document.getAnimations().filter((each) => each.playState === 'running').length`);
  expect(await moving()).toBe(0);
  await button(page, 'Watch an ordinary day').click();
  await expect.poll(moving).toBeGreaterThan(0);
  await button(page, 'Pause').click();
  await expect.poll(moving).toBe(0);
});

test('the burning page is never in the way', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openEmpty(page);
  await seal(page, 'Your contract leaks');
  await expect(page.locator('.leaf.burns')).toHaveCount(1);
  await button(page, 'Later').click();
  await expect(page.getByText('Hour 1 of 10')).toBeVisible();
  await expect(page.locator('.leaf')).toHaveCount(0);
  await page.waitForTimeout(1500);
  await expect(page.getByText('Hour 1 of 10')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the demon waits on its ledge until the page is out of the way', async ({ page }) => {
  await openEmpty(page);
  await seal(page, 'Your contract leaks');
  const climb = () => page.evaluate(`document.querySelector('.climbs').getAnimations()[0]?.playState`);
  expect(await climb()).toBe('paused');
  await expect(page.locator('.leaf')).toHaveCount(0);
  expect(await climb()).not.toBe('paused');
});

test('sealing again while the page burns lays down a whole new page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openEmpty(page);
  await write(page, KING, FOUR);
  await seal(page, 'Your contract leaks');
  await expect(page.locator('.leaf.burns .sheet')).toHaveAttribute('style', /polygon/);
  await write(page, ROOFS);
  await seal(page, 'Your contract is airtight');
  await expect(page.locator('.leaf.holds')).toHaveCount(1);
  await expect(page.locator('.leaf .sheet')).not.toHaveAttribute('style', /polygon/);
});

for (const size of ['106.25%', '212.5%']) {
  test(`the buttons under the picture never move while the hours go by (text at ${size})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openEmpty(page);
    await page.addStyleTag({ content: `:root { font-size: ${size} !important; }` });
    await seal(page, 'Your contract leaks');
    await button(page, 'Later').click();
    const places = () => page.evaluate(`[...document.querySelectorAll('.stage button')].map((each) => {
      const { x, y } = each.getBoundingClientRect();
      return [Math.round(x), Math.round(y + scrollY)];
    })`);
    const before = await places();
    for (let i = 0; i < 9; i++) {
      await button(page, 'Later').click();
      expect(await places()).toEqual(before);
    }
  });
}

test('a story that is started from below the picture brings it into view', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openEmpty(page);
  const watch = button(page, 'Watch an ordinary day');
  await watch.evaluate((each) => each.scrollIntoView({ block: 'start' }));
  await expect(page.locator('.frame')).not.toBeInViewport({ ratio: 0.5 });
  await watch.click();
  await expect(page.locator('.frame')).toBeInViewport({ ratio: 0.95 });
  await expect(page.getByText('Hour 1 of 10')).toBeVisible();
});

test('nothing green appears until the demon acts', async ({ page }) => {
  await openEmpty(page);
  // Every colour that is painted, in the picture and outside it, whose green clearly outweighs the rest.
  const greens = () => page.evaluate(`[...document.querySelectorAll('body *')].flatMap((each) => {
    const style = getComputedStyle(each);
    return [style.fill, style.stroke, style.color, style.backgroundColor, style.borderLeftColor].filter((colour) => {
      const [r, g, b] = (colour.match(/[\\d.]+/g) ?? []).map(Number);
      return g > r + 20 && g > b + 20;
    });
  }).length`);
  expect(await greens()).toBe(0);
  await button(page, 'Watch an ordinary day').click();
  await goTo(page, 10);
  expect(await greens()).toBe(0);
  await seal(page, 'Your contract leaks');
  expect(await greens()).toBeGreaterThan(0);
});

test.describe('for someone who asked for less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('no page burns and nothing starts by itself', async ({ page }) => {
    await openEmpty(page);
    await seal(page, 'Your contract leaks');
    await expect(page.locator('.leaf')).toHaveCount(0);
    await expect(button(page, 'Play')).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.getByText('The start')).toBeVisible();
    expect(await page.evaluate('document.getAnimations().length')).toBe(0);
    await button(page, 'Play').click();
    await expect(page.getByText('Hour 1 of 10')).toBeVisible();
  });
});

test('an airtight contract that could be shorter says so', async ({ page }) => {
  await openEmpty(page);
  await write(page, KING, FOUR, MILL);
  await seal(page, 'Your contract is airtight');
  await expect(page.getByText('A shorter airtight contract exists.')).toBeVisible();
});

test('an ordinary day has no demon in it', async ({ page }) => {
  await openEmpty(page);
  await button(page, 'Watch an ordinary day').click();
  await expect(picture(page)).not.toHaveAttribute('aria-label', /demon/);
  await goTo(page, 10);
  await expect(picture(page)).toHaveAttribute('aria-label', /chapel: king, miller, ringer, child\./);
  await expect(picture(page)).not.toHaveAttribute('aria-label', /demon/);
  await expect(button(page, 'Later')).toHaveAttribute('aria-disabled', 'true');
  await button(page, 'Earlier').click();
  await expect(page.getByText('Hour 9 of 10')).toBeVisible();
});

test('a clause that has no room or is there already stays off the page', async ({ page }) => {
  await openEmpty(page);
  await write(page, KING, KING);
  await expect(page.getByRole('alert')).toContainText('says this already');
  await expect(button(page, 'Seal the contract')).toBeDisabled();
  for (let i = 0; i < 4; i++) await button(page, 'Undo').click();
  await write(page, FOUR, ALTAR);
  await expect(page.getByRole('alert')).toContainText('no room');
  await button(page, 'Strike out: When the pact ends, the king shall wear the crown.').click();
  await button(page, 'Write it down').click();
  await expect(page.locator('#count')).toHaveText('21 of 26 words');
});

test('the page answers while the demon reads, and the demon can be stopped', async ({ page }) => {
  // A worker that counts forever stands in for a very long search.
  await page.route('**/demon.worker*', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'let n = 0; onmessage = () => setInterval(() => postMessage({ considered: ++n * 1000 }), 5);',
  }));
  await openEmpty(page);
  await write(page, ROOFS);
  await button(page, 'Seal the contract').click();
  await expect(page.locator('#reading')).toContainText(/Futures considered: \d+,000/);
  await expect(tile(page, 'the king')).toBeDisabled();
  await button(page, 'Later').click();
  await expect(page.getByText('Hour 1 of 10')).toBeVisible();
  await page.waitForTimeout(600); // The first half second after sealing doesn't count.
  await button(page, 'Stop').click();
  await expect(page.locator('#reading')).toHaveCount(0);
  await expect(tile(page, 'the king')).toBeEnabled();
  await expect(verdict(page)).toHaveCount(0);
});

test('pressing "Seal" twice by accident still gives a verdict', async ({ page }) => {
  await openEmpty(page);
  // Near the left edge, where "Stop" appears.
  await button(page, 'Seal the contract').dblclick({ position: { x: 20, y: 20 }, delay: 0 });
  await expect(verdict(page)).toHaveText('Your contract leaks');
});

test('a demon that breaks down is reported', async ({ page }) => {
  await page.route('**/demon.worker*', (route) => route.fulfill({
    contentType: 'text/javascript', body: 'onmessage = () => { throw new Error("broken"); };',
  }));
  await openEmpty(page);
  await seal(page, 'The demon didn’t answer');
  await expect(button(page, 'Seal the contract')).toBeEnabled();
});

test('nothing is loaded from another site, and nothing goes wrong unseen', async ({ page, baseURL }) => {
  const elsewhere: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(`${baseURL}/`) && !request.url().startsWith('data:')) elsewhere.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await openEmpty(page);
  await seal(page, 'Your contract leaks');
  await expect(page.locator('.verdict')).toContainText('75');
  expect(elsewhere).toEqual([]);
  expect(errors).toEqual([]);
});
