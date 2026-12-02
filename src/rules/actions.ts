import type { GameConfig } from '../config/gameConfig';
import { neighbourKeys } from './hex';
import { territoryAt, updateTerritories } from './territories';
import type { GameState, Territory } from './types';

/** Hoe sterk een hex verdedigd wordt, inclusief steun van eigen buurhexen. */
export function defence(state: GameState, cfg: GameConfig, hexKey: string): number {
  const hex = state.hexes.get(hexKey)!;
  let best = 0;
  for (const k of [hexKey, ...neighbourKeys(hex.q, hex.r)]) {
    const other = state.hexes.get(k);
    if (!other || other.owner !== hex.owner) continue;
    if (other.piece?.type === 'unit') best = Math.max(best, other.piece.strength);
    if (other.piece?.type === 'castle') best = Math.max(best, cfg.castleDefence);
    if (territoryAt(state.territories, k)?.capital === k) {
      best = Math.max(best, cfg.capitalDefence);
    }
  }
  return best;
}

/** Alle hexen waar een eenheid uit dit gebied met deze sterkte naartoe kan. */
export function unitTargets(
  state: GameState,
  cfg: GameConfig,
  from: Territory,
  strength: number,
): Set<string> {
  const targets = new Set<string>();
  const mayAttack = cfg.rules.attackInFirstRound || state.round > 1;

  for (const k of from.hexes) {
    const hex = state.hexes.get(k)!;
    // Eigen gebied: niet op de hoofdstad of een kasteel; samenvoegen tot maximaal sterkte 4.
    if (k !== from.capital) {
      const p = hex.piece;
      if (!p || (p.type === 'unit' && p.strength + strength <= cfg.unitNames.length)) {
        targets.add(k);
      }
    }
    // Aanvallen: aangrenzende vijandelijke hex die zwakker verdedigd is.
    if (!mayAttack) continue;
    for (const n of neighbourKeys(hex.q, hex.r)) {
      const other = state.hexes.get(n);
      if (other && other.owner !== from.owner && strength > defence(state, cfg, n)) {
        targets.add(n);
      }
    }
  }
  return targets;
}

export function castleTargets(state: GameState, from: Territory): Set<string> {
  return new Set(
    from.hexes.filter((k) => {
      const hex = state.hexes.get(k)!;
      return k !== from.capital && !hex.tree && !hex.piece && !hex.grave;
    }),
  );
}

/** Zet een eenheid (die nog mag handelen) op een doel. Past 'state' aan. */
function place(
  state: GameState,
  cfg: GameConfig,
  from: Territory,
  strength: number,
  to: string,
): void {
  const hex = state.hexes.get(to)!;
  const attack = hex.owner !== from.owner;

  if (!attack && hex.piece?.type === 'unit') {
    // Samenvoegen: heeft de ontvanger al gehandeld, dan het resultaat ook.
    hex.piece.strength += strength;
    return;
  }
  // Aanvallen of een boom kappen kost de actie van deze beurt.
  const moved = attack || hex.tree;
  hex.owner = from.owner;
  hex.tree = false;
  delete hex.grave;
  hex.piece = { type: 'unit', strength, moved };
  if (attack) state.territories = updateTerritories(state.territories, state.hexes, cfg);
}

/** De gebieden van de speler die aan de beurt is, anders een fout. */
function ownTerritory(state: GameState, hexKey: string): Territory {
  const t = territoryAt(state.territories, hexKey);
  if (!t || t.owner !== state.currentPlayer) throw new Error('Niet jouw gebied.');
  return t;
}

export function moveUnit(state: GameState, cfg: GameConfig, from: string, to: string): GameState {
  const next = structuredClone(state);
  const territory = ownTerritory(next, from);
  const source = next.hexes.get(from)!;
  const unit = source.piece;
  if (unit?.type !== 'unit' || unit.moved) throw new Error('Deze eenheid kan niet bewegen.');
  delete source.piece;
  // Doelen bepalen zonder de eenheid zelf, maar met haar steun op de oude plek weg.
  if (from === to || !unitTargets(next, cfg, territory, unit.strength).has(to)) {
    throw new Error('Daar kan deze eenheid niet heen.');
  }
  place(next, cfg, territory, unit.strength, to);
  return next;
}

/** Koopt een eenheid van sterkte 'level' (1 = boer). Kosten: level keer de prijs van een boer. */
export function buyUnit(
  state: GameState,
  cfg: GameConfig,
  at: string,
  to: string,
  level = 1,
): GameState {
  if (!Number.isInteger(level) || level < 1 || level > cfg.unitNames.length) {
    throw new Error('Onbekend niveau.');
  }
  const next = structuredClone(state);
  const territory = ownTerritory(next, at);
  const cost = cfg.unitCost * level;
  if (!territory.capital || territory.money < cost) throw new Error('Niet genoeg goud.');
  if (!unitTargets(next, cfg, territory, level).has(to)) throw new Error('Daar kan deze eenheid niet heen.');
  territory.money -= cost;
  place(next, cfg, territory, level, to);
  return next;
}

export function buyCastle(state: GameState, cfg: GameConfig, at: string, to: string): GameState {
  const next = structuredClone(state);
  const territory = ownTerritory(next, at);
  if (!territory.capital || territory.money < cfg.castleCost) throw new Error('Niet genoeg goud.');
  if (!castleTargets(next, territory).has(to)) throw new Error('Daar kan geen kasteel staan.');
  territory.money -= cfg.castleCost;
  next.hexes.get(to)!.piece = { type: 'castle' };
  return next;
}
