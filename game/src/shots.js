// The screenshot scenes behind ?shot=title|play|storm|over. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { HEIGHT, STEP, WIDTH } from './config.js';
import { EVENT_OVER, KIND_MOTH, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createWorld, resetWorld, startRun, stepWorld } from './world.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const STORM_SECONDS = 52;
const END_LIMIT_SECONDS = 600;

/** The lantern's target: the lowest firefly or shard, unless a moth is close. */
function autopilot(world, horizon) {
  const s = world.state;
  const L = s.lantern;
  let target = null;
  for (const item of s.items) {
    if (!item.active || item.kind === KIND_MOTH) continue;
    if (target === null || item.y > target.y) target = item;
  }
  // A moth diving at the lantern: sidestep away from it.
  for (const item of s.items) {
    if (!item.active || item.kind !== KIND_MOTH) continue;
    const dx = item.x - L.x;
    const dy = item.y - L.y;
    if (dy > -30 && dy < 130 && Math.abs(dx) < 90) {
      return { mx: L.x + (dx > 0 ? -170 : 170), my: L.y, mouse: true, left: false, right: false, up: false, down: false };
    }
  }
  if (target === null) return { mx: WIDTH / 2, my: 380, mouse: true, left: false, right: false, up: false, down: false };
  // Wait low and let the light come down: meeting fireflies at the top
  // would sweep the sky empty before the frame is taken.
  return { mx: target.x, my: Math.max(300, Math.min(400, target.y + 30)), mouse: true, left: false, right: false, up: false, down: false };
}

function runFor(world, seconds, horizon, stopOnOver) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, STEP, autopilot(world, horizon));
    if (stopOnOver && events & EVENT_OVER) return true;
  }
  return world.state.screen === SCREEN_OVER;
}

/**
 * The liveliest moment of a run: probe a fresh world of the same seed, count
 * the items actually on screen at each step inside [minSeconds, maxSeconds],
 * and return the time with the most on screen (later wins ties, so the score
 * is higher). The caller then replays the same seed to that exact time, so
 * the frame is deterministic.
 */
function liveliestTime(seed, minSeconds, maxSeconds, horizon) {
  const probe = createWorld(seed);
  startRun(probe);
  let bestTime = minSeconds;
  let bestCount = -1;
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(probe, STEP, autopilot(probe, horizon));
    const t = (i + 1) * STEP;
    if (t < minSeconds) continue;
    if (probe.state.screen === SCREEN_OVER) break;
    let count = 0;
    for (const item of probe.state.items) {
      if (item.active && item.y > 0 && item.y < HEIGHT - 20) count += 1;
    }
    if (count >= bestCount) {
      bestCount = count;
      bestTime = t;
    }
  }
  return bestTime;
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. Any unknown name is the title.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'play') {
    startRun(world);
    runFor(world, liveliestTime(world.seed, 14, PLAY_SECONDS, 0.7), 0.7, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'storm') {
    startRun(world);
    runFor(world, liveliestTime(world.seed, 38, STORM_SECONDS, 0.7), 0.7, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'over') {
    startRun(world);
    // A careless pilot: it chases light and ignores the moths, so the
    // lantern is caught out once the waves speed up — as a hurried
    // player is. Force the issue if the sky stays kind too long.
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      const events = stepWorld(world, STEP, autopilot(world, 0.1));
      if (events & EVENT_OVER) break;
      if (world.state.lives === 1 && world.state.elapsed > 90) {
        // Nudge fate: drop a moth straight onto the lantern's path.
        world.state.items.push({
          kind: KIND_MOTH,
          x: world.state.lantern.x,
          y: world.state.lantern.y - 160,
          speed: 320,
          wobble: 0,
          phase: 0,
          wobbleSpeed: 0,
          spin: 0,
          spinSpeed: 0,
          radius: 20,
          active: true,
          age: 0,
          trail: [],
        });
      }
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Title: let the sky drift a while so fireflies are already in the air.
  for (let i = 0; i < Math.floor(TITLE_SECONDS / STEP); i += 1) {
    stepWorld(world, STEP, { mx: 640, my: 360, mouse: false, left: false, right: false, up: false, down: false });
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
