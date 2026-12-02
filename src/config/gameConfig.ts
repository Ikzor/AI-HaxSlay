// Alle getallen waaraan je wilt draaien staan hier.

/** Schakelaars per regel. 'Klassiek' is het originele Slay, voor zover bekend. */
export interface Rules {
  /** Mag er in de eerste ronde al aangevallen worden? */
  attackInFirstRound: boolean;
  /** Eenheden kosten onderhoud; kan een gebied dat niet betalen, dan sterven ze. */
  upkeep: boolean;
  /** Gestorven eenheden laten een graf achter dat later een boom wordt. */
  graves: boolean;
  /** Bomen verspreiden zich over het eiland. */
  treeGrowth: boolean;
}

export const classicRules: Rules = {
  attackInFirstRound: true,
  upkeep: true,
  graves: true,
  treeGrowth: true,
};

export const config = {
  mapWidth: 18,
  mapHeight: 12,
  /** Deel van de rechthoek dat land wordt (0..1). */
  landFraction: 0.72,
  /** Kans dat een hex bij de start een boom heeft (0..1). */
  treeChance: 0.06,
  /** Kans per ronde dat een boom zich uitbreidt naar een geschikte hex (0..1). */
  treeGrowthChance: 0.2,
  /** Een gebied krijgt vanaf deze grootte een hoofdstad. */
  minTerritorySize: 2,
  /** Goud per hex zonder boom, per beurt. */
  incomePerHex: 1,
  /** Eigen regel: startgoud per hex van een gebied (bomen tellen mee). */
  startMoneyPerHex: 4,
  unitCost: 10,
  castleCost: 15,
  /** Eenheden van sterkte 1 tot en met 4. */
  unitNames: ['Boer', 'Speerman', 'Ridder', 'Baron'],
  /** Onderhoud per beurt, in dezelfde volgorde als unitNames. */
  wages: [2, 6, 18, 54],
  capitalDefence: 1,
  castleDefence: 2,
  rules: { ...classicRules } as Rules,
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
