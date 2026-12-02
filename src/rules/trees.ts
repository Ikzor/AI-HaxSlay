import type { GameConfig } from '../config/gameConfig';
import { neighbourKeys } from './hex';
import { nextRandom } from './random';
import type { GameState, Hex } from './types';

/** Een hex aan zee (een buur is geen land) krijgt palmen, de rest dennen. */
export function isCoast(hexes: Map<string, Hex>, hex: Hex): boolean {
  return neighbourKeys(hex.q, hex.r).some((n) => !hexes.has(n));
}

/**
 * Laat bomen zich verspreiden (één keer per ronde).
 * Een den groeit op een hex met minstens 2 dennen als buur, een palm op een
 * kusthex met minstens 1 palm als buur. Daarna beslist de kans in de config.
 * Hexen met een eenheid, kasteel, hoofdstad of graf krijgen geen boom.
 * Er wordt gerekend met de bomen aan het begin van de ronde, dus geen kettingreactie.
 */
export function growTrees(state: GameState, cfg: GameConfig): GameState {
  const next = structuredClone(state);
  const capitals = new Set(next.territories.map((t) => t.capital));
  const hadTree = new Set([...next.hexes].filter(([, h]) => h.tree).map(([k]) => k));
  let seed = next.random;

  for (const [k, hex] of next.hexes) {
    if (hadTree.has(k) || hex.piece || hex.grave || capitals.has(k)) continue;
    const coast = isCoast(next.hexes, hex);
    const friends = neighbourKeys(hex.q, hex.r).filter((n) => {
      const other = next.hexes.get(n);
      return other !== undefined && hadTree.has(n) && isCoast(next.hexes, other) === coast;
    }).length;
    if (friends < (coast ? 1 : 2)) continue;
    const [roll, newSeed] = nextRandom(seed);
    seed = newSeed;
    if (roll < cfg.treeGrowthChance) hex.tree = true;
  }
  next.random = seed;
  return next;
}
