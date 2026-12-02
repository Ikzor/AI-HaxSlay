import { describe, expect, it } from 'vitest';
import { config, type Rules } from '../src/config/gameConfig';
import { castleTargets } from '../src/rules/actions';
import { endTurn, newGame } from '../src/rules/game';
import { key } from '../src/rules/hex';
import { createTerritories, territoryAt, upkeep } from '../src/rules/territories';
import { growTrees } from '../src/rules/trees';
import type { GameState, Hex, Piece } from '../src/rules/types';

const unit = (strength: number): Piece => ({ type: 'unit', strength, moved: false });
const cfgWith = (rules: Partial<Rules>, extra: Partial<typeof config> = {}) => ({
  ...config,
  ...extra,
  rules: { ...config.rules, treeGrowth: false, ...rules },
});

function stateOf(hexes: Map<string, Hex>): GameState {
  const territories = createTerritories(hexes, config);
  return { hexes, territories, currentPlayer: 0, round: 2, random: 1, notices: [] };
}
/** Een rij hexen; per teken de eigenaar. In een lang gebied staat de hoofdstad op de 2e hex. */
function row(owners: string): GameState {
  return stateOf(
    new Map([...owners].map((o, q) => [key(q, 0), { q, r: 0, owner: Number(o), tree: false }])),
  );
}
const at = (s: GameState, q: number) => s.hexes.get(key(q, 0))!;
const land = (s: GameState, q: number) => territoryAt(s.territories, key(q, 0))!;
const turns = (s: GameState, n: number, cfg: typeof config = cfgWith({})) => {
  for (let i = 0; i < n; i++) s = endTurn(s, cfg);
  return s;
};

describe('onderhoud', () => {
  it('telt 2 / 6 / 18 / 54 per eenheid', () => {
    const s = row('00000');
    [1, 2, 3, 4].forEach((strength, q) => (at(s, q).piece = unit(strength)));
    expect(upkeep(land(s, 0), s.hexes, config)).toBe(2 + 6 + 18 + 54);
    expect(upkeep(land(s, 0), s.hexes, cfgWith({ upkeep: false }))).toBe(0);
  });

  it('wordt na het inkomen betaald, aan het begin van je eigen beurt', () => {
    const s = row('00011');
    at(s, 0).piece = unit(1);
    at(s, 2).piece = unit(2);
    // 12 startgoud, +3 inkomen, -8 onderhoud
    expect(land(turns(s, 2), 0).money).toBe(12 + 3 - 8);
  });

  it('kasteel en hoofdstad kosten niets', () => {
    const s = row('00000');
    at(s, 2).piece = { type: 'castle' };
    expect(upkeep(land(s, 0), s.hexes, config)).toBe(0);
  });
});

describe('bankroet', () => {
  function broke() {
    const s = row('00011');
    at(s, 0).piece = unit(1);
    at(s, 2).piece = unit(2);
    land(s, 0).money = 1; // 1 + 3 inkomen is minder dan 8 onderhoud
    return s;
  }

  it('laat alle eenheden van het gebied sterven en graven achter', () => {
    const after = turns(broke(), 2);
    expect(at(after, 0).piece).toBeUndefined();
    expect(at(after, 2).piece).toBeUndefined();
    expect(at(after, 0).grave).toBe(true);
    expect(at(after, 2).grave).toBe(true);
    expect(after.notices).toHaveLength(1);
    expect(land(after, 0).money).toBe(4); // niets betaald, wel inkomen
  });

  it('raakt eenheden van andere spelers niet', () => {
    const s = broke();
    at(s, 4).piece = unit(1);
    expect(at(turns(s, 2), 4).piece).toEqual(unit(1));
  });

  it('een graf wordt een boom aan het begin van je volgende eigen beurt', () => {
    const after = turns(broke(), 2);
    expect(at(turns(after, 1), 0).grave).toBe(true); // andere speler was aan de beurt
    const later = turns(after, 2);
    expect(at(later, 0).grave).toBeUndefined();
    expect(at(later, 0).tree).toBe(true);
    expect(at(later, 2).tree).toBe(true);
  });

  it('een gebied zonder hoofdstad kan niets betalen', () => {
    const s = row('010');
    at(s, 0).piece = unit(1);
    const after = turns(s, 2);
    expect(at(after, 0).piece).toBeUndefined();
    expect(at(after, 0).grave).toBe(true);
  });

  it('doet niets als de regel uit staat', () => {
    const after = turns(broke(), 2, cfgWith({ upkeep: false }));
    expect(at(after, 0).piece).toEqual(unit(1));
    expect(after.notices).toHaveLength(0);
  });

  it('laat zonder gravenregel geen graf achter', () => {
    const after = turns(broke(), 2, cfgWith({ graves: false }));
    expect(at(after, 0).piece).toBeUndefined();
    expect(at(after, 0).grave).toBeUndefined();
  });

  it('een kasteel kan niet op een graf', () => {
    const after = turns(broke(), 2);
    expect(castleTargets(after, land(after, 0)).has(key(0, 0))).toBe(false);
  });
});

