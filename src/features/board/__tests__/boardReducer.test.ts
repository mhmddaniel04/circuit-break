import { getTestCases, slotAccepts, type Placement } from '@/features/simulation';
import { getLevel, LEVELS, type Level } from '@/levels';
import {
  boardReducer,
  createInitialState,
  firstOnRow,
  getRemaining,
  hasTruthTable,
  type BoardAction,
  type BoardState,
} from '../boardReducer';

const notLevel = getLevel('w1-l1')!; // A ─► [s1] ─► Y, needs NOT
const andLevel = getLevel('w2-l1')!; // A, B ─► [s1] ─► Y, needs AND (truth table)

function play(level: Level, ...actions: BoardAction[]): BoardState {
  return actions.reduce(
    (state, action) => boardReducer(level, state, action),
    createInitialState(level),
  );
}

describe('boardReducer', () => {
  it('starts with an empty board', () => {
    const state = createInitialState(notLevel);
    expect(state.placement).toEqual({});
    expect(state.result).toBeNull();
  });

  it('selects a gate, and selecting it again unselects it', () => {
    expect(play(notLevel, { type: 'selectGate', gate: 'NOT' }).selectedGate).toBe('NOT');
    expect(
      play(notLevel, { type: 'selectGate', gate: 'NOT' }, { type: 'selectGate', gate: 'NOT' })
        .selectedGate,
    ).toBeNull();
  });

  it('places the selected gate when a slot is clicked', () => {
    const state = play(
      notLevel,
      { type: 'selectGate', gate: 'NOT' },
      { type: 'clickSlot', slotId: 's1' },
    );
    expect(state.placement).toEqual({ s1: 'NOT' });
    expect(state.selectedGate).toBeNull(); // the only NOT is used up
  });

  it('refuses a gate with the wrong number of inputs', () => {
    const state = play(andLevel, { type: 'placeGate', slotId: 's1', gate: 'NOT' });
    expect(state.placement).toEqual({});
    expect(state.message).toEqual({ key: 'wrongInputs', gate: 'NOT', count: 1 });
  });

  it('replaces a gate and gives the old one back to the toolbox', () => {
    const state = play(
      andLevel,
      { type: 'placeGate', slotId: 's1', gate: 'OR' },
      { type: 'placeGate', slotId: 's1', gate: 'AND' },
    );
    expect(state.placement).toEqual({ s1: 'AND' });
    expect(getRemaining(andLevel, state.placement, 'OR')).toBe(1);
    expect(getRemaining(andLevel, state.placement, 'AND')).toBe(0);
  });

  it('removes a gate when its slot is clicked with nothing selected', () => {
    const state = play(
      notLevel,
      { type: 'placeGate', slotId: 's1', gate: 'NOT' },
      { type: 'clickSlot', slotId: 's1' },
    );
    expect(state.placement).toEqual({});
  });

  it('undoes the last change', () => {
    const state = play(
      andLevel,
      { type: 'placeGate', slotId: 's1', gate: 'OR' },
      { type: 'placeGate', slotId: 's1', gate: 'AND' },
      { type: 'undo' },
    );
    expect(state.placement).toEqual({ s1: 'OR' });
  });

  it('warns about empty slots instead of testing', () => {
    const state = play(notLevel, { type: 'test' });
    expect(state.result).toBeNull();
    expect(state.message).toEqual({ key: 'emptySlots', count: 1 });
  });

  it('marks the level solved with the right gate', () => {
    const state = play(
      notLevel,
      { type: 'placeGate', slotId: 's1', gate: 'NOT' },
      { type: 'test' },
    );
    expect(state.result?.solved).toBe(true);
    expect(state.message).toEqual({ key: 'solved' });
    expect(state.attempts).toBe(1);
  });

  it('keeps the same row on screen and lists the wrong rows when the circuit is wrong', () => {
    // AND level starts on row 4 (A = 1, B = 1). OR is right there, but wrong on rows 2 and 3.
    const state = play(andLevel, { type: 'placeGate', slotId: 's1', gate: 'OR' }, { type: 'test' });
    expect(state.result?.solved).toBe(false);
    expect(state.viewedCase).toBe(3);
    expect(state.message).toEqual({ key: 'wrongRows', rows: [2, 3] });
  });

  it('says notSolved on a level without a truth table', () => {
    const wrongLevel = getLevel('w2-l2')!;
    const gate = wrongLevel.toolbox[0].gate;
    const placed = play(wrongLevel, { type: 'placeGate', slotId: wrongLevel.slots[0].id, gate });
    const state = boardReducer(wrongLevel, placed, { type: 'test' });
    if (!state.result?.solved) expect(state.message).toEqual({ key: 'notSolved' });
  });

  it('clears the test result when the board changes', () => {
    const state = play(
      andLevel,
      { type: 'placeGate', slotId: 's1', gate: 'OR' },
      { type: 'test' },
      { type: 'placeGate', slotId: 's1', gate: 'AND' },
    );
    expect(state.result).toBeNull();
  });

  it('resets the board but keeps the attempt count', () => {
    const state = play(
      notLevel,
      { type: 'placeGate', slotId: 's1', gate: 'NOT' },
      { type: 'test' },
      { type: 'reset' },
    );
    expect(state.placement).toEqual({});
    expect(state.attempts).toBe(1);
  });

  it('starts truth-table levels on a row where the bulb must be ON', () => {
    expect(firstOnRow(andLevel)).toBe(3); // A = 1, B = 1
    expect(createInitialState(andLevel).viewedCase).toBe(3);
    expect(createInitialState(notLevel).viewedCase).toBe(0);
  });

  it('flips a switch to show the matching row of the truth table', () => {
    // From A = 1, B = 1 (row 3), flipping A gives A = 0, B = 1 (row 1).
    expect(play(andLevel, { type: 'toggleSource', sourceId: 'A' }).viewedCase).toBe(1);
    expect(
      play(
        andLevel,
        { type: 'toggleSource', sourceId: 'A' },
        { type: 'toggleSource', sourceId: 'B' },
      ).viewedCase,
    ).toBe(0);
  });

  it('does not flip switches on levels without a truth table', () => {
    expect(hasTruthTable(notLevel)).toBe(false);
    expect(play(notLevel, { type: 'toggleSource', sourceId: 'A' }).viewedCase).toBe(0);
  });

  it('keeps the row being viewed when a gate is placed', () => {
    const state = play(
      andLevel,
      { type: 'toggleSource', sourceId: 'B' },
      { type: 'placeGate', slotId: 's1', gate: 'AND' },
    );
    expect(state.viewedCase).toBe(2); // A = 1, B = 0
  });

  it('can show any row before the first test', () => {
    expect(play(andLevel, { type: 'viewCase', index: 0 }).viewedCase).toBe(0);
    expect(play(andLevel, { type: 'viewCase', index: 9 }).viewedCase).toBe(3);
  });
});

