import type { GameConfig } from '../config/gameConfig';
import { key, neighbourKeys } from './hex';
import type { Random } from './random';
import type { Hex } from './types';

/** Maakt een eiland uit een stuk en verdeelt de hexen eerlijk over de spelers. */
export function generateMap(cfg: GameConfig, random: Random): Map<string, Hex> {
  // Alle mogelijke posities binnen een rechthoek.
  const possible = new Map<string, { q: number; r: number }>();
  for (let row = 0; row < cfg.mapHeight; row++) {
    for (let col = 0; col < cfg.mapWidth; col++) {
      const q = col - Math.floor(row / 2);
      possible.set(key(q, row), { q, r: row });
    }
  }

  // Laat het eiland vanuit het midden aangroeien.
  const target = Math.round(possible.size * cfg.landFraction);
  const startRow = Math.floor(cfg.mapHeight / 2);
  const start = key(Math.floor(cfg.mapWidth / 2) - Math.floor(startRow / 2), startRow);
  const land = new Set<string>();
  const frontier = [start];

  while (land.size < target && frontier.length > 0) {
    const [next] = frontier.splice(Math.floor(random() * frontier.length), 1);
    if (land.has(next)) continue;
    land.add(next);
    const { q, r } = possible.get(next)!;
    for (const n of neighbourKeys(q, r)) {
      if (possible.has(n) && !land.has(n)) frontier.push(n);
    }
  }

  // Verdeel de eigenaren: ieder evenveel (op 1 na), in willekeurige volgorde.
  const owners = [...land].map((_, i) => i % cfg.players.length);
  for (let i = owners.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [owners[i], owners[j]] = [owners[j], owners[i]];
  }

  const hexes = new Map<string, Hex>();
  [...land].forEach((k, i) => {
    const { q, r } = possible.get(k)!;
    hexes.set(k, { q, r, owner: owners[i], tree: random() < cfg.treeChance });
  });
  return hexes;
}
