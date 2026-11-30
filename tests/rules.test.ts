import { describe, expect, it } from 'vitest';
import { config } from '../src/config/gameConfig';
import { endTurn, newGame } from '../src/rules/game';
import { key } from '../src/rules/hex';
import { createTerritories, findGroups, income } from '../src/rules/territories';
import type { Hex } from '../src/rules/types';

function board(list: [number, number, number, boolean?][]): Map<string, Hex> {
  return new Map(list.map(([q, r, owner, tree = false]) => [key(q, r), { q, r, owner, tree }]));
}

describe('kaart', () => {
  it('geeft met dezelfde seed dezelfde kaart', () => {
    expect([...newGame(config, 7).hexes]).toEqual([...newGame(config, 7).hexes]);
  });

  it('is een eiland uit een stuk, eerlijk verdeeld', () => {
    for (let seed = 0; seed < 50; seed++) {
      const { hexes } = newGame(config, seed);
      const asOnePlayer = new Map([...hexes].map(([k, h]) => [k, { ...h, owner: 0 }]));
      expect(findGroups(asOnePlayer)).toHaveLength(1);
      const counts = config.players.map((_, p) => [...hexes.values()].filter((h) => h.owner === p).length);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
  });
});

describe('gebieden', () => {
  it('voegt alleen aangrenzende hexen van dezelfde eigenaar samen', () => {
    const groups = findGroups(board([[0, 0, 0], [1, 0, 0], [2, 0, 1], [3, 0, 0]]));
    expect(groups.map((g) => g.length).sort()).toEqual([1, 1, 2]);
  });

  it('geeft alleen gebieden vanaf 2 hexen een hoofdstad en geld', () => {
    const [big, small] = createTerritories(board([[0, 0, 0], [1, 0, 0], [5, 0, 0]]), config);
    expect(big.capital).not.toBeNull();
    expect(big.money).toBe(2 * config.startMoneyPerHex);
    expect(small.capital).toBeNull();
    expect(small.money).toBe(0);
  });

  it('zet de hoofdstad nooit onder een boom', () => {
    const hexes = board([[0, 0, 0, true], [1, 0, 0, true]]);
    const [t] = createTerritories(hexes, config);
    expect(hexes.get(t.capital!)!.tree).toBe(false);
  });

  it('telt geen inkomen voor hexen met een boom', () => {
    const hexes = board([[0, 0, 0], [1, 0, 0], [2, 0, 0, true]]);
    const [t] = createTerritories(hexes, config);
    expect(income(t, hexes, config)).toBe(2);
  });
});

describe('beurten', () => {
  it('betaalt inkomen vanaf ronde 2, aan het begin van de eigen beurt', () => {
    let state = newGame(config, 1);
    const start = state.territories.map((t) => t.money);
    for (let i = 1; i < config.players.length; i++) state = endTurn(state, config);
    expect(state.territories.map((t) => t.money)).toEqual(start);

    state = endTurn(state, config);
    expect(state.round).toBe(2);
    expect(state.currentPlayer).toBe(0);
    state.territories.forEach((t, i) => {
      const extra = t.owner === 0 ? income(t, state.hexes, config) : 0;
      expect(t.money).toBe(start[i] + extra);
    });
  });
});
