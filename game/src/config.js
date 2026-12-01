// Lumen Drift — Lantern Keeper: every tunable number in one place.
// The playfield is exactly the 1280x480 frame the screenshots are taken in.
export const WIDTH = 1280;
export const HEIGHT = 480;
export const STEP = 1 / 60;

export const LANTERN = {
  radius: 30,
  // How fast the lantern answers the arrow keys, in pixels per second.
  keySpeed: 560,
  // How eagerly it chases the mouse (0..1 per step at 60 fps).
  mouseEase: 0.22,
  // How far below the playfield's top the lantern may travel.
  minY: 64,
};

export const SPAWN = {
  // Seconds between spawns at wave 1; each wave shaves a little off.
  baseInterval: 0.8,
  intervalPerWave: 0.06,
  minInterval: 0.3,
  // Share of spawns that are storm moths, growing with the wave.
  mothBase: 0.16,
  mothPerWave: 0.045,
  mothMax: 0.46,
  // One star shard about every N spawns.
  shardEvery: 9,
  // A wave lasts this many seconds before the sky gets wilder.
  waveSeconds: 20,
};

export const FALL = {
  fireflyBase: 62,
  fireflyPerWave: 7,
  mothBase: 118,
  mothPerWave: 13,
  shardBase: 52,
};

export const SCORE = {
  firefly: 10,
  // Every catch in a row without a moth hit adds this, up to the cap.
  comboStep: 2,
  comboCap: 20,
  shard: 50,
  // Shards that restore one lost flame.
  shardsPerLife: 3,
};

export const LIVES = 3;
export const INVULN_SECONDS = 1.6;
export const LIGHT_MAX = 100;
export const LIGHT_PER_CATCH = 6;
export const LIGHT_PER_SHARD = 20;
