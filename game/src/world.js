// Lumen Drift — the world rules: spawning, falling, catching, losing a flame.
// Pure logic: no canvas, no audio, no DOM. The renderer only reads `state`,
// and main.js turns the returned events into sounds.
import { FALL, HEIGHT, INVULN_SECONDS, LANTERN, LIGHT_MAX, LIGHT_PER_CATCH, LIGHT_PER_SHARD, LIVES, SCORE, SPAWN, STEP, WIDTH } from './config.js';
import { makeRng, range } from './random.js';

export const KIND_FIREFLY = 'firefly';
export const KIND_MOTH = 'moth';
export const KIND_SHARD = 'shard';

export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_SHARD = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;
export const EVENT_RELIGHT = 32;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createWorld(seed = 20261202) {
  const world = {
    rng: makeRng(seed),
    seed,
    state: null,
  };
  resetWorld(world);
  return world;
}

export function resetWorld(world) {
  world.rng = makeRng(world.seed);
  const rng = world.rng;
  // Three parallax star layers, fixed at reset so the sky never jumps.
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = [90, 55, 30][layer];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rng() * WIDTH,
        y: rng() * (HEIGHT - 70),
        r: 0.6 + layer * 0.55 + rng() * 0.7,
        twinkle: rng() * Math.PI * 2,
        speed: 0.4 + layer * 0.5,
        layer,
      });
    }
  }
  // Slow clouds drifting across the moonlit sky.
  const clouds = [];
  for (let i = 0; i < 5; i += 1) {
    clouds.push({ x: rng() * WIDTH, y: 30 + rng() * 120, w: 150 + rng() * 160, speed: 4 + rng() * 6 });
  }
  world.state = {
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    spawnTimer: 0.6,
    spawnCount: 0,
    combo: 0,
    shards: 0,
    light: 55,
    invuln: 0,
    shake: 0,
    flash: 0,
    lantern: { x: WIDTH / 2, y: HEIGHT - 120, vx: 0, vy: 0, tilt: 0 },
    items: [],
    particles: [],
    floaters: [],
    stars,
    clouds,
    time: 0,
  };
  return world.state;
}

/** Wave from the elapsed time: a new wave every SPAWN.waveSeconds seconds. */
export function waveFor(elapsed) {
  return 1 + Math.floor(elapsed / SPAWN.waveSeconds);
}

function spawnItem(world) {
  spawnOne(world);
  // Fireflies often travel in small clusters, so the sky never looks empty.
  if (world.rng() < 0.3) {
    const last = world.state.items[world.state.items.length - 1];
    if (last && last.kind === KIND_FIREFLY) {
      const twin = { ...last, x: Math.max(30, Math.min(WIDTH - 30, last.x + (world.rng() < 0.5 ? -1 : 1) * (60 + world.rng() * 90))), y: last.y - 20 - world.rng() * 30, phase: world.rng() * Math.PI * 2, trail: [] };
      world.state.items.push(twin);
    }
  }
}

function spawnOne(world) {
  const s = world.state;
  const rng = world.rng;
  const roll = rng();
  const mothChance = Math.min(SPAWN.mothMax, SPAWN.mothBase + (s.wave - 1) * SPAWN.mothPerWave);
  let kind = KIND_FIREFLY;
  if (s.spawnCount > 0 && s.spawnCount % SPAWN.shardEvery === 0) kind = KIND_SHARD;
  else if (roll < mothChance) kind = KIND_MOTH;
  const speedBase =
    kind === KIND_MOTH
      ? FALL.mothBase + (s.wave - 1) * FALL.mothPerWave
      : kind === KIND_SHARD
        ? FALL.shardBase
        : FALL.fireflyBase + (s.wave - 1) * FALL.fireflyPerWave;
  const item = {
    kind,
    x: 30 + rng() * (WIDTH - 60),
    y: -24,
    speed: speedBase * (0.85 + rng() * 0.35),
    wobble: 14 + rng() * 26,
    phase: rng() * Math.PI * 2,
    wobbleSpeed: 1.2 + rng() * 1.8,
    spin: rng() * Math.PI * 2,
    spinSpeed: (rng() - 0.5) * 2.4,
    radius: kind === KIND_MOTH ? 20 : kind === KIND_SHARD ? 16 : 12,
    active: true,
    age: 0,
    trail: [],
  };
  s.items.push(item);
  s.spawnCount += 1;
}

function burst(world, x, y, color, count, speed) {
  const s = world.state;
  const rng = world.rng;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + rng() * 0.9;
    s.particles.push({
      x,
      y,
      vx: Math.cos(a) * speed * (0.4 + rng() * 0.8),
      vy: Math.sin(a) * speed * (0.4 + rng() * 0.8) - 20,
      life: 0.5 + rng() * 0.4,
      age: 0,
      color,
      r: 1.5 + rng() * 2.5,
    });
  }
}

function addFloater(s, x, y, text, color) {
  s.floaters.push({ x, y, text, color, age: 0, life: 1.1 });
}

/**
 * Advance the world one fixed step. `move` is {mx, my, mouse, left, right,
 * up, down} for this step; returns a bitmask of EVENT_* for sounds and HUD.
 */
