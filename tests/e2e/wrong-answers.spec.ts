import { expect, test, type Page } from '@playwright/test';
import {
  checkSolution,
  getTestCases,
  slotAccepts,
  type Placement,
} from '../../src/features/simulation';
import {
  changeBoard,
  initialPlacementFor,
  LEVELS,
  muteGame,
  solutionFor,
  unlockUpTo,
  type LevelData,
} from './helpers';

/**
 * Bug check: after a wrong "Test circuit", the question on screen (the row, its goal and the
 * switches) must stay exactly the same. Plays a wrong answer and then the right one on every level.
 */

const isBoss = (level: LevelData) =>
  LEVELS.filter((other) => other.world === level.world).at(-1) === level;

/** The row the level opens on: the first one where a bulb must be ON. */
function startRow(level: LevelData): number {
  const cases = getTestCases(level as never);
  return Math.max(
    0,
    cases.findIndex((c) => Object.values(c.targets).includes(1)),
  );
}

/**
 * A wrong answer for the level, or null if the toolbox can only build the right one.
 * Picks one that is right on the row on screen but wrong elsewhere when it can: that is the
 * case that used to move the board to another row.
 */
function wrongPlacementFor(level: LevelData): Placement | null {
  const circuit = level as never;
  const open = [...level.slots].filter((slot) => !slot.fixedGate);
  const left = new Map(level.toolbox.map((item) => [item.gate, item.count] as const));
  const wrong: Placement[] = [];
  const placement: Placement = {};
  const search = (index: number): void => {
    if (index === open.length) {
      if (!checkSolution(circuit, placement).solved) wrong.push({ ...placement });
      return;
    }
    for (const [gate, count] of left) {
      if (count === 0 || !slotAccepts(circuit, open[index].id, gate as never)) continue;
      left.set(gate, count - 1);
      placement[open[index].id] = gate as never;
      search(index + 1);
      delete placement[open[index].id];
      left.set(gate, count);
    }
  };
  search(0);
  const row = startRow(level);
  return wrong.find((p) => checkSolution(circuit, p).cases[row]?.passed) ?? wrong[0] ?? null;
}

/** What the player sees as the question: the row strip (without the ✓/✗) and every switch. */
async function question(page: Page): Promise<string> {
  const strip = page.locator('p', { hasText: /^Row \d+ of \d+/ });
  const row = (await strip.count())
    ? (await strip.first().innerText()).replace(/[✓✗]/g, '').trim()
    : '';
  const switches = await page
    .getByRole('switch')
    .evaluateAll((items) => items.map((item) => `${item.getAttribute('aria-label')}`));
  return `${row} | ${switches.join(', ')}`;
}

test.beforeEach(async ({ page }) => muteGame(page));

for (const level of LEVELS.filter((level) => !isBoss(level))) {
  test(`${level.id} keeps the same question after a wrong answer`, async ({ page }) => {
    const wrong = wrongPlacementFor(level);
    test.skip(!wrong, 'The toolbox can only build the right answer here.');
    await unlockUpTo(page, level.id);
    await page.goto(`/level/${level.id}`);
    await expect(page.getByRole('heading', { name: level.title.en })).toBeVisible();

    const initial = initialPlacementFor(level);
    const before = await question(page);
    await changeBoard(page, level, initial, { ...initial, ...wrong! });
    await page.getByRole('button', { name: /test circuit/i }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('status')).toContainText(/wrong|not quite/i);
    expect(await question(page)).toBe(before);

    await changeBoard(page, level, { ...initial, ...wrong! }, solutionFor(level));
    expect(await question(page)).toBe(before);
    await page.getByRole('button', { name: /test circuit/i }).click();
    await expect(page.getByRole('dialog')).toContainText('Circuit complete!');
  });
}

for (const boss of LEVELS.filter(isBoss)) {
  test(`District ${boss.world} boss keeps the same round after a wrong attack`, async ({
    page,
  }) => {
    await unlockUpTo(page, boss.id);
    await page.goto(`/level/${boss.id}`);
    await page.getByRole('button', { name: /fight/i }).click();

    for (let round = 0; round < 4; round++) {
      if (await page.getByRole('dialog').isVisible()) break;
      const title = page.locator('span', {
        hasText: new RegExp(`^(${LEVELS.map((l) => l.title.en).join('|')})$`),
      });
      await expect(title.first()).toBeVisible();
      const name = await title.first().innerText();
      const level = LEVELS.find((l) => l.title.en === name)!;
      const initial = initialPlacementFor(level);
      const wrong = wrongPlacementFor(level);
      let board = initial;

      if (wrong) {
        const before = await question(page);
        board = { ...initial, ...wrong };
        await changeBoard(page, level, initial, board);
        await page.getByRole('button', { name: /attack/i }).click();
        await page.waitForTimeout(400);
        await expect(title.first()).toHaveText(name);
        expect(await question(page)).toBe(before);
      }

      await changeBoard(page, level, board, solutionFor(level));
      await page.getByRole('button', { name: /attack/i }).click();
      await page.waitForTimeout(1500);
    }

    await expect(page.getByRole('dialog')).toContainText(/defeated/i);
  });
}
