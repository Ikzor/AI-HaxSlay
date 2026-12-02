import { describe, expect, it } from 'vitest';
import { config } from '../src/config/gameConfig';
import { buyCastle, buyUnit, defence, moveUnit, unitTargets } from '../src/rules/actions';
import { endTurn } from '../src/rules/game';
import { key } from '../src/rules/hex';
import { createTerritories, territoryAt } from '../src/rules/territories';
import type { GameState, Piece } from '../src/rules/types';

const unit = (strength: number, moved = false): Piece => ({ type: 'unit', strength, moved });

/** Een rij hexen; per teken de eigenaar. In een lang gebied staat de hoofdstad op de 2e hex. */
function row(owners: string, round = 2): GameState {
  const hexes = new Map(
    [...owners].map((o, q) => [key(q, 0), { q, r: 0, owner: Number(o), tree: false }]),
  );
  const territories = createTerritories(hexes, config);
  return { hexes, territories, currentPlayer: 0, round, random: 1, notices: [] };
}
const at = (s: GameState, q: number) => s.hexes.get(key(q, 0))!;
const land = (s: GameState, q: number) => territoryAt(s.territories, key(q, 0))!;

describe('verdediging', () => {
  it('beschermt de hex zelf en eigen buren', () => {
    const s = row('000111');
    expect(defence(s, config, key(4, 0))).toBe(1); // hoofdstad
    expect(defence(s, config, key(3, 0))).toBe(1); // buur van de hoofdstad
    at(s, 5).piece = unit(3);
    expect(defence(s, config, key(4, 0))).toBe(3);
    expect(defence(s, config, key(3, 0))).toBe(1);
  });

  it('een boer kan niet naast een hoofdstad aanvallen, een speerman wel', () => {
    const s = row('000111');
    expect(unitTargets(s, config, land(s, 0), 1).has(key(3, 0))).toBe(false);
    expect(unitTargets(s, config, land(s, 0), 2).has(key(3, 0))).toBe(true);
  });

  it('een kasteel houdt een speerman tegen', () => {
    const s = row('000111');
    at(s, 3).piece = { type: 'castle' };
    expect(unitTargets(s, config, land(s, 0), 2).has(key(3, 0))).toBe(false);
    expect(unitTargets(s, config, land(s, 0), 3).has(key(3, 0))).toBe(true);
  });

  it('in ronde 1 mag je standaard al aanvallen', () => {
    const s = row('000111', 1);
    expect(unitTargets(s, config, land(s, 0), 4).has(key(3, 0))).toBe(true);
  });

  it('met de regel uit kan dat in ronde 1 niet', () => {
    const cfg = { ...config, rules: { ...config.rules, attackInFirstRound: false } };
    const s = row('000111', 1);
    expect(unitTargets(s, cfg, land(s, 0), 4).has(key(3, 0))).toBe(false);
    s.round = 2;
    expect(unitTargets(s, cfg, land(s, 0), 4).has(key(3, 0))).toBe(true);
  });
});

describe('kopen en bewegen', () => {
  it('kost goud en verandert de oude stand niet', () => {
    const s = row('00000');
    const after = buyUnit(s, config, key(0, 0), key(0, 0));
    expect(land(after, 0).money).toBe(20 - 10);
    expect(at(after, 0).piece).toEqual(unit(1));
    expect(at(s, 0).piece).toBeUndefined();
    expect(() => buyCastle(after, config, key(0, 0), key(1, 0))).toThrow();
  });

  it('weigert kopen in een gebied van een ander', () => {
    expect(() => buyUnit(row('000111'), config, key(3, 0), key(3, 0))).toThrow();
  });

  it('bewegen in eigen gebied mag vaker, een boom kappen kost de actie', () => {
    const s = row('00000');
    at(s, 0).piece = unit(1);
    at(s, 4).tree = true;
    const moved = moveUnit(s, config, key(0, 0), key(2, 0));
    expect(at(moved, 2).piece).toEqual(unit(1));
    const chopped = moveUnit(moved, config, key(2, 0), key(4, 0));
    expect(at(chopped, 4).tree).toBe(false);
    expect(() => moveUnit(chopped, config, key(4, 0), key(2, 0))).toThrow();
  });

  it('voegt eenheden samen tot maximaal sterkte 4', () => {
    const s = row('00000');
    at(s, 0).piece = unit(2);
    at(s, 2).piece = unit(2);
    at(s, 3).piece = unit(3);
    expect(at(moveUnit(s, config, key(0, 0), key(2, 0)), 2).piece).toEqual(unit(4));
    expect(() => moveUnit(s, config, key(0, 0), key(3, 0))).toThrow();
  });

  it('eenheden mogen weer bij de volgende eigen beurt', () => {
    let s = row('00011');
    at(s, 0).piece = unit(1, true);
    s = endTurn(endTurn(s, config), config);
    expect(at(s, 0).piece).toEqual(unit(1));
  });
});

describe('veroveren', () => {
  it('voegt gebieden samen en telt het goud op', () => {
    const s = row('00100');
    at(s, 1).piece = unit(2);
    const total = land(s, 0).money + land(s, 3).money;
    const after = moveUnit(s, config, key(1, 0), key(2, 0));
    expect(after.territories).toHaveLength(1);
    expect(after.territories[0].money).toBe(total);
    expect(at(after, 2).piece).toEqual(unit(2, true));
  });

  it('splitst een gebied: het deel met de hoofdstad houdt het goud', () => {
    const s = row('0011111');
    // Speler 0 krijgt een tweede stuk naast hex 4 en snijdt daar speler 1 in tweeen.
    s.hexes.set(key(4, -1), { q: 4, r: -1, owner: 0, tree: false });
    s.hexes.set(key(3, -1), { q: 3, r: -1, owner: 0, tree: false });
    s.territories = createTerritories(s.hexes, config);
    const enemy = land(s, 2);
    enemy.capital = key(2, 0);
    const money = enemy.money;
    const own = territoryAt(s.territories, key(4, -1))!;
    s.hexes.get(own.hexes[0])!.piece = unit(1);
    const after = moveUnit(s, config, own.hexes[0], key(4, 0));
    expect(land(after, 2).money).toBe(money);
    expect(land(after, 5).capital).not.toBeNull();
    expect(land(after, 5).money).toBe(0);
  });

  it('een veroverde hoofdstad verliest zijn goud', () => {
    const s = row('000111');
    land(s, 3).capital = key(3, 0);
    at(s, 0).piece = unit(2);
    const after = moveUnit(s, config, key(0, 0), key(3, 0));
    expect(land(after, 4).money).toBe(0);
    expect(land(after, 4).capital).not.toBeNull();
  });
});