export function stepWorld(world, dt, move) {
  const s = world.state;
  let events = 0;
  s.time += dt;
  if (s.screen !== SCREEN_PLAY) {
    // The title sky still lives: fireflies drift behind the menu.
    if (s.screen === SCREEN_TITLE) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        s.spawnTimer = 0.9;
        spawnItem(world);
        // Title sky keeps only fireflies: moths would spoil the calm.
        const last = s.items[s.items.length - 1];
        if (last && last.kind !== KIND_FIREFLY) s.items.pop();
      }
      driftItems(world, dt);
    }
    updateParticles(s, dt);
    return events;
  }

  s.elapsed += dt;
  const wave = waveFor(s.elapsed);
  if (wave !== s.wave) {
    s.wave = wave;
    events |= EVENT_WAVE;
  }

  // --- Lantern movement: mouse chase, arrow keys nudge ---
  const L = s.lantern;
  const prevX = L.x;
  const prevY = L.y;
  if (move.mouse) {
    L.x += (move.mx - L.x) * LANTERN.mouseEase;
    L.y += (move.my - L.y) * LANTERN.mouseEase;
  }
  const kx = (move.right ? 1 : 0) - (move.left ? 1 : 0);
  const ky = (move.down ? 1 : 0) - (move.up ? 1 : 0);
  L.x += kx * LANTERN.keySpeed * dt;
  L.y += ky * LANTERN.keySpeed * dt;
  L.x = Math.max(LANTERN.radius, Math.min(WIDTH - LANTERN.radius, L.x));
  L.y = Math.max(LANTERN.minY, Math.min(HEIGHT - LANTERN.radius - 8, L.y));
  L.vx = (L.x - prevX) / dt;
  L.vy = (L.y - prevY) / dt;
  L.tilt = Math.max(-0.3, Math.min(0.3, L.vx / 2400));

  // --- Spawning: faster and meaner every wave ---
  s.spawnTimer -= dt;
  if (s.spawnTimer <= 0) {
    spawnItem(world);
    const interval = Math.max(SPAWN.minInterval, SPAWN.baseInterval - (s.wave - 1) * SPAWN.intervalPerWave);
    s.spawnTimer = interval * (0.8 + world.rng() * 0.4);
  }

  if (s.invuln > 0) s.invuln -= dt;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 2.2);
  if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 2.5);

  driftItems(world, dt);

  // --- Collisions with the lantern's glow ---
  for (const item of s.items) {
    if (!item.active) continue;
    const dx = item.x - L.x;
    const dy = item.y - L.y;
    const reach = LANTERN.radius + item.radius + 6;
    if (dx * dx + dy * dy > reach * reach) continue;
    item.active = false;
    if (item.kind === KIND_FIREFLY) {
      s.combo += 1;
      const bonus = Math.min(SCORE.comboCap, (s.combo - 1) * SCORE.comboStep);
      const gained = SCORE.firefly + bonus;
      s.score += gained;
      s.light = Math.min(LIGHT_MAX, s.light + LIGHT_PER_CATCH);
      addFloater(s, item.x, item.y - 14, `+${gained}`, '#ffe9a3');
      burst(world, item.x, item.y, '#ffd76a', 10, 130);
      events |= EVENT_CATCH;
    } else if (item.kind === KIND_SHARD) {
      s.score += SCORE.shard;
      s.shards += 1;
      s.light = Math.min(LIGHT_MAX, s.light + LIGHT_PER_SHARD);
      addFloater(s, item.x, item.y - 14, `+${SCORE.shard} STAR`, '#9be8ff');
      burst(world, item.x, item.y, '#9be8ff', 16, 170);
      events |= EVENT_SHARD;
      if (s.shards % SCORE.shardsPerLife === 0 && s.lives < LIVES) {
        s.lives += 1;
        events |= EVENT_RELIGHT;
        addFloater(s, L.x, L.y - 52, 'FLAME RELIT', '#ffb36b');
      }
    } else if (item.kind === KIND_MOTH) {
      if (s.invuln > 0) continue;
      s.lives -= 1;
      s.combo = 0;
      s.light = Math.max(12, s.light - 18);
      s.invuln = INVULN_SECONDS;
      s.shake = 1;
      s.flash = 1;
      addFloater(s, L.x, L.y - 52, 'MOTH HIT!', '#ff7a6b');
      burst(world, item.x, item.y, '#8f7bd8', 18, 190);
      events |= EVENT_HIT;
      if (s.lives <= 0) {
        s.lives = 0;
        s.screen = SCREEN_OVER;
        if (s.score > s.best) s.best = s.score;
        events |= EVENT_OVER;
      }
    }
  }

  // Prune spent items and particles.
  s.items = s.items.filter((it) => it.active && it.y < HEIGHT + 40);
  updateParticles(s, dt);
  return events;
}

function driftItems(world, dt) {
  const s = world.state;
  for (const item of s.items) {
    if (!item.active) continue;
    item.age += dt;
    item.y += item.speed * dt;
    item.x += Math.sin(item.age * item.wobbleSpeed + item.phase) * item.wobble * dt;
    item.spin += item.spinSpeed * dt;
    if (item.kind === KIND_FIREFLY) {
      item.trail.push({ x: item.x, y: item.y });
      if (item.trail.length > 7) item.trail.shift();
    }
  }
}

function updateParticles(s, dt) {
  for (const p of s.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
  }
  s.particles = s.particles.filter((p) => p.age < p.life);
  for (const f of s.floaters) {
    f.age += dt;
    f.y -= 34 * dt;
  }
  s.floaters = s.floaters.filter((f) => f.age < f.life);
  for (const c of s.clouds) {
    c.x += c.speed * dt;
    if (c.x - c.w > WIDTH) c.x = -c.w;
  }
}

/** Begin a run from the title screen. */
export function startRun(world) {
  const best = world.state.best;
  resetWorld(world);
  world.state.best = best;
  world.state.screen = SCREEN_PLAY;
}

/** Back to the title after game over (best score kept). */
export function toTitle(world) {
  const best = world.state.best;
  resetWorld(world);
  world.state.best = best;
}
