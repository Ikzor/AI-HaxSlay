import { config } from './config/gameConfig';
import { buyCastle, buyUnit, castleTargets, moveUnit, unitTargets } from './rules/actions';
import { endTurn, newGame, winner } from './rules/game';
import { actingUnits, buyingCapitals, economy } from './rules/summary';
import { territoryAt } from './rules/territories';
import type { GameState } from './rules/types';
import { renderMap } from './ui/render';
import './ui/style.css';

const byId = (id: string) => document.getElementById(id)!;
const button = (id: string) => byId(id) as HTMLButtonElement;
const svg = byId('map') as unknown as SVGSVGElement;
const randomSeed = () => Math.floor(Math.random() * 100000);

/** Wat de speler nu vasthoudt. */
type Holding = 'nothing' | 'unit' | 'new-unit' | 'castle';

let seed = randomSeed();
let state = newGame(config, seed);
let history: GameState[] = [];
let selected: string | null = null;
let holding: Holding = 'nothing';
/** Sterkte van de eenheid die je koopt; vaker op de knop klikken geeft een sterkere. */
let buyLevel = 1;

function resetSelection(): void {
  selected = null;
  holding = 'nothing';
  buyLevel = 1;
}

function selectedTerritory() {
  return selected ? territoryAt(state.territories, selected) : undefined;
}

function targets(): Set<string> {
  const t = selectedTerritory();
  if (!t || t.owner !== state.currentPlayer || holding === 'nothing') return new Set();
  if (holding === 'castle') return castleTargets(state, t);
  if (holding === 'new-unit') return unitTargets(state, config, t, buyLevel);
  const piece = state.hexes.get(selected!)!.piece;
  if (piece?.type !== 'unit') return new Set();
  const result = unitTargets(state, config, t, piece.strength);
  result.delete(selected!);
  return result;
}

/** Kies een hex; een eenheid die nog kan handelen wordt meteen opgepakt. */
function select(k: string): void {
  const hex = state.hexes.get(k)!;
  const ready = hex.owner === state.currentPlayer && hex.piece?.type === 'unit' && !hex.piece.moved;
  holding = ready && !(holding === 'unit' && selected === k) ? 'unit' : 'nothing';
  buyLevel = 1;
  selected = k;
}

function click(k: string): void {
  if (winner(state) === null && selected && targets().has(k)) {
    history.push(state);
    if (holding === 'unit') state = moveUnit(state, config, selected, k);
    if (holding === 'new-unit') state = buyUnit(state, config, selected, k, buyLevel);
    if (holding === 'castle') state = buyCastle(state, config, selected, k);
    holding = 'nothing';
    buyLevel = 1;
    selected = k;
  } else {
    select(k);
  }
  draw();
}

/** Spring naar de volgende hex uit de lijst (voor de knoppen in 'Deze beurt'). */
function jump(keys: Set<string>): void {
  const list = [...keys];
  if (list.length === 0) return;
  const at = selected ? list.indexOf(selected) : -1;
  holding = 'nothing';
  select(list[(at + 1) % list.length]);
  draw();
}

/** Zwart of wit, afhankelijk van wat het best leesbaar is op deze kleur. */
function textOn(hex: string): string {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (light + 0.05) > (light + 0.05) / 0.05 ? '#fff' : '#111';
}

function setButton(id: string, main: string, sub: string): void {
  const top = document.createElement('span');
  top.textContent = main;
  const bottom = document.createElement('span');
  bottom.className = 'sub';
  bottom.textContent = sub;
  button(id).replaceChildren(top, bottom);
}

function row(parent: HTMLElement, label: string, value: string, cls = ''): void {
  const line = document.createElement('div');
  line.className = `row ${cls}`;
  const a = document.createElement('span');
  a.textContent = label;
  const b = document.createElement('span');
  b.textContent = value;
  line.append(a, b);
  parent.appendChild(line);
}

function note(parent: HTMLElement, text: string, cls: string): void {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = text;
  parent.appendChild(p);
}

function drawBanner(won: number | null): void {
  const player = config.players[won ?? state.currentPlayer];
  const banner = byId('banner');
  banner.style.background = player.color;
  banner.style.color = textOn(player.color);
  byId('banner-name').textContent =
    won === null ? `${player.name} is aan de beurt` : `${player.name} wint het spel!`;
  byId('banner-sub').textContent = `Ronde ${state.round}`;
  byId('seed').textContent = `Kaart ${seed}`;
  byId('notices').textContent = state.notices.join(' ');
  button('undo').disabled = history.length === 0;
  button('end-turn').disabled = won !== null;
}

