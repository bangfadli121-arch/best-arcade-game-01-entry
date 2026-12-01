// Lumen Drift — every pixel the player sees, drawn as vectors on one canvas.
// No images, no fonts fetched: gradients, arcs and paths only.
import { HEIGHT, LANTERN, LIGHT_MAX, WIDTH } from './config.js';
import { KIND_FIREFLY, KIND_MOTH, KIND_SHARD, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const FONT_HUD = '"Trebuchet MS", Verdana, sans-serif';
const FONT_TITLE = 'Georgia, "Times New Roman", serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, s) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#070b24');
  sky.addColorStop(0.55, '#141a44');
  sky.addColorStop(1, '#2c2350');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Stars, twinkling at their own phase, drifting slower the farther they are.
  for (const star of s.stars) {
    const tw = 0.55 + 0.45 * Math.sin(s.time * 1.6 + star.twinkle);
    ctx.globalAlpha = tw * (0.5 + star.layer * 0.22);
    ctx.fillStyle = star.layer === 2 ? '#ffe9b8' : '#cdd8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon, high on the right, with a soft halo and two craters.
  const mx = 1090;
  const my = 78;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.35)');
  halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 110, my - 110, 220, 220);
  ctx.fillStyle = '#fdf3cf';
  ctx.beginPath();
  ctx.arc(mx, my, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 196, 150, 0.55)';
  ctx.beginPath();
  ctx.arc(mx - 14, my - 8, 9, 0, Math.PI * 2);
  ctx.arc(mx + 12, my + 12, 6, 0, Math.PI * 2);
  ctx.fill();

  // Thin clouds sliding past the moon.
  ctx.fillStyle = 'rgba(148, 158, 214, 0.20)';
  for (const c of s.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.w / 2, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + c.w * 0.28, c.y + 8, c.w / 3, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two ridges of sleeping hills along the bottom.
  ctx.fillStyle = '#0d1230';
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  ctx.lineTo(0, 428);
  ctx.quadraticCurveTo(180, 396, 360, 424);
  ctx.quadraticCurveTo(560, 452, 760, 420);
  ctx.quadraticCurveTo(980, 390, 1280, 430);
  ctx.lineTo(1280, HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#080c22';
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  ctx.lineTo(0, 456);
  ctx.quadraticCurveTo(300, 436, 620, 458);
  ctx.quadraticCurveTo(950, 476, 1280, 450);
  ctx.lineTo(1280, HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawFirefly(ctx, item, t) {
  // A glowing tail: the last few places it has been, fading behind it.
  const trail = item.trail;
  for (let i = 0; i < trail.length; i += 1) {
    const p = trail[i];
    const f = (i + 1) / trail.length;
    ctx.globalAlpha = f * 0.35;
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1 + f * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const pulse = 0.75 + 0.25 * Math.sin(t * 5 + item.phase);
  const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, 22 * pulse);
  glow.addColorStop(0, 'rgba(255, 226, 110, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 200, 80, 0.45)');
  glow.addColorStop(1, 'rgba(255, 200, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, 22 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // The little body: a bright belly and a dark wing cap.
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(item.x, item.y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2f10';
  ctx.beginPath();
  ctx.ellipse(item.x - 1.5, item.y - 3.5, 3.4, 2.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoth(ctx, item, t) {
  // Storm moth: dusty violet wings that beat, a heavy body, red eyes.
  const flap = Math.sin(t * 14 + item.phase) * 0.9;
  const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 30);
  glow.addColorStop(0, 'rgba(143, 123, 216, 0.5)');
  glow.addColorStop(1, 'rgba(143, 123, 216, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.spin * 0.12);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(-0.5 - flap * 0.55);
    ctx.fillStyle = '#6d5aa8';
    ctx.beginPath();
    ctx.ellipse(13, -4, 15, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8f7bd8';
    ctx.beginPath();
    ctx.ellipse(12, -6, 10, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3d7d';
    ctx.beginPath();
    ctx.arc(20, -8, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // Body and antennae.
  ctx.fillStyle = '#2e2447';
  ctx.beginPath();
  ctx.ellipse(item.x, item.y, 5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2447';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(item.x - 2, item.y - 10);
  ctx.quadraticCurveTo(item.x - 9, item.y - 20, item.x - 14, item.y - 18);
  ctx.moveTo(item.x + 2, item.y - 10);
  ctx.quadraticCurveTo(item.x + 9, item.y - 20, item.x + 14, item.y - 18);
  ctx.stroke();
  ctx.fillStyle = '#ff5a4d';
  ctx.beginPath();
  ctx.arc(item.x - 2.4, item.y - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(item.x + 2.4, item.y - 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawShard(ctx, item, t) {
  const spin = item.spin;
  const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, 30);
  glow.addColorStop(0, 'rgba(155, 232, 255, 0.9)');
  glow.addColorStop(0.4, 'rgba(120, 200, 255, 0.35)');
  glow.addColorStop(1, 'rgba(120, 200, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, 30, 0, Math.PI * 2);
  ctx.fill();
  // A four-pointed star that slowly turns.
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(spin);
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(3, -3, 16, 0);
  ctx.quadraticCurveTo(3, 3, 0, 16);
  ctx.quadraticCurveTo(-3, 3, -16, 0);
  ctx.quadraticCurveTo(-3, -3, 0, -16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // A faint cross flare.
  ctx.strokeStyle = 'rgba(234, 252, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(item.x - 24, item.y);
  ctx.lineTo(item.x + 24, item.y);
  ctx.moveTo(item.x, item.y - 24);
  ctx.lineTo(item.x, item.y + 24);
  ctx.stroke();
}

function drawFlameIcon(ctx, x, y, scale, lit, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (!lit) {
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#8a86a8';
  } else {
    const flick = 1 + 0.08 * Math.sin(t * 7 + x);
    ctx.scale(flick, flick);
    ctx.fillStyle = '#ff9a3d';
  }
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(8, -2, 7, 4);
  ctx.quadraticCurveTo(6, 10, 0, 10);
  ctx.quadraticCurveTo(-6, 10, -7, 4);
  ctx.quadraticCurveTo(-8, -2, 0, -12);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(4, 1, 3, 5);
    ctx.quadraticCurveTo(2, 8, 0, 8);
    ctx.quadraticCurveTo(-2, 8, -3, 5);
    ctx.quadraticCurveTo(-4, 1, 0, -4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawLantern(ctx, s) {
  const L = s.lantern;
  const t = s.time;
  const blink = s.invuln > 0 && Math.floor(t * 12) % 2 === 0;
  const light = s.light / LIGHT_MAX;
  const flick = 0.92 + 0.08 * Math.sin(t * 9) + 0.04 * Math.sin(t * 23);

  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;

  // The warm halo the lantern throws on the night.
  const haloR = 110 + 46 * light;
  const halo = ctx.createRadialGradient(L.x, L.y, 8, L.x, L.y, haloR);
  halo.addColorStop(0, `rgba(255, 196, 90, ${0.5 * flick})`);
  halo.addColorStop(0.45, `rgba(255, 160, 70, ${0.22 * flick})`);
  halo.addColorStop(1, 'rgba(255, 160, 70, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(L.x, L.y, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(L.x, L.y);
  ctx.rotate(L.tilt);
  // Hanging ring and cord.
  ctx.strokeStyle = '#d8b25e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -44, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -37);
  ctx.lineTo(0, -30);
  ctx.stroke();
  // The paper body: a warm, ribbed lantern.
  const body = ctx.createLinearGradient(-26, 0, 26, 0);
  body.addColorStop(0, '#e8963c');
  body.addColorStop(0.5, '#ffd98a');
  body.addColorStop(1, '#e8963c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-14, -30);
  ctx.quadraticCurveTo(-28, -18, -28, 0);
  ctx.quadraticCurveTo(-28, 18, -14, 30);
  ctx.lineTo(14, 30);
  ctx.quadraticCurveTo(28, 18, 28, 0);
  ctx.quadraticCurveTo(28, -18, 14, -30);
  ctx.closePath();
  ctx.fill();
  // Ribs.
  ctx.strokeStyle = 'rgba(146, 74, 12, 0.55)';
  ctx.lineWidth = 1.6;
  for (const rx of [-18, -9, 0, 9, 18]) {
    ctx.beginPath();
    ctx.moveTo(rx * 0.55, -29);
    ctx.quadraticCurveTo(rx, 0, rx * 0.55, 29);
    ctx.stroke();
  }
  // Top and bottom caps.
  ctx.fillStyle = '#8a4d12';
  roundRect(ctx, -17, -34, 34, 7, 3);
  ctx.fill();
  roundRect(ctx, -13, 29, 26, 6, 3);
  ctx.fill();
  // The flame inside, shining through the paper.
  const fl = ctx.createRadialGradient(0, 4, 1, 0, 4, 16 * flick);
  fl.addColorStop(0, 'rgba(255, 246, 200, 0.95)');
  fl.addColorStop(0.6, 'rgba(255, 170, 60, 0.75)');
  fl.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = fl;
  ctx.beginPath();
  ctx.ellipse(0, 4, 11, 14 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tassel swaying below.
  const sway = Math.sin(t * 3.2) * 5;
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 35);
  ctx.quadraticCurveTo(sway, 44, sway * 1.4, 52);
  ctx.stroke();
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.moveTo(sway * 1.4 - 4, 52);
  ctx.lineTo(sway * 1.4 + 4, 52);
  ctx.lineTo(sway * 1.4, 62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, s) {
  const t = s.time;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Score, dead centre at the top, with a soft shadow so it reads on the sky.
  ctx.fillStyle = 'rgba(4, 6, 20, 0.45)';
  roundRect(ctx, WIDTH / 2 - 130, 10, 260, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#8fa3e8';
  ctx.font = `600 13px ${FONT_HUD}`;
  ctx.fillText('S C O R E', WIDTH / 2, 30);
  ctx.fillStyle = '#fff3cf';
  ctx.font = `700 34px ${FONT_HUD}`;
  ctx.fillText(String(s.score), WIDTH / 2, 62);
  // Light meter under the score: the lantern's glow, spent and refilled.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  roundRect(ctx, WIDTH / 2 - 70, 78, 140, 7, 3.5);
  ctx.fill();
  const lw = 140 * (s.light / LIGHT_MAX);
  const meter = ctx.createLinearGradient(WIDTH / 2 - 70, 0, WIDTH / 2 + 70, 0);
  meter.addColorStop(0, '#ffb36b');
  meter.addColorStop(1, '#ffe9a3');
  ctx.fillStyle = meter;
  if (lw > 0) {
    roundRect(ctx, WIDTH / 2 - 70, 78, lw, 7, 3.5);
    ctx.fill();
  }
  ctx.fillStyle = '#c9d2f2';
  ctx.font = `600 10px ${FONT_HUD}`;
  ctx.fillText('LANTERN LIGHT', WIDTH / 2, 97);

  // Lives, top left: one flame per life the lantern still holds.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa3e8';
  ctx.font = `600 13px ${FONT_HUD}`;
  ctx.fillText('L I V E S', 28, 30);
  for (let i = 0; i < 3; i += 1) {
    drawFlameIcon(ctx, 40 + i * 34, 52, 1.15, i < s.lives, t);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa3e8';
  ctx.font = `600 13px ${FONT_HUD}`;
  ctx.fillText('W A V E', WIDTH - 28, 30);
  ctx.fillStyle = '#fff3cf';
  ctx.font = `700 34px ${FONT_HUD}`;
  ctx.fillText(String(s.wave), WIDTH - 28, 62);
  // Star shards banked toward the next relit flame.
  ctx.fillStyle = '#9be8ff';
  ctx.font = `600 14px ${FONT_HUD}`;
  ctx.fillText(`★ ${s.shards % 3}/3`, WIDTH - 28, 84);

  // Combo, when the keeper is on a streak.
  if (s.combo >= 3 && s.screen === SCREEN_PLAY) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = `700 18px ${FONT_HUD}`;
    ctx.fillText(`COMBO x${s.combo}`, WIDTH / 2, 128);
  }
}

function drawFloaters(ctx, s) {
  ctx.textAlign = 'center';
  ctx.font = `700 17px ${FONT_HUD}`;
  for (const f of s.floaters) {
    const a = 1 - f.age / f.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5, 8, 26, 0.72)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 211, 120, 0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
}

function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.35)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, WIDTH / 2 - 330, 74, 660, 320);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a3';
  ctx.font = `700 58px ${FONT_TITLE}`;
  ctx.fillText('LUMEN DRIFT', WIDTH / 2, 152);
  ctx.fillStyle = '#9be8ff';
  ctx.font = `600 22px ${FONT_HUD}`;
  ctx.fillText('— L A N T E R N   K E E P E R —', WIDTH / 2, 188);
  ctx.fillStyle = '#e8ecff';
  ctx.font = `400 17px ${FONT_HUD}`;
  ctx.fillText('Keep the last sky lantern lit. Catch the falling fireflies,', WIDTH / 2, 232);
  ctx.fillText('dodge the storm moths, and gather star shards to relight a flame.', WIDTH / 2, 258);
  ctx.fillStyle = '#c9d2f2';
  ctx.font = `600 15px ${FONT_HUD}`;
  ctx.fillText('MOUSE or ARROW KEYS to drift  •  M to mute', WIDTH / 2, 300);
  const pulse = 0.65 + 0.35 * Math.sin(s.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = `700 20px ${FONT_HUD}`;
  ctx.fillText('CLICK  or  press  ENTER  to begin', WIDTH / 2, 342);
  ctx.globalAlpha = 1;
  if (s.best > 0) {
    ctx.fillStyle = '#8fa3e8';
    ctx.font = `600 15px ${FONT_HUD}`;
    ctx.fillText(`BEST SCORE  ${s.best}`, WIDTH / 2, 374);
  }
}

function drawGameOver(ctx, s) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.55)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, WIDTH / 2 - 300, 84, 600, 312);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = `700 44px ${FONT_TITLE}`;
  ctx.fillText('THE LIGHT FADES', WIDTH / 2, 152);
  ctx.fillStyle = '#c9d2f2';
  ctx.font = `400 17px ${FONT_HUD}`;
  ctx.fillText('The lantern went dark — but the night remembers your light.', WIDTH / 2, 186);
  ctx.fillStyle = '#8fa3e8';
  ctx.font = `600 14px ${FONT_HUD}`;
  ctx.fillText('FINAL SCORE', WIDTH / 2, 230);
  ctx.fillStyle = '#fff3cf';
  ctx.font = `700 52px ${FONT_HUD}`;
  ctx.fillText(String(s.score), WIDTH / 2, 286);
  const isBest = s.score > 0 && s.score >= s.best;
  ctx.fillStyle = isBest ? '#ffd76a' : '#8fa3e8';
  ctx.font = `700 18px ${FONT_HUD}`;
  ctx.fillText(isBest ? `★ NEW BEST  ${s.best} ★` : `BEST  ${s.best}`, WIDTH / 2, 322);
  const pulse = 0.65 + 0.35 * Math.sin(s.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = `700 19px ${FONT_HUD}`;
  ctx.fillText('Press R or CLICK to light it again', WIDTH / 2, 366);
  ctx.globalAlpha = 1;
}

/** Draw one frame of the world. `t` is the world's own clock. */
export function draw(ctx, world) {
  const s = world.state;
  const t = s.time;
  ctx.save();
  if (s.shake > 0) {
    const m = s.shake * 7;
    ctx.translate(Math.sin(t * 71) * m, Math.cos(t * 59) * m);
  }
  drawSky(ctx, s);
  for (const item of s.items) {
    if (!item.active) continue;
    if (item.kind === KIND_FIREFLY) drawFirefly(ctx, item, t);
    else if (item.kind === KIND_MOTH) drawMoth(ctx, item, t);
    else if (item.kind === KIND_SHARD) drawShard(ctx, item, t);
  }
  // Burst particles above the items, below the lantern.
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawLantern(ctx, s);
  drawFloaters(ctx, s);
  ctx.restore();

  // A red wash right after a moth hit.
  if (s.flash > 0) {
    const g = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT / 4, WIDTH / 2, HEIGHT / 2, WIDTH / 2);
    g.addColorStop(0, 'rgba(255, 60, 40, 0)');
    g.addColorStop(1, `rgba(255, 60, 40, ${0.4 * s.flash})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  drawHud(ctx, s);
  if (s.screen === SCREEN_TITLE) drawTitle(ctx, s);
  else if (s.screen === SCREEN_OVER) drawGameOver(ctx, s);
  else if (s.screen !== SCREEN_PLAY) drawTitle(ctx, s);
}
