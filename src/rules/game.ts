import type { GameConfig } from '../config/gameConfig';
import { generateMap } from './map';
import { createRandom } from './random';
import { createTerritories, income, upkeep } from './territories';
import { growTrees } from './trees';
import type { GameState } from './types';

export function newGame(cfg: GameConfig, seed: number): GameState {
  const hexes = generateMap(cfg, createRandom(seed));
  const state: GameState = {
    hexes,
    territories: createTerritories(hexes, cfg),
    currentPlayer: 0,
    round: 1,
    random: (seed ^ 0x9e3779b9) >>> 0,
    notices: [],
  };
  return startTurn(state, cfg);
}

/**
 * Begin van een beurt, in deze volgorde:
 * 1. graven van de vorige keer worden bomen
 * 2. inkomen
 * 3. onderhoud; kan een gebied dat niet betalen, dan sterven al zijn eenheden (graven)
 * 4. eenheden mogen weer handelen
 */
function startTurn(state: GameState, cfg: GameConfig): GameState {
  const next = structuredClone(state);
  const me = next.currentPlayer;
  next.notices = [];

  if (cfg.rules.graves) {
    for (const hex of next.hexes.values()) {
      if (hex.owner === me && hex.grave) {
        delete hex.grave;
        hex.tree = true;
      }
    }
  }

  for (const t of next.territories) {
    if (t.owner !== me) continue;
    t.money += income(t, next.hexes, cfg);
  }

  if (cfg.rules.upkeep) {
    for (const t of next.territories) {
      if (t.owner !== me) continue;
      const units = t.hexes.filter((k) => next.hexes.get(k)!.piece?.type === 'unit');
      if (units.length === 0) continue;
      const wages = upkeep(t, next.hexes, cfg);
      if (t.capital && t.money >= wages) {
        t.money -= wages;
        continue;
      }
      for (const k of units) {
        const hex = next.hexes.get(k)!;
        delete hex.piece;
        if (cfg.rules.graves) hex.grave = true;
      }
      const count = units.length === 1 ? '1 eenheid' : `${units.length} eenheden`;
      next.notices.push(
        `${cfg.players[me].name}: ${count} gestorven, het gebied kon het onderhoud niet betalen.`,
      );
    }
  }

  for (const hex of next.hexes.values()) {
    if (hex.owner === me && hex.piece?.type === 'unit') hex.piece.moved = false;
  }
  return next;
}

/** Geeft de beurt door aan de volgende speler die nog land heeft. */
export function endTurn(state: GameState, cfg: GameConfig): GameState {
  const alive = new Set([...state.hexes.values()].map((h) => h.owner));
  let { currentPlayer, round } = state;
  let newRound = false;
  do {
    currentPlayer = (currentPlayer + 1) % cfg.players.length;
    if (currentPlayer === 0) {
      round++;
      newRound = true;
    }
  } while (!alive.has(currentPlayer));

  let next: GameState = { ...state, currentPlayer, round };
  if (newRound && cfg.rules.treeGrowth) next = growTrees(next, cfg);
  return startTurn(next, cfg);
}

/** De winnaar bezit het hele eiland. */
export function winner(state: GameState): number | null {
  const owners = new Set([...state.hexes.values()].map((h) => h.owner));
  return owners.size === 1 ? [...owners][0] : null;
}
