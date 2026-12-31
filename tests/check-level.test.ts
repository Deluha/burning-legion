/** The command-line tool, run the way a level author runs it. */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { levelData } from './support.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = 'levels/crown-in-the-thorns.json';
let folder: string;
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'to-the-letter-'));
});
afterAll(() => rmSync(folder, { recursive: true }));

function run(...args: string[]) {
  const flags = ['--experimental-strip-types', '--disable-warning=ExperimentalWarning'];
  const { status, stdout, stderr } = spawnSync(
    process.execPath, [...flags, 'tools/check-level.ts', ...args], { cwd: root, encoding: 'utf8' },
  );
  return { status, stdout, stderr };
}

function runOn(name: string, changes: object, ...args: string[]) {
  const path = join(folder, `${name}.json`);
  writeFileSync(path, JSON.stringify({ ...levelData, ...changes }));
  return run(path, ...args);
}

const ALTAR = 'When the pact ends, the crown shall lie upon the altar.';
const FOUR = 'When the pact ends, four shall kneel in the chapel.';

describe('the level checker', () => {
  it('lists the airtight contracts that fit on the page', () => {
    const { status, stdout, stderr } = run(file);
    expect(stderr).toBe('');
    expect(stdout).toContain('24 words: When the pact ends, the king shall wear the crown. ' + `${FOUR} No roof shall burn.`);
    expect(status).toBe(0);
  });

  it('fails a level whose page is too short, and says what would fit', () => {
    const { status, stdout } = runOn('short-page', { page: 23 });
    expect(stdout).toMatch(/No airtight contract fits on the page[^]*The cheapest would be:\n {2}24 words/);
    expect(status).toBe(1);
  });

  it('fails a level that is wrong about its cheapest contract', () => {
    const { status, stdout } = runOn('wrong-cheapest', { cheapest: 23 });
    expect(stdout).toContain('The level file says "cheapest": 23, but it must be 24.');
    expect(status).toBe(1);
  });

  it('names the two clauses that clash in the impossible contract', () => {
    const { status, stdout } = run(file, ALTAR, 'No roof shall burn.', FOUR);
    expect(stdout).toContain('Impossible: no future keeps every clause.');
    expect(stdout).toContain(`These 2 clauses clash:\n  ${ALTAR}\n  ${FOUR}\n`);
    expect(status).toBe(0);
  });

  it('tells the plan and how each clause was kept', () => {
    const { stdout } = run(file, ALTAR, 'No roof shall burn.', 'When the pact ends, everyone shall kneel in the chapel.');
    expect(stdout).toContain('Leaky: the demon can do 40 harm.');
    expect(stdout).toMatch(/Hour \d+: the wolf flees from the wood to the square, because /);
    expect(stdout).toMatch(/everyone shall kneel in the chapel\.\n {4}The description no longer fitted: /);
  });

  it('says when a contract is too long for the page', () => {
    const texts = [ALTAR, FOUR, 'The bell shall toll.', 'The wolf shall not die.'];
    expect(run(file, ...texts).stdout).toContain('It is too long for the page.');
    expect(run(file, ALTAR).stdout).not.toContain('too long');
  });

  it('never calls an unfinished check a proof', () => {
    const village = { ...levelData.village, demons: { ...levelData.village.demons, count: 2 } };
    const checked = runOn('two-demons', { village });
    expect(checked.stdout).toMatch(/Gave up after 1 searches, so nothing is known/);
    expect(checked.stdout).not.toContain('Proved');
    expect(checked.status).toBe(1);
    const tried = runOn('two-demons', { village }, 'The bell shall toll.');
    expect(tried.stdout).toContain('Too big');
    expect(tried.status).toBe(1);
  });

  it('tells two demons apart', () => {
    const { village } = levelData;
    const short = { ...village, hours: 4, bell: { ...village.bell, hour: 2 }, demons: { ...village.demons, count: 2 } };
    const { stdout } = runOn('short-pact', { village: short }, 'The demon shall not enter the mill.');
    expect(stdout).toMatch(/Hour \d: demon 1 /);
    expect(stdout).toMatch(/Hour \d: demon 2 /);
  });

  it('refuses a level without a brief, or whose opening could not stand on the page', () => {
    const refused = (changes: object, why: string) =>
      expect(runOn('opening', changes)).toMatchObject({ status: 2, stderr: expect.stringContaining(why) });
    refused({ brief: ' ' }, 'the level needs a brief');
    refused({ opening: ['Nothing shall burn.'] }, 'the opening says "Nothing shall burn.", which these words can\'t make');
    refused({ opening: [FOUR, FOUR] }, 'twice');
    refused({ opening: [ALTAR], page: 10, cheapest: 10 }, 'the opening has 11 words, but the page only has room for 10');
  });

  it('explains what is wrong with its input', () => {
    expect(run()).toMatchObject({ status: 2, stderr: expect.stringContaining('Usage:') });
    expect(run('levels/nowhere.json')).toMatchObject({ status: 2, stderr: expect.stringContaining("Can't read") });
    expect(run('README.md')).toMatchObject({ status: 2, stderr: expect.stringContaining('is not a level') });
    expect(runOn('no-village', { village: undefined })).toMatchObject({
      status: 2, stderr: expect.stringContaining('damaged or incomplete'),
    });
    expect(run(file, 'Nothing shall burn.')).toMatchObject({
      status: 2, stderr: expect.stringContaining('No roof shall burn.'),
    });
  });
});