describe('a wrong test never changes the question', () => {
  /** Every way to fill the open slots with the level's toolbox. */
  function allPlacements(level: Level): Placement[] {
    const open = level.slots.filter((slot) => !slot.fixedGate);
    const left = new Map(level.toolbox.map((item) => [item.gate, item.count] as const));
    const found: Placement[] = [];
    const placement: Placement = {};
    const search = (index: number): void => {
      if (index === open.length) {
        found.push({ ...placement });
        return;
      }
      for (const [gate, count] of left) {
        if (count === 0 || !slotAccepts(level, open[index].id, gate)) continue;
        left.set(gate, count - 1);
        placement[open[index].id] = gate;
        search(index + 1);
        delete placement[open[index].id];
        left.set(gate, count);
      }
    };
    search(0);
    return found;
  }

  it.each(LEVELS)('$id keeps the same row, goal and switches after any wrong answer', (level) => {
    const cases = getTestCases(level);
    for (const placement of allPlacements(level)) {
      for (let row = 0; row < cases.length; row++) {
        const before: BoardState = { ...createInitialState(level), placement, viewedCase: row };
        const after = boardReducer(level, before, { type: 'test' });
        if (after.result?.solved) continue;
        expect(after.viewedCase).toBe(row);
        if (hasTruthTable(level)) {
          const wrong = after.result!.cases.flatMap((c, i) => (c.passed ? [] : [i + 1]));
          expect(after.message).toEqual({ key: 'wrongRows', rows: wrong });
        } else {
          expect(after.message).toEqual({ key: 'notSolved' });
        }
      }
    }
  });
});
