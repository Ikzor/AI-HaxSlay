import type { GameConfig } from '../config/gameConfig';
import { DIRECTIONS, key } from '../rules/hex';
import { territoryAt } from '../rules/territories';
import { isCoast } from '../rules/trees';
import type { GameState, Hex } from '../rules/types';

const SIZE = 24;
const NS = 'http://www.w3.org/2000/svg';

function centre({ q, r }: Hex): [number, number] {
  return [SIZE * Math.sqrt(3) * (q + r / 2), SIZE * 1.5 * r];
}

function corner(x: number, y: number, i: number): [number, number] {
  const a = (Math.PI / 180) * (60 * i - 30);
  return [x + SIZE * Math.cos(a), y + SIZE * Math.sin(a)];
}

function corners(x: number, y: number): string {
  return Array.from({ length: 6 }, (_, i) => corner(x, y, i).join(',')).join(' ');
}

/** Tussen welke twee hoekpunten ligt de rand naar de buur in richting d (zie DIRECTIONS)? */
const EDGE_CORNERS = [[0, 1], [5, 0], [4, 5], [3, 4], [2, 3], [1, 2]] as const;

function add(parent: Element, tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  parent.appendChild(el);
  return el;
}

/** Knipperende ring om iets dat nog kan handelen. */
function drawRing(g: Element, x: number, y: number, r: number): void {
  add(g, 'circle', { class: 'ring-back pulse', cx: x, cy: y, r });
  add(g, 'circle', { class: 'ring-front pulse', cx: x, cy: y, r });
}

function drawPalm(g: Element, x: number, y: number): void {
  add(g, 'line', { class: 'palm-trunk', x1: x - 1, y1: y + 11, x2: x + 2, y2: y - 3 });
  for (const angle of [-40, 0, 40]) {
    add(g, 'ellipse', {
      class: 'palm',
      cx: x + 2,
      cy: y - 4,
      rx: 10,
      ry: 3.2,
      transform: `rotate(${angle} ${x + 2} ${y - 3})`,
    });
  }
}

function drawGrave(g: Element, x: number, y: number): void {
  add(g, 'path', {
    class: 'grave',
    d: `M${x - 6} ${y + 10}V${y - 3}A6 6 0 0 1 ${x + 6} ${y - 3}V${y + 10}Z`,
  });
  add(g, 'path', { class: 'grave-cross', d: `M${x} ${y - 4}V${y + 4}M${x - 3} ${y - 1}H${x + 3}` });
}

export function renderMap(
  svg: SVGSVGElement,
  state: GameState,
  cfg: GameConfig,
  selected: string | null,
  targets: Set<string>,
  held: string | null,
  acting: Set<string>,
  buying: Set<string>,
  onSelect: (key: string) => void,
): void {
  svg.replaceChildren();
  const chosen = selected ? territoryAt(state.territories, selected) : undefined;
  const points = [...state.hexes.values()].map(centre);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const pad = SIZE * 1.4;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  svg.setAttribute(
    'viewBox',
    `${minX} ${minY} ${Math.max(...xs) + pad - minX} ${Math.max(...ys) + pad - minY}`,
  );

  for (const [k, hex] of state.hexes) {
    const [x, y] = centre(hex);
    const g = add(svg, 'g', { class: 'hex', 'data-key': k });
    add(g, 'polygon', { points: corners(x, y), fill: cfg.players[hex.owner].color });
    if (hex.tree && isCoast(state.hexes, hex)) {
      drawPalm(g, x, y);
    } else if (hex.tree) {
      add(g, 'path', { class: 'tree', d: `M${x} ${y - 13}L${x + 10} ${y + 7}H${x - 10}Z` });
      add(g, 'rect', { class: 'trunk', x: x - 2, y: y + 7, width: 4, height: 5 });
    }
    if (hex.grave) drawGrave(g, x, y);
    const piece = hex.piece;
    if (piece?.type === 'castle') {
      add(g, 'path', {
        class: 'castle',
        d: `M${x - 11} ${y + 10}V${y - 11}h5v5h3.5v-5h5v5h3.5v-5h5V${y + 10}Z`,
      });
    }
    if (piece?.type === 'unit') {
      const ready = !piece.moved && hex.owner === state.currentPlayer;
      const classes = ['unit', ready ? 'ready' : '', held === k ? 'held' : ''].join(' ');
      if (acting.has(k)) drawRing(g, x, y, 16);
      add(g, 'circle', { class: classes, cx: x, cy: y, r: 12 });
      add(g, 'text', { class: 'strength', x, y: y + 5 }).textContent = String(piece.strength);
      const wage = cfg.rules.upkeep ? ` (onderhoud ${cfg.wages[piece.strength - 1]})` : '';
      add(g, 'title', {}).textContent = cfg.unitNames[piece.strength - 1] + wage;
    }
    g.addEventListener('click', () => onSelect(k));
  }

  // Alleen de buitenrand van het gekozen gebied lichtt op, zodat de kleuren zichtbaar blijven.
  if (chosen) {
    const inside = new Set(chosen.hexes);
    const segments: [number, number, number, number][] = [];
    for (const k of chosen.hexes) {
      const hex = state.hexes.get(k)!;
      const [x, y] = centre(hex);
      DIRECTIONS.forEach(([dq, dr], d) => {
        if (inside.has(key(hex.q + dq, hex.r + dr))) return;
        const [a, b] = EDGE_CORNERS[d];
        segments.push([...corner(x, y, a), ...corner(x, y, b)]);
      });
    }
    for (const layer of ['outline-back', 'outline-front']) {
      for (const [x1, y1, x2, y2] of segments) add(svg, 'line', { class: layer, x1, y1, x2, y2 });
    }
  }

  // Mogelijke doelen als stippen bovenop de hexen.
  for (const k of targets) {
    const hex = state.hexes.get(k)!;
    const [x, y] = centre(hex);
    const attack = hex.owner !== state.currentPlayer;
    add(svg, 'circle', { class: attack ? 'target attack' : 'target', cx: x, cy: y - 14, r: 4.5 });
  }

  // Hoofdsteden bovenop, met het geld erbij.
  for (const t of state.territories) {
    if (!t.capital) continue;
    const [x, y] = centre(state.hexes.get(t.capital)!);
    const g = add(svg, 'g', { class: 'capital' });
    if (buying.has(t.capital)) drawRing(g, x, y - 3, 16);
    add(g, 'path', { d: `M${x - 10} ${y - 1}L${x} ${y - 11}L${x + 10} ${y - 1}V${y + 4}H${x - 10}Z` });
    add(g, 'text', { x, y: y + 15 }).textContent = String(t.money);
  }
}
