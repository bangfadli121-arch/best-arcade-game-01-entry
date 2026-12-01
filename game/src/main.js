// Lumen Drift — Lantern Keeper: bootstrap, the frame loop, and the
// ?shot= scenes. The world rules live in world.js, the pixels in render.js.
import { HEIGHT, STEP, WIDTH } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_CATCH, EVENT_HIT, EVENT_OVER, EVENT_RELIGHT, EVENT_SHARD, EVENT_WAVE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createWorld, startRun, stepWorld, toTitle } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = WIDTH;
canvas.height = HEIGHT;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 20261202;

const world = createWorld(seed);
const input = new Input(canvas);
const sound = new Sound();

try {
  const saved = Number.parseInt(window.localStorage.getItem('lumen-drift-best') ?? '', 10);
  if (Number.isFinite(saved) && saved > 0) world.state.best = saved;
} catch {
  // Private browsing or a file:// page: the game still plays, best is 0.
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function playEvents(events) {
  if (events & EVENT_CATCH) sound.catch(world.state.combo);
  if (events & EVENT_SHARD) sound.shard();
  if (events & EVENT_RELIGHT) sound.relight();
  if (events & EVENT_HIT) sound.hit();
  if (events & EVENT_WAVE) sound.wave();
  if (events & EVENT_OVER) sound.over();
}

/** One fixed step of live play, from the current input. */
function liveStep(dt) {
  const s = world.state;
  if (s.screen === SCREEN_TITLE) {
    if (input.wasClicked() || input.wasPressed('Enter') || input.wasPressed(' ')) {
      sound.unlock();
      startRun(world);
      setStatus('The lantern is lit. Catch fireflies, dodge storm moths.');
    }
    stepWorld(world, dt, { mx: input.mouseX, my: input.mouseY, mouse: input.mouseSeen, left: false, right: false, up: false, down: false });
    return;
  }
  if (s.screen === SCREEN_OVER) {
    if (input.wasClicked() || input.wasPressed('r') || input.wasPressed('R') || input.wasPressed('Enter') || input.wasPressed(' ')) {
      sound.unlock();
      startRun(world);
      setStatus('The lantern is lit again.');
    }
    stepWorld(world, dt, { mx: input.mouseX, my: input.mouseY, mouse: input.mouseSeen, left: false, right: false, up: false, down: false });
    return;
  }
  if (input.wasPressed('m') || input.wasPressed('M')) {
    const muted = sound.toggleMute();
    setStatus(muted ? 'Sound off.' : 'Sound on.');
  }
  const events = stepWorld(world, dt, {
    mx: input.mouseX,
    my: input.mouseY,
    mouse: input.mouseSeen,
    left: input.left,
    right: input.right,
    up: input.up,
    down: input.down,
  });
  playEvents(events);
  if (events & EVENT_OVER) {
    try {
      window.localStorage.setItem('lumen-drift-best', String(world.state.best));
    } catch {
      // Best score is kept in memory only.
    }
    setStatus(`Game over. Final score ${world.state.score}, best ${world.state.best}. Press R to play again.`);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || STEP);
  frame.last = now;
  liveStep(dt);
  draw(ctx, world);
  window.requestAnimationFrame(frame);
}

if (shotName) {
  // A screenshot scene: stage the world, draw one frame, and stop. The
  // canvas is already the frame the screenshot takes.
  const staged = stageShot(shotName, world);
  world.state.best = Math.max(world.state.best, staged.best);
  draw(ctx, world);
  window.__shotReady = true;
  document.title = `Lumen Drift — ${shotName}`;
} else {
  setStatus('Lumen Drift, Lantern Keeper. Click or press Enter to begin.');
  frame.last = performance.now();
  window.requestAnimationFrame(frame);
}
