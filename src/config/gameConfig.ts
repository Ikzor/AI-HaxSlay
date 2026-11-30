// Alle getallen waaraan je wilt draaien staan hier.
export const config = {
  mapWidth: 18,
  mapHeight: 12,
  /** Deel van de rechthoek dat land wordt (0..1). */
  landFraction: 0.72,
  /** Kans dat een hex bij de start een boom heeft (0..1). */
  treeChance: 0.06,
  /** Een gebied krijgt vanaf deze grootte een hoofdstad. */
  minTerritorySize: 2,
  /** Munten per hex zonder boom, per beurt. */
  incomePerHex: 1,
  /** Aanname: startgeld per hex van een gebied. Nog vergelijken met het origineel. */
  startMoneyPerHex: 5,
  players: [
    { name: 'Groen', color: '#5b9b47' },
    { name: 'Geel', color: '#d9b53f' },
    { name: 'Rood', color: '#c2553f' },
    { name: 'Paars', color: '#8a62a8' },
    { name: 'Oranje', color: '#d9822f' },
    { name: 'Grijs', color: '#8c949c' },
  ],
};

export type GameConfig = typeof config;
