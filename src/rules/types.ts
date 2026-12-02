export type Piece =
  | { type: 'unit'; strength: number; moved: boolean }
  | { type: 'castle' };

export interface Hex {
  /** Axiale coordinaten (zie redblobgames.com/grids/hexagons). */
  q: number;
  r: number;
  owner: number;
  tree: boolean;
  piece?: Piece;
  /** Een graf wordt aan het begin van de volgende eigen beurt een boom. */
  grave?: boolean;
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
  /** Toestand van de toevalsgenerator (voor boomgroei); hoort bij de stand zodat 'ongedaan maken' klopt. */
  random: number;
  /** Berichten over wat er aan het begin van deze beurt gebeurde. */
  notices: string[];
}
