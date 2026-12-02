import type { GameConfig } from '../config/gameConfig';
import { generateMap } from './map';
import { createRandom } from './random';
import { createTerritories, income } from './territories';
import type { GameState } from './types';

export function newGame(cfg: GameConfig, seed: number): GameState {
  const hexes = generateMap(cfg, createRandom(seed));
  const state = {
    hexes,
    territories: createTerritories(hexes, cfg),
    currentPlayer: 0,
    round: 1,
  };
  return startTurn(state, cfg);
}

/** Begin van een beurt: de speler ontvangt inkomen en zijn eenheden mogen weer. */
function startTurn(state: GameState, cfg: GameConfig): GameState {
  const next = structuredClone(state);
  for (const t of next.territories) {
    if (t.owner === next.currentPlayer) t.money += income(t, next.hexes, cfg);
  }
  for (const hex of next.hexes.values()) {
    if (hex.owner === next.currentPlayer && hex.piece?.type === 'unit') hex.piece.moved = false;
  }
  return next;
}

/** Geeft de beurt door aan de volgende speler die nog land heeft. */
export function endTurn(state: GameState, cfg: GameConfig): GameState {
  const alive = new Set([...state.hexes.values()].map((h) => h.owner));
  let { currentPlayer, round } = state;
  do {
    currentPlayer = (currentPlayer + 1) % cfg.players.length;
    if (currentPlayer === 0) round++;
  } while (!alive.has(currentPlayer));
  return startTurn({ ...state, currentPlayer, round }, cfg);
}

/** De winnaar bezit het hele eiland. */
export function winner(state: GameState): number | null {
  const owners = new Set([...state.hexes.values()].map((h) => h.owner));
  return owners.size === 1 ? [...owners][0] : null;
}
