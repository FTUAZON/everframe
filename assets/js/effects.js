/**
 * The seasonal layer. Two transparent canvases sit above the media and never receive clicks:
 *   sky     falling things, glow, decorations, lights and fireworks
 *   ground  a thin strip along the bottom edge for the tiny walkers
 *
 * Everything keeps clear of the middle of the screen: falling pieces fade as they cross it, decorations and
 * fireworks stay near the sides, and walkers never leave the strip.
 */
const TAU = Math.PI * 2;
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function sprite(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 2, size / 2); // draw in a -1..1 square
  draw(ctx);
  return canvas;
}

function softDot(color, core = 0) {
  return sprite(64, (ctx) => {
    const gradient = ctx.createRadialGradient(0, 0, core, 0, 0, 1);
    gradient.addColorStop(0, `rgb(${color} / 1)`);
    gradient.addColorStop(0.35, `rgb(${color} / .45)`);
    gradient.addColorStop(1, `rgb(${color} / 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
  });
}

const hexToRgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(' ');

function crystal() {
  return sprite(64, (ctx) => {
    ctx.strokeStyle = 'rgb(255 255 255 / .95)';
    ctx.lineWidth = 0.075;
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 6; arm += 1) {
      ctx.rotate(TAU / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -0.88);
      for (const [at, reach] of [[0.42, 0.22], [0.66, 0.17]]) {
        ctx.moveTo(-reach, -at - reach);
        ctx.lineTo(0, -at);
        ctx.lineTo(reach, -at - reach);
      }
      ctx.stroke();
    }
  });
}

function heartPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, 0.8);
  ctx.bezierCurveTo(-1.25, -0.1, -0.7, -1, 0, -0.42);
  ctx.bezierCurveTo(0.7, -1, 1.25, -0.1, 0, 0.8);
  ctx.closePath();
}

function starPath(ctx, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 ? inner * 0.9 : 0.9;
    const angle = (i / (points * 2)) * TAU - Math.PI / 2;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
}

const ball = (ctx, light, dark, x = 0, y = 0, r = 0.7) => {
  const gradient = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

const DECOR = {
  ornament: (ctx) => {
    ball(ctx, '#ff9d8f', '#a81f27', 0, 0.15, 0.68);
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(-0.14, -0.68, 0.28, 0.2);
    ctx.strokeStyle = '#e9c46a';
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.arc(0, -0.78, 0.1, 0, TAU);
    ctx.moveTo(-0.62, 0.2);
    ctx.quadraticCurveTo(0, 0.42, 0.62, 0.2);
    ctx.stroke();
  },
  star: (ctx) => {
    ctx.fillStyle = '#ffe3a1';
    starPath(ctx);
    ctx.fill();
  },
  gift: (ctx) => {
    ctx.fillStyle = '#3f9b6d';
    ctx.fillRect(-0.6, -0.3, 1.2, 0.95);
    ctx.fillStyle = '#58b886';
    ctx.fillRect(-0.7, -0.42, 1.4, 0.28);
    ctx.fillStyle = '#ffe3a1';
    ctx.fillRect(-0.11, -0.42, 0.22, 1.07);
    ctx.strokeStyle = '#ffe3a1';
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.ellipse(-0.23, -0.6, 0.22, 0.13, 0.5, 0, TAU);
    ctx.ellipse(0.23, -0.6, 0.22, 0.13, -0.5, 0, TAU);
    ctx.stroke();
  },
  balloon: (ctx, color) => {
    ctx.strokeStyle = 'rgb(255 255 255 / .5)';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(0, 0.35);
    ctx.quadraticCurveTo(0.15, 0.65, 0, 0.98);
    ctx.stroke();
    ctx.save();
    ctx.scale(0.86, 1);
    ball(ctx, '#ffffff', color, 0, -0.3, 0.62);
    ctx.restore();
  },
  heart: (ctx, color) => {
    ctx.fillStyle = color;
    heartPath(ctx);
    ctx.fill();
    ctx.fillStyle = 'rgb(255 255 255 / .3)';
    ctx.beginPath();
    ctx.ellipse(-0.42, -0.3, 0.13, 0.2, 0.6, 0, TAU);
    ctx.fill();
  },
  sun: (ctx) => {
    ctx.fillStyle = 'rgb(255 209 102 / .8)';
    starPath(ctx, 12, 0.68);
    ctx.fill();
    ball(ctx, '#fff3c9', '#ffbe3d', 0, 0, 0.52);
  },
  shell: (ctx) => {
    ctx.fillStyle = '#ffd9c2';
    ctx.beginPath();
    ctx.moveTo(-0.16, 0.65);
    ctx.quadraticCurveTo(-1, -0.1, -0.55, -0.45);
    ctx.quadraticCurveTo(0, -0.95, 0.55, -0.45);
    ctx.quadraticCurveTo(1, -0.1, 0.16, 0.65);
    ctx.fill();
    ctx.strokeStyle = '#e79f83';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) {
      ctx.moveTo(x * 0.15, 0.58);
      ctx.lineTo(x, -0.52);
    }
    ctx.stroke();
  },
  leaf: (ctx, color = '#7dbf7a') => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -0.85);
    ctx.quadraticCurveTo(0.75, -0.1, 0, 0.7);
    ctx.quadraticCurveTo(-0.75, -0.1, 0, -0.85);
    ctx.fill();
    ctx.strokeStyle = 'rgb(0 0 0 / .25)';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.moveTo(0, -0.7);
    ctx.lineTo(0, 0.95);
    ctx.stroke();
  },
  cloud: (ctx) => {
    ctx.fillStyle = 'rgb(214 230 242 / .75)';
    ctx.beginPath();
    for (const [x, y, r] of [[-0.45, 0.1, 0.32], [0, -0.12, 0.44], [0.45, 0.08, 0.34]]) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
    ctx.rect(-0.5, 0.08, 1, 0.34);
    ctx.fill();
  },
  pumpkin: (ctx) => {
    ctx.fillStyle = '#4f7a3a';
    ctx.fillRect(-0.08, -0.75, 0.16, 0.3);
    for (const x of [-0.38, 0.38, 0]) {
      ctx.fillStyle = x ? '#d9661f' : '#f08332';
      ctx.beginPath();
      ctx.ellipse(x, 0.1, 0.42, 0.58, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    for (const x of [-0.28, 0.28]) {
      ctx.moveTo(x, -0.16);
      ctx.lineTo(x + 0.15, 0.08);
      ctx.lineTo(x - 0.15, 0.08);
    }
    ctx.moveTo(-0.42, 0.24);
    ctx.quadraticCurveTo(0, 0.62, 0.42, 0.24);
    ctx.quadraticCurveTo(0, 0.38, -0.42, 0.24);
    ctx.fill();
  },
  bat: (ctx) => {
    ctx.fillStyle = '#2b2340';
    ctx.strokeStyle = 'rgb(180 160 255 / .5)';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(0, -0.12);
    ctx.lineTo(0.1, -0.32);
    ctx.lineTo(0.18, -0.12);
    ctx.quadraticCurveTo(0.6, -0.55, 0.98, -0.1);
    ctx.quadraticCurveTo(0.7, -0.05, 0.62, 0.2);
    ctx.quadraticCurveTo(0.38, 0, 0.2, 0.18);
    ctx.lineTo(0, 0.42);
    ctx.lineTo(-0.2, 0.18);
    ctx.quadraticCurveTo(-0.38, 0, -0.62, 0.2);
    ctx.quadraticCurveTo(-0.7, -0.05, -0.98, -0.1);
    ctx.quadraticCurveTo(-0.6, -0.55, -0.18, -0.12);
    ctx.lineTo(-0.1, -0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
};

// What falls: how fast (px/s at 1080p), how far it sways, how big, how many at 100%.
const FALL = {
  snow: { speed: [28, 95], sway: 26, size: [4.5, 15], count: 300 },
  rain: { speed: [900, 1500], sway: 0, size: [12, 26], count: 240 },
  petals: { speed: [30, 70], sway: 60, size: [9, 18], count: 70, spin: 1 },
  hearts: { speed: [-28, -60], sway: 34, size: [8, 20], count: 60 },
  confetti: { speed: [50, 120], sway: 40, size: [5, 10], count: 120, spin: 4 },
  leaves: { speed: [35, 80], sway: 80, size: [12, 24], count: 45, spin: 1.2 },
  bubbles: { speed: [-18, -50], sway: 22, size: [6, 22], count: 55 },
};
const FALL_COLORS = {
  petals: ['#ffd3dc', '#fff1e6', '#f7b9c8'],
  hearts: ['#ff6f8d', '#ffb0c0', '#e94b6c'],
  confetti: ['#ff7ab8', '#ffd166', '#6fd3ff', '#8be39a', '#ffffff'],
  leaves: ['#d9722b', '#b8472a', '#e0a33a'],
};

function fallSprites(kind, colors) {
  const tints = (colors ?? FALL_COLORS[kind] ?? []);
  if (kind === 'snow') return [softDot('255 255 255', 0.1), crystal()];
  if (kind === 'petals') return tints.map((c) => sprite(48, (ctx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, -0.8);
    ctx.bezierCurveTo(0.9, -0.5, 0.6, 0.6, 0, 0.8);
    ctx.bezierCurveTo(-0.6, 0.6, -0.9, -0.5, 0, -0.8);
    ctx.fill();
  }));
  if (kind === 'hearts') return tints.map((c) => sprite(48, (ctx) => DECOR.heart(ctx, c)));
  if (kind === 'leaves') return tints.map((c) => sprite(48, (ctx) => DECOR.leaf(ctx, c)));
  if (kind === 'confetti') return tints.map((c) => sprite(16, (ctx) => { ctx.fillStyle = c; ctx.fillRect(-0.9, -0.55, 1.8, 1.1); }));
  if (kind === 'bubbles') return [sprite(64, (ctx) => {
    ctx.strokeStyle = 'rgb(255 255 255 / .7)';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.arc(0, 0, 0.9, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 0.09;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 0.68, Math.PI * 1.1, Math.PI * 1.4);
    ctx.stroke();
  })];
  return [];
}

// ---- tiny walkers -------------------------------------------------------------------------------------------

const SKIN = ['#f3cba8', '#e2ac82', '#c68a5f', '#9a6440', '#74482d'];
const HAIR = ['#2a1d17', '#4a2f20', '#171313', '#7a4d2b', '#c9c4bd'];
const OUTFITS = {
  winter: { tops: ['#b83a3a', '#2f6f56', '#35588f', '#d99a3c', '#7a4a78'], legs: ['#2c3345', '#3d3230'], hats: ['santa', 'beanie', 'beanie'], scarf: ['#f4e7cf', '#d94f45', '#7fc6a4'], held: [null, null, 'gift'] },
  party: { tops: ['#d8508c', '#3f7fd0', '#e6a93a', '#6b57c9', '#2f9d86'], legs: ['#23283a', '#3a2f45'], hats: ['party', 'party', null], held: [null, 'balloon'] },
  love: { tops: ['#d14d68', '#f0b8c0', '#8e3b52', '#efe3da'], legs: ['#33283a', '#2b3242'], hats: [null, null, 'beanie'], held: [null, 'heart'] },
  summer: { tops: ['#ffb83d', '#36b3a8', '#ff7b61', '#f7f1e4'], legs: ['skin'], shorts: ['#2f6fa8', '#e8ddc6'], hats: ['sun', null], held: [null, 'balloon'] },
  rain: { tops: ['#f2c230', '#3f7fc4', '#d9574a', '#4a9a77'], legs: ['#2b3a4d'], hats: ['hood'], held: ['umbrella', 'umbrella', null] },
  halloween: { tops: ['#3b2a57', '#24242e', '#c9641f'], legs: ['#1d1a26'], hats: ['witch', 'witch', null], held: [null, 'pumpkin'], ghosts: true },
};

class Walker {
  constructor(theme, scale) {
    const kit = theme.outfit === 'custom'
      ? { ...OUTFITS.love, tops: theme.outfitColors, held: [null, 'heart'] }
      : OUTFITS[theme.outfit] ?? OUTFITS.love;
    this.kind = Math.random() < 0.16 ? 'dog' : kit.ghosts && Math.random() < 0.3 ? 'ghost' : 'person';
    this.child = this.kind === 'person' && Math.random() < 0.35;
    this.height = scale * (this.kind === 'dog' ? 0.62 : this.child ? 0.72 : rand(0.92, 1.05));
    this.skin = pick(SKIN);
    this.hair = pick(HAIR);
    this.top = pick(kit.tops);
    this.leg = pick(kit.legs) === 'skin' ? this.skin : pick(kit.legs);
    this.shorts = kit.shorts && pick(kit.shorts);
    this.hat = pick(kit.hats);
    this.hatColor = pick(kit.tops);
    this.scarf = kit.scarf && pick(kit.scarf);
    this.held = pick(kit.held);
    this.longHair = Math.random() < 0.45;
    this.pace = this.height * rand(0.42, 0.62) * (this.kind === 'dog' ? 1.25 : 1);
    this.phase = rand(0, TAU);
    this.moving = 1;
    this.state = 'walk';
    this.wait = 0;
    this.cooldown = 4;
  }

  pose(state, seconds) {
    this.state = state;
    this.wait = seconds;
    this.cooldown = seconds + 20;
  }
}

function limb(ctx, x, y, angle, bend, length, width, color, foot) {
  const kx = x + Math.sin(angle) * length;
  const ky = y + Math.cos(angle) * length;
  const lower = angle - bend;
  const fx = kx + Math.sin(lower) * length;
  const fy = ky + Math.cos(lower) * length;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(kx, ky);
  ctx.lineTo(fx, fy);
  ctx.stroke();
  if (foot) {
    ctx.strokeStyle = foot;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 0.07, fy + 0.005);
    ctx.stroke();
  }
  return [fx, fy];
}

const HATS = {
  santa(ctx) {
    ctx.fillStyle = '#c93434';
    ctx.beginPath();
    ctx.moveTo(-0.17, -0.87);
    ctx.quadraticCurveTo(-0.08, -1.12, -0.24, -1.1);
    ctx.quadraticCurveTo(0.08, -1.2, 0.17, -0.87);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(-0.19, -0.91, 0.38, 0.075, 0.035);
    ctx.arc(-0.25, -1.08, 0.05, 0, TAU);
    ctx.fill();
  },
  beanie(ctx, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -0.86, 0.178, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgb(255 255 255 / .85)';
    ctx.beginPath();
    ctx.arc(0, -1.06, 0.05, 0, TAU);
    ctx.fill();
  },
  party(ctx, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-0.11, -0.94);
    ctx.lineTo(0, -1.24);
    ctx.lineTo(0.11, -0.94);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(0, -1.24, 0.04, 0, TAU);
    ctx.fill();
  },
  sun(ctx) {
    ctx.fillStyle = '#e9cd94';
    ctx.beginPath();
    ctx.ellipse(0, -0.9, 0.3, 0.05, 0, 0, TAU);
    ctx.ellipse(0, -0.94, 0.15, 0.1, 0, Math.PI, 0);
    ctx.fill();
  },
  hood(ctx, _, top) {
    ctx.fillStyle = top;
    ctx.beginPath();
    ctx.arc(-0.02, -0.82, 0.2, Math.PI * 0.75, Math.PI * 1.85);
    ctx.fill();
  },
  witch(ctx) {
    ctx.fillStyle = '#1b1526';
    ctx.beginPath();
    ctx.ellipse(0, -0.92, 0.29, 0.045, 0, 0, TAU);
    ctx.moveTo(-0.15, -0.93);
    ctx.quadraticCurveTo(-0.05, -1.15, -0.12, -1.3);
    ctx.quadraticCurveTo(0.08, -1.15, 0.15, -0.93);
    ctx.fill();
    ctx.fillStyle = '#ffa04d';
    ctx.fillRect(-0.14, -0.985, 0.28, 0.035);
  },
};

function drawHeld(ctx, kind, [x, y], time, color) {
  ctx.lineWidth = 0.02;
  if (kind === 'gift' || kind === 'pumpkin' || kind === 'heart') {
    ctx.save();
    ctx.translate(x + 0.03, y + (kind === 'heart' ? -0.04 : 0.06));
    ctx.scale(0.12, 0.12);
    DECOR[kind](ctx, '#ff6f8d');
    ctx.restore();
  } else if (kind === 'balloon') {
    const sway = Math.sin(time * 1.3) * 0.04;
    ctx.strokeStyle = 'rgb(255 255 255 / .6)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 0.06, y - 0.4, x + sway, y - 0.72);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + sway, y - 0.86, 0.12, 0.15, 0, 0, TAU);
    ctx.fill();
  } else if (kind === 'umbrella') {
    ctx.strokeStyle = '#d8dde3';
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 0.04, -1.2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x - 0.08, -1.1, 0.36, Math.PI, 0);
    ctx.quadraticCurveTo(x + 0.16, -1.16, x + 0.04, -1.1);
    ctx.quadraticCurveTo(x - 0.08, -1.16, x - 0.2, -1.1);
    ctx.quadraticCurveTo(x - 0.32, -1.16, x - 0.44, -1.1);
    ctx.fill();
  }
}

function drawPerson(ctx, w, time) {
  const swing = 0.52 * w.moving;
  const leg = (phase) => [Math.sin(phase) * swing, Math.max(0, Math.cos(phase)) * 0.95 * w.moving];
  const bob = Math.abs(Math.cos(w.phase)) * 0.018 * w.moving;
  const waving = w.state === 'greet';
  const boots = '#201b1d';
  ctx.translate(0, -bob);
  limb(ctx, -0.01, -0.33, ...leg(w.phase + Math.PI), 0.155, 0.1, w.leg, boots);
  limb(ctx, -0.02, -0.6, -Math.sin(w.phase + Math.PI) * 0.6 * w.moving, -0.25, 0.12, 0.075, w.top);
  limb(ctx, 0.01, -0.33, ...leg(w.phase), 0.155, 0.1, w.leg, boots);
  if (w.shorts) {
    ctx.fillStyle = w.shorts;
    ctx.fillRect(-0.1, -0.38, 0.21, 0.14);
  }

  ctx.fillStyle = w.top;
  ctx.beginPath();
  ctx.moveTo(-0.1, -0.65);
  ctx.quadraticCurveTo(0, -0.69, 0.1, -0.65);
  ctx.lineTo(0.15, -0.29);
  ctx.quadraticCurveTo(0, -0.25, -0.15, -0.29);
  ctx.closePath();
  ctx.fill();

  // Head leans back when looking up at the screen.
  ctx.save();
  ctx.translate(0, -0.66);
  ctx.rotate(w.state === 'look' ? -0.28 : waving ? Math.sin(time * 5) * 0.05 : 0);
  ctx.translate(0, 0.66);
  ctx.fillStyle = w.hair;
  ctx.beginPath();
  ctx.arc(-0.025, -0.84, 0.18, 0, TAU);
  if (w.longHair) ctx.roundRect(-0.2, -0.85, 0.2, 0.26, 0.07);
  ctx.fill();
  ctx.fillStyle = w.skin;
  ctx.beginPath();
  ctx.arc(0.025, -0.81, 0.15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#231a18';
  ctx.beginPath();
  ctx.arc(0.09, -0.83, 0.018, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgb(230 100 90 / .35)';
  ctx.beginPath();
  ctx.arc(0.055, -0.765, 0.03, 0, TAU);
  ctx.fill();
  if (w.hat) HATS[w.hat](ctx, w.hatColor, w.top);
  ctx.restore();

  if (w.scarf) {
    ctx.strokeStyle = w.scarf;
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    ctx.moveTo(-0.1, -0.655);
    ctx.lineTo(0.1, -0.655);
    ctx.moveTo(-0.09, -0.65);
    ctx.lineTo(-0.2 - 0.05 * w.moving, -0.55 + Math.sin(time * 4 + w.phase) * 0.02);
    ctx.stroke();
  }

  const carrying = w.held && !waving;
  const angle = waving ? 2.5 + Math.sin(time * 11) * 0.28 : carrying ? 0.75 : Math.sin(w.phase + Math.PI) * 0.6 * w.moving;
  const hand = limb(ctx, 0.01, -0.6, angle, waving ? 0.2 : -0.35, 0.125, 0.08, w.top);
  ctx.fillStyle = w.skin;
  ctx.beginPath();
  ctx.arc(hand[0], hand[1], 0.042, 0, TAU);
  ctx.fill();
  if (carrying) drawHeld(ctx, w.held, hand, time + w.phase, w.hatColor);
}

function drawDog(ctx, w, time) {
  const coat = w.hair === '#171313' ? '#8a5a35' : w.hair;
  const swing = 0.6 * w.moving;
  for (const [x, phase] of [[-0.3, 0], [0.26, Math.PI], [-0.24, Math.PI], [0.32, 0]]) {
    limb(ctx, x, -0.36, Math.sin(w.phase * 1.4 + phase) * swing, Math.max(0, Math.cos(w.phase * 1.4 + phase)) * 0.6 * w.moving, 0.17, 0.11, coat);
  }
  ctx.strokeStyle = coat;
  ctx.lineWidth = 0.09;
  ctx.beginPath();
  ctx.moveTo(-0.38, -0.5);
  ctx.quadraticCurveTo(-0.55, -0.55, -0.56 + Math.sin(time * (w.state === 'greet' ? 22 : 10)) * 0.07, -0.78);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, -0.46, 0.44, 0.19, 0, 0, TAU);
  ctx.ellipse(0.44, -0.72, 0.19, 0.17, 0, 0, TAU);
  ctx.ellipse(0.6, -0.67, 0.13, 0.09, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgb(0 0 0 / .35)';
  ctx.beginPath();
  ctx.ellipse(0.34, -0.7, 0.07, 0.15, 0.25, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#171313';
  ctx.beginPath();
  ctx.arc(0.71, -0.7, 0.035, 0, TAU);
  ctx.arc(0.5, -0.77, 0.022, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = w.top;
  ctx.lineWidth = 0.07;
  ctx.beginPath();
  ctx.moveTo(0.28, -0.58);
  ctx.lineTo(0.42, -0.53);
  ctx.stroke();
}

function drawGhost(ctx, w, time) {
  ctx.translate(0, -0.1 + Math.sin(time * 2 + w.phase) * 0.04);
  ctx.fillStyle = 'rgb(245 243 255 / .92)';
  ctx.beginPath();
  ctx.moveTo(-0.25, 0);
  ctx.lineTo(-0.23, -0.6);
  ctx.bezierCurveTo(-0.22, -1.02, 0.22, -1.02, 0.23, -0.6);
  ctx.lineTo(0.25, 0);
  for (let i = 0; i < 4; i += 1) ctx.quadraticCurveTo(0.19 - i * 0.125, i % 2 ? 0.06 : -0.1, 0.125 - i * 0.125, 0);
  ctx.fill();
  ctx.fillStyle = '#2b2340';
  ctx.beginPath();
  ctx.ellipse(0.02, -0.66, 0.035, 0.055, 0, 0, TAU);
  ctx.ellipse(0.15, -0.66, 0.035, 0.055, 0, 0, TAU);
  ctx.fill();
}

const DRAW = { person: drawPerson, dog: drawDog, ghost: drawGhost };

// ---- the engine ---------------------------------------------------------------------------------------------

class Effects {
  constructor({ sky, ground, settings }) {
    this.sky = sky;
    this.ground = ground;
    this.skyCtx = sky.getContext('2d');
    this.groundCtx = ground.getContext('2d');
    this.settings = settings;
    this.time = 0;
    this.fade = 0;
    this.quality = 1;
    this.slowFor = 0;
    this.skip = false;
    this.clear();
    new ResizeObserver(() => this.resize()).observe(sky);
    this.resize();
    requestAnimationFrame((now) => { this.last = now; this.frame(now); });
  }

  clear() {
    this.falling = [];
    this.glows = [];
    this.pieces = [];
    this.rockets = [];
    this.sparks = [];
    this.walkers = [];
    this.nextRocket = this.time + 3;
    this.nextWalker = this.time + 1;
  }

  /** Fades the old season out, swaps, and fades the new one in. */
  setTheme(theme) {
    if (JSON.stringify(theme) === JSON.stringify(this.pending ?? this.theme)) return;
    this.pending = theme;
    if (!this.theme) this.applyTheme();
  }

  applyTheme() {
    this.theme = this.pending;
    this.pending = null;
    this.clear();
    const { theme } = this;
    this.fallArt = theme.fall ? fallSprites(theme.fall, theme.fallColors) : [];
    this.glowArt = softDot(theme.glow);
    const tints = theme.outfitColors ?? theme.fireworks ?? theme.lights ?? ['#ff8fa8'];
    this.decorArt = Object.fromEntries(theme.decor.map((name) => [name, tints.slice(0, 3).map((c) => sprite(96, (ctx) => DECOR[name](ctx, name === 'leaf' ? undefined : c)))]));
    this.bulbArt = (theme.lights ?? []).map((c) => [softDot(hexToRgb(c), 0.05), c]);
    this.sparkArt = new Map((theme.fireworks ?? []).map((c) => [c, softDot(hexToRgb(c), 0.1)]));
  }

  resize() {
    // Soft shapes do not need every pixel of a 4K panel, so the canvas is capped near 1080p.
    const width = this.sky.clientWidth || innerWidth;
    const height = this.sky.clientHeight || innerHeight;
    this.width = width;
    this.height = height;
    this.unit = Math.min(width, height * 1.78) / 1920;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.max(1, 2200 / width));
    this.sky.width = width * ratio;
    this.sky.height = height * ratio;
    this.skyCtx.setTransform(ratio, 0, 0, ratio, 0, 0);

    this.person = Math.max(30, Math.min(64, height * 0.052));
    this.strip = Math.ceil(this.person * 1.75);
    const sharp = Math.min(devicePixelRatio || 1, 2);
    this.ground.style.height = `${this.strip}px`;
    this.ground.width = width * sharp;
    this.ground.height = this.strip * sharp;
    this.groundCtx.setTransform(sharp, 0, 0, sharp, 0, 0);
    this.falling = [];
    this.glows = [];
    this.pieces = [];
  }

  frame(now) {
    requestAnimationFrame((next) => this.frame(next));
    // Slow drifting looks the same at half the frame rate and costs half as much. Fireworks get every frame.
    const busy = this.rockets.length || this.sparks.length;
    this.skip = !this.skip;
    if (this.skip && !busy && now - this.last < 24) return;
    const gap = (now - this.last) / 1000;
    this.last = now;
    if (!this.theme) return;
    const dt = Math.min(gap, 0.1);
    this.time += dt;

    // If the device cannot keep up for a few seconds, draw less.
    this.slowFor = gap > 0.055 && gap < 1 ? this.slowFor + gap : Math.max(0, this.slowFor - gap * 0.5);
    if (this.slowFor > 3 && this.quality > 0.3) {
      this.quality *= 0.7;
      this.slowFor = 0;
      this.retryAt = this.time + 300;
    } else if (this.quality < 1 && this.time > this.retryAt) {
      this.quality = Math.min(1, this.quality / 0.7); // it may only have been a busy moment
      this.retryAt = this.time + 300;
    }

    this.fade = Math.max(0, Math.min(1, this.fade + (this.pending ? -dt / 1.2 : dt / 2)));
    if (this.pending && this.fade === 0) this.applyTheme();
    const strength = (this.settings.effectsOpacity / 100) * this.fade;

    const { skyCtx: ctx } = this;
    ctx.clearRect(0, 0, this.width, this.height);
    if (strength > 0) {
      this.drawGlow(ctx, dt, strength);
      this.drawDecor(ctx, dt, strength);
      this.drawFalling(ctx, dt, strength);
      this.drawFireworks(ctx, dt, strength);
      this.drawLights(ctx, strength);
      ctx.globalAlpha = 1;
    }
    this.drawWalkers(dt, strength);
  }

  /** 1 at the edges, about a third in the middle, so faces stay clear. */
  clearance(x, y) {
    const dx = (x / this.width - 0.5) / 0.42;
    const dy = (y / this.height - 0.5) / 0.46;
    return 0.35 + 0.65 * Math.min(1, dx * dx + dy * dy);
  }

  /** Grow or shrink a list to match its setting. */
  match(list, count, make) {
    while (list.length < count) list.push(make(true));
    if (list.length > count) list.length = count;
  }

  drawFalling(ctx, dt, strength) {
    const kind = this.theme.fall;
    if (!kind) return;
    const spec = FALL[kind];
    const area = Math.min(1.4, (this.width * this.height) / (1920 * 1080));
    const count = Math.round(spec.count * (this.settings.fall / 100) * area * this.quality);
    const place = (piece, anywhere) => {
      piece.depth = Math.random() ** 1.35; // most are small and far away
      piece.x = rand(-40, this.width + 40);
      const up = spec.speed[0] < 0;
      piece.y = anywhere ? rand(0, this.height) : up ? this.height + 30 : -30;
      piece.vy = (spec.speed[0] + (spec.speed[1] - spec.speed[0]) * piece.depth) * Math.max(0.6, this.unit);
      piece.size = (spec.size[0] + (spec.size[1] - spec.size[0]) * piece.depth) * Math.max(0.7, this.unit);
      piece.art = kind === 'snow' ? this.fallArt[piece.depth > 0.55 ? 1 : 0] : pick(this.fallArt);
      piece.sway = rand(0, TAU);
      piece.swayRate = rand(0.3, 0.9);
      piece.angle = rand(0, TAU);
      piece.spin = rand(-1, 1) * (spec.spin ?? 0.4);
      return piece;
    };
    this.match(this.falling, count, () => place({}, true));
    const wind = Math.sin(this.time * 0.13) * 14;

    if (kind === 'rain') {
      ctx.strokeStyle = 'rgb(200 222 240)';
      ctx.lineCap = 'round';
      for (const drop of this.falling) {
        drop.y += drop.vy * dt;
        drop.x -= drop.vy * dt * 0.09;
        if (drop.y > this.height + 30) place(drop, false);
        ctx.globalAlpha = strength * (0.12 + drop.depth * 0.3) * this.clearance(drop.x, drop.y);
        ctx.lineWidth = 0.7 + drop.depth;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x + drop.size * 0.09, drop.y - drop.size);
        ctx.stroke();
      }
      return;
    }
    for (const piece of this.falling) {
      piece.y += piece.vy * dt;
      piece.angle += piece.spin * dt;
      piece.x += wind * (0.3 + piece.depth) * dt;
      const x = piece.x + Math.sin(this.time * piece.swayRate + piece.sway) * spec.sway * (0.3 + piece.depth);
      if (piece.y > this.height + 40 || piece.y < -40) place(piece, false);
      if (piece.x < -60) piece.x += this.width + 100;
      if (piece.x > this.width + 60) piece.x -= this.width + 100;
      ctx.globalAlpha = strength * (0.6 + piece.depth * 0.4) * this.clearance(x, piece.y);
      const size = piece.size;
      if (piece.art === this.fallArt[0] && kind === 'snow') ctx.drawImage(piece.art, x - size, piece.y - size, size * 2, size * 2);
      else {
        ctx.save();
        ctx.translate(x, piece.y);
        ctx.rotate(kind === 'hearts' ? Math.sin(piece.angle) * 0.35 : piece.angle);
        if (kind === 'confetti') ctx.scale(1, Math.cos(piece.angle * 2.3));
        ctx.drawImage(piece.art, -size, -size, size * 2, size * 2);
        ctx.restore();
      }
    }
  }

  drawGlow(ctx, dt, strength) {
    const count = Math.round((this.settings.particles / 100) * 60 * this.quality);
    this.match(this.glows, count, () => ({ x: rand(0, this.width), y: rand(0, this.height), size: rand(4, 22) * Math.max(0.7, this.unit), rise: rand(4, 16), phase: rand(0, TAU), rate: rand(0.3, 1) }));
    ctx.globalCompositeOperation = 'lighter';
    for (const dot of this.glows) {
      dot.y -= dot.rise * dt;
      if (dot.y < -30) Object.assign(dot, { y: this.height + 30, x: rand(0, this.width) });
      const x = dot.x + Math.sin(this.time * 0.2 + dot.phase) * 30;
      ctx.globalAlpha = strength * 0.4 * (0.5 + 0.5 * Math.sin(this.time * dot.rate + dot.phase)) * this.clearance(x, dot.y);
      ctx.drawImage(this.glowArt, x - dot.size, dot.y - dot.size, dot.size * 2, dot.size * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawDecor(ctx, dt, strength) {
    const names = this.theme.decor;
    const count = this.settings.decor && names.length ? 8 : 0;
    this.match(this.pieces, count, () => {
      const name = names[this.pieces.length % names.length];
      return { art: pick(this.decorArt[name]), left: this.pieces.length % 2 === 0, x: rand(0.02, 0.13), y: rand(0, 1), size: rand(12, 24) * Math.max(0.8, this.unit), rise: rand(5, 11), phase: rand(0, TAU) };
    });
    for (const piece of this.pieces) {
      piece.y -= (piece.rise * dt) / this.height;
      if (piece.y < -0.06) piece.y = 1.06;
      const x = (piece.left ? piece.x : 1 - piece.x) * this.width + Math.sin(this.time * 0.35 + piece.phase) * 18;
      // Fade out near the clock and caption so nothing drifts behind the words.
      const fromWords = this.settings.clockPosition.startsWith('top') ? piece.y - 0.3 : 0.66 - piece.y;
      ctx.globalAlpha = strength * 0.7 * Math.max(0, Math.min(1, fromWords / 0.1));
      ctx.save();
      ctx.translate(x, piece.y * this.height);
      ctx.rotate(Math.sin(this.time * 0.5 + piece.phase) * 0.22);
      ctx.drawImage(piece.art, -piece.size, -piece.size, piece.size * 2, piece.size * 2);
      ctx.restore();
    }
  }

  drawLights(ctx, strength) {
    if (!this.settings.lights || !this.bulbArt.length) return;
    const swags = Math.max(3, Math.round(this.width / 340));
    const span = this.width / swags;
    const sag = 26 * Math.max(0.7, this.unit);
    const size = 5 * Math.max(0.8, this.unit);
    ctx.globalAlpha = strength * 0.55;
    ctx.strokeStyle = '#16211b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < swags; i += 1) {
      ctx.moveTo(i * span, -3);
      ctx.quadraticCurveTo((i + 0.5) * span, sag * 2, (i + 1) * span, -3);
    }
    ctx.stroke();
    let index = 0;
    for (let i = 0; i < swags; i += 1) {
      for (let j = 0; j < 6; j += 1, index += 1) {
        const t = (j + 0.5) / 6;
        const x = (i + t) * span;
        const y = -3 * (1 - t) ** 2 + 2 * t * (1 - t) * sag * 2 - 3 * t ** 2 + size;
        const [glow, color] = this.bulbArt[index % this.bulbArt.length];
        const shine = 0.62 + 0.38 * Math.sin(this.time * 1.4 + index * 2.4);
        ctx.globalAlpha = strength * shine * 0.75;
        ctx.drawImage(glow, x - size * 4, y - size * 4, size * 8, size * 8);
        ctx.globalAlpha = strength * (0.55 + shine * 0.4);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x, y, size * 0.62, size * 0.95, 0, 0, TAU);
        ctx.fill();
      }
    }
  }

  drawFireworks(ctx, dt, strength) {
    const colors = this.theme.fireworks;
    const rate = colors ? this.settings.fireworks * (this.theme.fireworksRate ?? 1) : 0;
    if (rate > 0 && this.time > this.nextRocket) {
      this.nextRocket = this.time + (60 / rate) * rand(0.5, 1.5);
      const volley = Math.random() < 0.35 ? 2 : 1;
      for (let i = 0; i < volley; i += 1) {
        const x = (Math.random() < 0.5 ? rand(0.06, 0.23) : rand(0.77, 0.94)) * this.width;
        this.rockets.push({ x, y: this.height * 0.92, from: this.height * 0.92, to: this.height * rand(0.13, 0.36), age: -i * 0.5, color: pick(colors), lean: rand(-25, 25) });
      }
    } else if (rate === 0) this.nextRocket = this.time + 2;
    if (!this.rockets.length && !this.sparks.length) return;

    ctx.globalCompositeOperation = 'lighter';
    this.rockets = this.rockets.filter((rocket) => {
      rocket.age += dt;
      if (rocket.age < 0) return true;
      const t = Math.min(1, rocket.age / 1.25);
      const eased = 1 - (1 - t) ** 2.2;
      rocket.y = rocket.from + (rocket.to - rocket.from) * eased;
      const x = rocket.x + rocket.lean * eased;
      ctx.globalAlpha = strength * 0.7 * (1 - t * 0.6);
      const art = this.sparkArt.get(rocket.color);
      for (let i = 0; i < 6; i += 1) ctx.drawImage(art, x - 3, rocket.y + i * 7 * (1 - t) - 3, 6, 6);
      if (t < 1) return true;
      this.burst(x, rocket.y, rocket.color, colors);
      return false;
    });
    this.sparks = this.sparks.filter((spark) => {
      spark.age += dt;
      const life = spark.age / spark.life;
      if (life >= 1) return false;
      const drag = Math.exp(-1.7 * dt);
      spark.vx *= drag;
      spark.vy = spark.vy * drag + 46 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      const flicker = life > 0.6 && spark.twinkle ? 0.5 + 0.5 * Math.sin(spark.age * 40) : 1;
      const alpha = strength * (1 - life) ** 1.3 * flicker;
      const size = spark.size * (1 - life * 0.5);
      for (let i = 0; i < 3; i += 1) {
        ctx.globalAlpha = alpha * (1 - i * 0.3);
        ctx.drawImage(spark.art, spark.x - spark.vx * i * 0.022 - size, spark.y - spark.vy * i * 0.022 - size, size * 2, size * 2);
      }
      return true;
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  burst(x, y, color, colors) {
    const count = Math.round(rand(70, 110) * this.quality);
    const power = rand(270, 420) * Math.max(0.6, this.unit);
    const second = Math.random() < 0.5 ? pick(colors) : color;
    const ring = Math.random() < 0.25;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + rand(-0.05, 0.05);
      const speed = power * (ring ? rand(0.92, 1) : Math.sqrt(Math.random()) * 1.05);
      this.sparks.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: rand(1.5, 2.6),
        size: rand(3.2, 6) * Math.max(0.8, this.unit), art: this.sparkArt.get(i % 3 ? color : second), twinkle: Math.random() < 0.5,
      });
    }
  }

  // Walkers cross from one side to the other. When two meet they may stop and wave; now and then one looks up.
  drawWalkers(dt, strength) {
    const ctx = this.groundCtx;
    const wanted = this.theme.outfit && strength > 0 ? this.settings.characters : 0;
    if (!wanted && !this.walkers.length) return;
    ctx.clearRect(0, 0, this.width, this.strip);
    if (!wanted) {
      this.walkers = [];
      return;
    }
    if (this.walkers.length < wanted && this.time > this.nextWalker) {
      const walker = new Walker(this.theme, this.person);
      walker.dir = Math.random() < 0.5 ? 1 : -1;
      walker.x = walker.dir > 0 ? -this.person : this.width + this.person;
      this.walkers.push(walker);
      this.nextWalker = this.time + rand(2, 9);
      // Sometimes a child or a dog tags along.
      if (walker.kind === 'person' && !walker.child && this.walkers.length < wanted && Math.random() < 0.45) {
        const friend = new Walker(this.theme, this.person);
        if (friend.kind === 'person') {
          friend.child = true;
          friend.height = this.person * 0.7;
        }
        Object.assign(friend, { dir: walker.dir, x: walker.x - walker.dir * this.person * 0.62, pace: walker.pace, leader: walker });
        this.walkers.push(friend);
      }
    }

    for (const [i, a] of this.walkers.entries()) {
      a.cooldown -= dt;
      if (a.state === 'walk') {
        for (const b of this.walkers.slice(i + 1)) {
          const gap = (b.x - a.x) * a.dir;
          if (b.state === 'walk' && a.dir !== b.dir && gap > 0 && gap < this.person * 1.05 && a.cooldown < 0 && b.cooldown < 0) {
            const seconds = rand(2.2, 3.4);
            for (const w of this.walkers) if (w === a || w === b || w.leader === a || w.leader === b) w.pose('greet', seconds);
            a.hearts = this.time;
          }
        }
        if (a.state === 'walk' && !a.leader && a.cooldown < 0 && Math.random() < dt * 0.05) {
          const seconds = rand(2, 4);
          for (const w of this.walkers) if (w === a || w.leader === a) w.pose('look', seconds);
        }
      } else {
        a.wait -= dt;
        if (a.wait <= 0) a.state = 'walk';
      }
      a.moving += ((a.state === 'walk' ? 1 : 0) - a.moving) * Math.min(1, dt * 7);
      const distance = a.pace * a.moving * dt;
      a.x += a.dir * distance;
      a.phase += (distance / (a.height * 0.62)) * TAU; // steps match the ground covered, so feet do not slide
    }
    this.walkers = this.walkers.filter((w) => w.x > -this.person * 2.5 && w.x < this.width + this.person * 2.5);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const w of this.walkers) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, strength * 1.1);
      ctx.translate(w.x, this.strip - w.height * 0.07);
      ctx.fillStyle = 'rgb(0 0 0 / .28)';
      ctx.beginPath();
      ctx.ellipse(0, w.height * 0.04, w.height * (w.kind === 'dog' ? 0.5 : 0.24), w.height * 0.035, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.scale(w.dir * w.height, w.height);
      DRAW[w.kind](ctx, w, this.time);
      ctx.restore();
      const since = this.time - (w.hearts ?? -9);
      if (since < 2.4) {
        ctx.globalAlpha *= Math.sin((since / 2.4) * Math.PI);
        ctx.translate(w.dir * this.person * 0.5, -this.person * (1.12 + since * 0.1));
        ctx.scale(this.person * 0.1, this.person * 0.1);
        DECOR.heart(ctx, '#ff7f95');
      }
      ctx.restore();
    }
  }
}
