import { describe, expect, it } from 'vitest';
import { config } from '../src/config/gameConfig';
import { buyUnit, moveUnit } from '../src/rules/actions';
import { key } from '../src/rules/hex';
import { actingUnits, buyingCapitals, economy } from '../src/rules/summary';
import { createTerritories, territoryAt } from '../src/rules/territories';
import type { GameState, Piece } from '../src/rules/types';

const unit = (strength: number, moved = false): Piece => ({ type: 'unit', strength, moved });
function row(owners: string): GameState {
  const hexes = new Map(
    [...owners].map((o, q) => [key(q, 0), { q, r: 0, owner: Number(o), tree: false }]),
  );
  const territories = createTerritories(hexes, config);
  return { hexes, territories, currentPlayer: 0, round: 2, random: 1, notices: [] };
}
const at = (s: GameState, q: number) => s.hexes.get(key(q, 0))!;
const land = (s: GameState, q: number) => territoryAt(s.territories, key(q, 0))!;

describe('overzicht van een gebied', () => {
  it('splitst inkomen en onderhoud uit', () => {
    const s = row('00000'); // 20 goud, hoofdstad op hex 1
    at(s, 4).tree = true;
    at(s, 0).piece = unit(1);
    at(s, 2).piece = unit(1);
    at(s, 3).piece = unit(2);
    const e = economy(land(s, 0), s.hexes, config);
    expect(e).toMatchObject({ hexes: 5, treeHexes: 1, money: 20, income: 4, upkeep: 10, after: 14 });
    expect(e.wages).toEqual([
      { strength: 1, count: 2, cost: 4 },
      { strength: 2, count: 1, cost: 6 },
    ]);
    expect(e.bankrupt).toBe(false);
  });

  it('waarschuwt als het onderhoud niet te betalen is', () => {
    const s = row('00000');
    at(s, 0).piece = unit(4); // 54 per beurt
    land(s, 0).money = 5;
    const e = economy(land(s, 0), s.hexes, config);
    expect(e.after).toBe(5 + 5 - 54);
    expect(e.bankrupt).toBe(true);
  });

  it('een gebied zonder onderhoud is nooit bankroet', () => {
    const s = row('00000');
    land(s, 0).money = 0;
    expect(economy(land(s, 0), s.hexes, config).bankrupt).toBe(false);
  });
});

describe('wat kan er nog deze beurt', () => {
  it('telt eenheden die nog niet gehandeld hebben', () => {
    const s = row('0000011');
    at(s, 0).piece = unit(1);
    at(s, 2).piece = unit(1, true); // heeft al gehandeld
    at(s, 5).piece = unit(1); // van een ander
    expect(actingUnits(s, config)).toEqual([key(0, 0)]);
  });

  it('een eenheid zonder enig doel telt niet mee', () => {
    const s = row('00'); // hex 0 is de hoofdstad, hex 1 is het enige vrije veld
    at(s, 1).piece = unit(1);
    expect(actingUnits(s, config)).toEqual([]);
  });

  it('telt hoofdsteden met genoeg goud om iets te kopen', () => {
    const s = row('00000111');
    expect(buyingCapitals(s, config)).toEqual([land(s, 0).capital]);
    land(s, 0).money = 9;
    expect(buyingCapitals(s, config)).toEqual([]);
  });
});

describe('sterkere eenheid kopen', () => {
  it('kost niveau keer de prijs van een boer', () => {
    const s = row('00000');
    const speer = buyUnit(s, config, key(1, 0), key(0, 0), 2);
    expect(at(speer, 0).piece).toEqual(unit(2));
    expect(land(speer, 0).money).toBe(20 - 20);
  });

  it('weigert als je het niet kunt betalen of het niveau niet bestaat', () => {
    const s = row('00000');
    expect(() => buyUnit(s, config, key(1, 0), key(0, 0), 3)).toThrow();
    expect(() => buyUnit(s, config, key(1, 0), key(0, 0), 5)).toThrow();
    expect(() => buyUnit(s, config, key(1, 0), key(0, 0), 0)).toThrow();
  });

  it('voegt samen met een eigen eenheid tot hooguit sterkte 4', () => {
    const s = row('00000');
    land(s, 0).money = 40;
    at(s, 0).piece = unit(1);
    expect(at(buyUnit(s, config, key(1, 0), key(0, 0), 2), 0).piece).toMatchObject({ strength: 3 });
    expect(() => buyUnit(s, config, key(1, 0), key(0, 0), 4)).toThrow();
  });

  it('een gekochte eenheid kan nog gewoon bewegen', () => {
    const s = row('00000');
    const bought = buyUnit(s, config, key(1, 0), key(0, 0), 1);
    expect(at(moveUnit(bought, config, key(0, 0), key(2, 0)), 2).piece).toEqual(unit(1));
  });
});