describe('boomgroei', () => {
  const sure = cfgWith({}, { treeGrowthChance: 1 });

  it('een palm groeit naast een palm aan de kust, zonder kettingreactie', () => {
    const s = row('00000'); // hoofdstad op hex 1; alles is kust
    at(s, 4).tree = true;
    const grown = growTrees(s, sure);
    expect(at(grown, 3).tree).toBe(true);
    expect(at(grown, 2).tree).toBe(false);
    expect(at(grown, 1).tree).toBe(false); // hoofdstad
  });

  it('zonder buurboom of met kans 0 groeit er niets', () => {
    const s = row('00000');
    expect([...growTrees(s, sure).hexes.values()].some((h) => h.tree)).toBe(false);
    at(s, 4).tree = true;
    const none = growTrees(s, cfgWith({}, { treeGrowthChance: 0 }));
    expect([...none.hexes.values()].filter((h) => h.tree)).toHaveLength(1);
  });

  it('een den heeft twee dennen als buur nodig', () => {
    const order: [number, number][] = [[-1, 0], [0, 0], [1, 0], [1, -1], [0, 1]];
    for (let q = -2; q <= 2; q++) {
      for (let r = -2; r <= 2; r++) {
        if (Math.abs(q + r) <= 2 && !order.some(([a, b]) => a === q && b === r)) order.push([q, r]);
      }
    }
    const hexes = new Map(order.map(([q, r]) => [key(q, r), { q, r, owner: 0, tree: false }]));
    hexes.get(key(0, 0))!.tree = true;
    hexes.get(key(1, 0))!.tree = true;
    const s = stateOf(hexes);
    expect(s.territories[0].capital).toBe(key(-1, 0));
    const grown = growTrees(s, sure);
    expect(grown.hexes.get(key(1, -1))!.tree).toBe(true); // twee dennen als buur
    expect(grown.hexes.get(key(-1, 1))!.tree).toBe(false); // maar een
  });

  it('groeit niet op hexen met een eenheid of graf', () => {
    const s = row('00000');
    at(s, 4).tree = true;
    at(s, 3).piece = unit(1);
    at(s, 2).grave = true;
    const grown = growTrees(s, sure);
    expect(at(grown, 3).tree).toBe(false);
    expect(at(grown, 2).tree).toBe(false);
  });

  it('gebeurt bij elke nieuwe ronde en alleen als de regel aan staat', () => {
    const s = row('00000'); // alleen speler 0 leeft: elke beurt is een nieuwe ronde
    at(s, 4).tree = true;
    const on = cfgWith({ treeGrowth: true }, { treeGrowthChance: 1 });
    expect(at(turns(s, 1, on), 3).tree).toBe(true);
    expect(at(turns(s, 1, sure), 3).tree).toBe(false);
  });
});

describe('nieuw spel', () => {
  it('geeft met dezelfde seed dezelfde stand, ook voor toeval', () => {
    expect(newGame(config, 5)).toEqual(newGame(config, 5));
  });
});
