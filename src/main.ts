import { config } from './config/gameConfig';
import { endTurn, newGame } from './rules/game';
import { income, territoryAt } from './rules/territories';
import { renderMap } from './ui/render';
import './ui/style.css';

const byId = (id: string) => document.getElementById(id)!;
const svg = byId('map') as unknown as SVGSVGElement;
const randomSeed = () => Math.floor(Math.random() * 100000);

let seed = randomSeed();
let state = newGame(config, seed);
let selected: string | null = null;

function draw(): void {
  renderMap(svg, state, config, selected, (k) => {
    selected = k;
    draw();
  });

  const player = config.players[state.currentPlayer];
  byId('turn').textContent = `Ronde ${state.round}: ${player.name} is aan de beurt`;
  byId('swatch').style.background = player.color;
  byId('seed').textContent = `Kaart ${seed}`;

  const t = selected ? territoryAt(state.territories, selected) : undefined;
  const info = byId('info');
  if (!t) {
    info.textContent = 'Klik op een hex om een gebied te bekijken.';
  } else if (!t.capital) {
    info.textContent = `${config.players[t.owner].name}: los stukje land zonder hoofdstad, dus geen inkomen.`;
  } else {
    info.textContent =
      `${config.players[t.owner].name}: ${t.hexes.length} hexen, ` +
      `${t.money} munten, inkomen ${income(t, state.hexes, config)} per beurt.`;
  }
}

byId('end-turn').addEventListener('click', () => {
  state = endTurn(state, config);
  selected = null;
  draw();
});

byId('new-map').addEventListener('click', () => {
  seed = randomSeed();
  state = newGame(config, seed);
  selected = null;
  draw();
});

draw();
