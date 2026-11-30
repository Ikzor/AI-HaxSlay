export interface Hex {
  /** Axiale coordinaten (zie redblobgames.com/grids/hexagons). */
  q: number;
  r: number;
  owner: number;
  tree: boolean;
}

export interface Territory {
  owner: number;
  /** Sleutels van alle hexen in dit gebied. */
  hexes: string[];
  /** Sleutel van de hoofdstad, of null als het gebied te klein is. */
  capital: string | null;
  money: number;
}

export interface GameState {
  hexes: Map<string, Hex>;
  territories: Territory[];
  currentPlayer: number;
  round: number;
}
