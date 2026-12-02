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

/**
 * Kiest een plek voor de hoofdstad: bij voorkeur leeg en zo centraal mogelijk.
 * Is niets leeg, dan een boom, daarna de zwakste eenheid, als laatste een kasteel.
 */
export function chooseCapital(group: string[], hexes: Map<string, Hex>): string {
  const inGroup = new Set(group);
  const score = (k: string) => {
    const { q, r, tree, piece } = hexes.get(k)!;
    const friends = neighbourKeys(q, r).filter((n) => inGroup.has(n)).length;
    let free = 100;
    if (piece) free = piece.type === 'castle' ? 0 : 50 - piece.strength * 10;
    else if (tree) free = 60;
    return friends + free;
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

/**
 * Werkt de gebieden bij nadat een hex van eigenaar is veranderd.
 * Samengevoegd: goud optellen, hoofdstad van het grootste gebied blijft.
 * Gesplitst: het deel met de oude hoofdstad houdt het goud.
 * Veroverde hoofdstad of een gebied van 1 hex: het goud is weg.
 */
export function updateTerritories(
  old: Territory[],
  hexes: Map<string, Hex>,
  cfg: GameConfig,
): Territory[] {
  return findGroups(hexes).map((group) => {
    const owner = hexes.get(group[0])!.owner;
    if (group.length < cfg.minTerritorySize) {
      return { owner, hexes: group, capital: null, money: 0 };
    }
    const inGroup = new Set(group);
    const kept = old
      .filter((t) => t.owner === owner && t.capital && inGroup.has(t.capital))
      .sort((a, b) => b.hexes.length - a.hexes.length || b.money - a.money);
    if (kept.length > 0) {
      const money = kept.reduce((sum, t) => sum + t.money, 0);
      return { owner, hexes: group, capital: kept[0].capital, money };
    }
    const capital = chooseCapital(group, hexes);
    const hex = hexes.get(capital)!;
    hex.tree = false;
    delete hex.piece;
    delete hex.grave;
    return { owner, hexes: group, capital, money: 0 };
  });
}

export function territoryAt(territories: Territory[], hexKey: string): Territory | undefined {
  return territories.find((t) => t.hexes.includes(hexKey));
}

export function income(t: Territory, hexes: Map<string, Hex>, cfg: GameConfig): number {
  if (!t.capital) return 0;
  return t.hexes.filter((k) => !hexes.get(k)!.tree).length * cfg.incomePerHex;
}

/** Onderhoud per beurt voor alle eenheden in dit gebied. */
export function upkeep(t: Territory, hexes: Map<string, Hex>, cfg: GameConfig): number {
  if (!cfg.rules.upkeep) return 0;
  return t.hexes.reduce((sum, k) => {
    const piece = hexes.get(k)!.piece;
    return piece?.type === 'unit' ? sum + cfg.wages[piece.strength - 1] : sum;
  }, 0);
}
