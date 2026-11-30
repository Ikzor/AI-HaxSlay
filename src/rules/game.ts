import type { GameConfig } from '../config/gameConfig';
import { generateMap } from './map';
import { createRandom } from './random';
import { createTerritories, income } from './territories';
import type { GameState } from './types';

export function newGame(cfg: GameConfig, seed: number): GameState {
  const hexes = generateMap(cfg, createRandom(seed));
  return {
    hexes,
    territories: createTerritories(hexes, cfg),
    currentPlayer: 0,
    round: 1,
  };
}

/** Geeft de beurt door. Vanaf ronde 2 ontvangt de nieuwe speler zijn inkomen. */
export function endTurn(state: GameState, cfg: GameConfig): GameState {
  const currentPlayer = (state.currentPlayer + 1) % cfg.players.length;
  const round = currentPlayer === 0 ? state.round + 1 : state.round;
  const territories = state.territories.map((t) =>
    t.owner === currentPlayer && round > 1
      ? { ...t, money: t.money + income(t, state.hexes, cfg) }
      : t,
  );
  return { ...state, territories, currentPlayer, round };
}
