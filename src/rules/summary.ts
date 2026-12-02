import type { GameConfig } from '../config/gameConfig';
import { unitTargets } from './actions';
import { income, upkeep } from './territories';
import type { GameState, Hex, Territory } from './types';

export interface Economy {
  /** Aantal hexen in het gebied en hoeveel daarvan een boom hebben. */
  hexes: number;
  treeHexes: number;
  money: number;
  income: number;
  /** Onderhoud per soort eenheid. */
  wages: { strength: number; count: number; cost: number }[];
  upkeep: number;
  /** Goud na het inkomen en onderhoud van de volgende eigen beurt, als er niets verandert. */
  after: number;
  /** Kan het gebied het onderhoud bij de volgende eigen beurt niet betalen? */
  bankrupt: boolean;
  hasCapital: boolean;
}

/** Alles voor het overzicht van een gebied: inkomsten en onderhoud onder elkaar. */
export function economy(t: Territory, hexes: Map<string, Hex>, cfg: GameConfig): Economy {
  const counts = cfg.unitNames.map(() => 0);
  let treeHexes = 0;
  for (const k of t.hexes) {
    const hex = hexes.get(k)!;
    if (hex.tree) treeHexes++;
    if (hex.piece?.type === 'unit') counts[hex.piece.strength - 1]++;
  }
  const wages = counts
    .map((count, i) => ({ strength: i + 1, count, cost: count * cfg.wages[i] }))
    .filter((w) => w.count > 0 && cfg.rules.upkeep);
  const gain = income(t, hexes, cfg);
  const cost = upkeep(t, hexes, cfg);
  const hasCapital = t.capital !== null;
  return {
    hexes: t.hexes.length,
    treeHexes,
    money: t.money,
    income: gain,
    wages,
    upkeep: cost,
    after: t.money + gain - cost,
    bankrupt: cost > 0 && (!hasCapital || t.money + gain < cost),
    hasCapital,
  };
}

/** Eenheden van de speler aan de beurt die nog kunnen handelen en ergens heen kunnen. */
export function actingUnits(state: GameState, cfg: GameConfig): string[] {
  const keys: string[] = [];
  for (const t of state.territories) {
    if (t.owner !== state.currentPlayer) continue;
    for (const k of t.hexes) {
      const piece = state.hexes.get(k)!.piece;
      if (piece?.type !== 'unit' || piece.moved) continue;
      const targets = unitTargets(state, cfg, t, piece.strength);
      targets.delete(k);
      if (targets.size > 0) keys.push(k);
    }
  }
  return keys;
}

/** Hoofdsteden van de speler aan de beurt die nog minstens een boer kunnen kopen en plaatsen. */
export function buyingCapitals(state: GameState, cfg: GameConfig): string[] {
  return state.territories
    .filter(
      (t) =>
        t.owner === state.currentPlayer &&
        t.capital !== null &&
        t.money >= cfg.unitCost &&
        unitTargets(state, cfg, t, 1).size > 0,
    )
    .map((t) => t.capital!);
}
