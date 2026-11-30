import type { GameConfig } from '../config/gameConfig';
import { neighbourKeys } from './hex';
import type { Hex, Territory } from './types';

/** Zoekt alle groepen aangrenzende hexen met dezelfde eigenaar. */
export function findGroups(hexes: Map<string, Hex>): string[][] {
  const seen = new Set<string>();
  const groups: string[][] = [];

  for (const [startKey, startHex] of hexes) {
    if (seen.has(startKey)) continue;
    seen.add(startKey);
    const group = [startKey];
    // De lijst groeit terwijl we er doorheen lopen.
    for (let i = 0; i < group.length; i++) {
      const { q, r } = hexes.get(group[i])!;
      for (const n of neighbourKeys(q, r)) {
        if (!seen.has(n) && hexes.get(n)?.owner === startHex.owner) {
          seen.add(n);
          group.push(n);
        }
      }
    }
    groups.push(group);
  }
  return groups;
}

/** Kiest een plek voor de hoofdstad: bij voorkeur zonder boom, zo centraal mogelijk. */
export function chooseCapital(group: string[], hexes: Map<string, Hex>): string {
  const inGroup = new Set(group);
  const score = (k: string) => {
    const { q, r, tree } = hexes.get(k)!;
    const friends = neighbourKeys(q, r).filter((n) => inGroup.has(n)).length;
    return friends + (tree ? 0 : 10);
  };
  return group.reduce((best, k) => (score(k) > score(best) ? k : best));
}

/** Maakt de gebieden voor een nieuwe kaart, met hoofdstad en startgeld. */
export function createTerritories(hexes: Map<string, Hex>, cfg: GameConfig): Territory[] {
  return findGroups(hexes).map((group) => {
    const big = group.length >= cfg.minTerritorySize;
    const capital = big ? chooseCapital(group, hexes) : null;
    // Een hoofdstad kan niet op een boom staan.
    if (capital) hexes.get(capital)!.tree = false;
    return {
      owner: hexes.get(group[0])!.owner,
      hexes: group,
      capital,
      money: big ? group.length * cfg.startMoneyPerHex : 0,
    };
  });
}

export function territoryAt(territories: Territory[], hexKey: string): Territory | undefined {
  return territories.find((t) => t.hexes.includes(hexKey));
}

export function income(t: Territory, hexes: Map<string, Hex>, cfg: GameConfig): number {
  if (!t.capital) return 0;
  return t.hexes.filter((k) => !hexes.get(k)!.tree).length * cfg.incomePerHex;
}