function drawTodo(acting: Set<string>, buying: Set<string>, won: number | null): void {
  const units = button('todo-units');
  const buy = button('todo-buy');
  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
  units.textContent = `${acting.size ? '● ' : '✓ '}${acting.size} ${plural(acting.size, 'eenheid kan', 'eenheden kunnen')} nog bewegen`;
  buy.textContent = `${buying.size ? '● ' : '✓ '}${buying.size} ${plural(buying.size, 'hoofdstad kan', 'hoofdsteden kunnen')} nog iets kopen`;
  units.classList.toggle('done', acting.size === 0);
  buy.classList.toggle('done', buying.size === 0);
  units.disabled = buy.disabled = won !== null;
  const allDone = acting.size === 0 && buying.size === 0;
  button('end-turn').classList.toggle('ready', allDone && won === null);
  let hint = allDone ? 'Alles gedaan: je kunt je beurt beëindigen.' : 'Klik op een regel om erheen te springen.';
  if (state.round === 1 && !config.rules.attackInFirstRound) hint += ' Aanvallen kan vanaf ronde 2.';
  byId('todo-hint').textContent = won === null ? hint : '';
}

function drawArea(won: number | null): void {
  const area = byId('area');
  area.replaceChildren();
  const t = selectedTerritory();
  const own = won === null && t?.owner === state.currentPlayer && !!t.capital;
  if (!t) {
    note(area, 'Klik op een gebied of een eenheid voor de details.', '');
  } else {
    const owner = config.players[t.owner];
    const head = document.createElement('div');
    head.className = 'head';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.background = owner.color;
    const title = document.createElement('span');
    title.textContent = `${owner.name} · ${t.hexes.length} ${t.hexes.length === 1 ? 'hex' : 'hexen'}`;
    head.append(swatch, title);
    area.appendChild(head);

    const e = economy(t, state.hexes, config);
    if (!e.hasCapital) {
      note(area, 'Los stukje land zonder hoofdstad: geen inkomen.', '');
      if (e.upkeep > 0) note(area, 'Eenheden hier kunnen niet betaald worden en gaan dood.', 'warn');
    } else {
      row(area, 'Goud nu', String(e.money), 'strong');
      row(area, `Inkomen (${e.hexes - e.treeHexes} van ${e.hexes} hexen)`, `+${e.income}`, 'plus');
      for (const w of e.wages) {
        row(area, `Onderhoud ${config.unitNames[w.strength - 1]} ×${w.count}`, `−${w.cost}`, 'minus');
      }
      if (e.wages.length === 0) row(area, 'Onderhoud', '−0', 'minus');
      const who = t.owner === state.currentPlayer ? 'je' : 'hun';
      row(area, `Goud na ${who} volgende beurt`, String(e.after), `strong total ${e.bankrupt ? 'bad' : ''}`);
      if (e.bankrupt) {
        note(area, 'Let op: dit gebied kan het onderhoud niet betalen, alle eenheden sterven!', 'warn');
      }
    }
  }

  const level = holding === 'new-unit' ? buyLevel : 1;
  const afford = !!t && own && t.money >= config.unitCost;
  setButton(
    'buy-unit',
    `${config.unitNames[level - 1]} · ${level * config.unitCost}`,
    config.rules.upkeep ? `onderhoud ${config.wages[level - 1]}` : `sterkte ${level}`,
  );
  setButton('buy-castle', `Kasteel · ${config.castleCost}`, `sterkte ${config.castleDefence}, geen onderhoud`);
  button('buy-unit').disabled = !afford;
  button('buy-castle').disabled = !own || t!.money < config.castleCost;
  button('buy-unit').classList.toggle('active', holding === 'new-unit');
  button('buy-castle').classList.toggle('active', holding === 'castle');
  byId('buy-hint').textContent =
    own && t!.money >= 2 * config.unitCost
      ? 'Klik de eenheidsknop nogmaals voor een sterkere eenheid.'
      : '';
}

function draw(): void {
  const won = winner(state);
  const acting = new Set(won === null ? actingUnits(state, config) : []);
  const buying = new Set(won === null ? buyingCapitals(state, config) : []);
  const held = holding === 'unit' ? selected : null;
  renderMap(svg, state, config, selected, targets(), held, acting, buying, click);
  drawBanner(won);
  drawTodo(acting, buying, won);
  drawArea(won);
}

button('buy-unit').addEventListener('click', () => {
  const t = selectedTerritory();
  if (holding !== 'new-unit') {
    holding = 'new-unit';
    buyLevel = 1;
  } else {
    const next = buyLevel + 1;
    const possible = next <= config.unitNames.length && !!t && t.money >= next * config.unitCost;
    buyLevel = possible ? next : 1;
  }
  draw();
});

button('buy-castle').addEventListener('click', () => {
  holding = holding === 'castle' ? 'nothing' : 'castle';
  draw();
});

button('todo-units').addEventListener('click', () => jump(new Set(actingUnits(state, config))));
button('todo-buy').addEventListener('click', () => jump(new Set(buyingCapitals(state, config))));

button('undo').addEventListener('click', () => {
  state = history.pop() ?? state;
  resetSelection();
  draw();
});

button('end-turn').addEventListener('click', () => {
  state = endTurn(state, config);
  history = [];
  resetSelection();
  draw();
});

button('new-map').addEventListener('click', () => {
  seed = randomSeed();
  state = newGame(config, seed);
  history = [];
  resetSelection();
  draw();
});

draw();
