import { config } from './config/gameConfig';
import { buyCastle, buyUnit, castleTargets, moveUnit, unitTargets } from './rules/actions';
import { endTurn, newGame, winner } from './rules/game';
import { income, territoryAt, upkeep } from './rules/territories';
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

function targets(): Set<string> {
  const t = selected ? territoryAt(state.territories, selected) : undefined;
  if (!t || t.owner !== state.currentPlayer || holding === 'nothing') return new Set();
  if (holding === 'castle') return castleTargets(state, t);
  if (holding === 'new-unit') return unitTargets(state, config, t, 1);
  const piece = state.hexes.get(selected!)!.piece;
  if (piece?.type !== 'unit') return new Set();
  const result = unitTargets(state, config, t, piece.strength);
  result.delete(selected!);
  return result;
}

function click(k: string): void {
  if (winner(state) === null && selected && targets().has(k)) {
    history.push(state);
    if (holding === 'unit') state = moveUnit(state, config, selected, k);
    if (holding === 'new-unit') state = buyUnit(state, config, selected, k);
    if (holding === 'castle') state = buyCastle(state, config, selected, k);
    holding = 'nothing';
    selected = k;
  } else {
    const hex = state.hexes.get(k)!;
    const ready =
      hex.owner === state.currentPlayer && hex.piece?.type === 'unit' && !hex.piece.moved;
    holding = ready && !(holding === 'unit' && selected === k) ? 'unit' : 'nothing';
    selected = k;
  }
  draw();
}

function draw(): void {
  const held = holding === 'unit' ? selected : null;
  renderMap(svg, state, config, selected, targets(), held, click);

  const player = config.players[state.currentPlayer];
  const won = winner(state);
  byId('turn').textContent =
    won === null
      ? `Ronde ${state.round}: ${player.name} is aan de beurt`
      : `${config.players[won].name} wint in ronde ${state.round}!`;
  byId('swatch').style.background = player.color;
  byId('seed').textContent = `Kaart ${seed}`;

  const t = selected ? territoryAt(state.territories, selected) : undefined;
  const own = won === null && t?.owner === state.currentPlayer && !!t.capital;
  button('buy-unit').disabled = !own || t!.money < config.unitCost;
  button('buy-castle').disabled = !own || t!.money < config.castleCost;
  button('buy-unit').classList.toggle('active', holding === 'new-unit');
  button('buy-castle').classList.toggle('active', holding === 'castle');
  button('undo').disabled = history.length === 0;
  button('end-turn').disabled = won !== null;

  const info = byId('info');
  if (!t) {
    info.textContent = 'Klik op een gebied of op een eenheid.';
  } else if (!t.capital) {
    info.textContent = `${config.players[t.owner].name}: los stukje land zonder hoofdstad, dus geen inkomen.`;
    if (upkeep(t, state.hexes, config) > 0) {
      info.textContent += ' Eenheden hier kunnen niet betaald worden en gaan dood.';
    }
  } else {
    const gain = income(t, state.hexes, config);
    const wages = upkeep(t, state.hexes, config);
    info.textContent =
      `${config.players[t.owner].name}: ${t.hexes.length} hexen, ${t.money} goud, ` +
      `inkomen ${gain}, onderhoud ${wages} per beurt.`;
    if (t.owner === state.currentPlayer && wages > 0 && t.money + gain < wages) {
      info.textContent += ' Let op: bij je volgende beurt is dit niet te betalen!';
    }
  }
  if (state.round === 1 && !config.rules.attackInFirstRound) {
    info.textContent += ' Aanvallen kan vanaf ronde 2.';
  }
  byId('notices').textContent = state.notices.join(' ');
}

function buy(item: 'new-unit' | 'castle'): void {
  holding = holding === item ? 'nothing' : item;
  draw();
}

button('buy-unit').textContent = `${config.unitNames[0]} (${config.unitCost})`;
button('buy-castle').textContent = `Kasteel (${config.castleCost})`;
button('buy-unit').addEventListener('click', () => buy('new-unit'));
button('buy-castle').addEventListener('click', () => buy('castle'));

button('undo').addEventListener('click', () => {
  state = history.pop() ?? state;
  selected = null;
  holding = 'nothing';
  draw();
});

button('end-turn').addEventListener('click', () => {
  state = endTurn(state, config);
  history = [];
  selected = null;
  holding = 'nothing';
  draw();
});

button('new-map').addEventListener('click', () => {
  seed = randomSeed();
  state = newGame(config, seed);
  history = [];
  selected = null;
  holding = 'nothing';
  draw();
});

draw();
