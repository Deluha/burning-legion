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
    expect(stdout).toMatch(/everyone shall kneel in the chapel\.\n {4}Nobody was left who fitted the description: /);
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
