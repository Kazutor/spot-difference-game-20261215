// Three hand-drawn procedural scenes. Each is drawn twice per frame:
// variant=false is the original, variant=true applies exactly 7 changes.
// DIFFERENCES holds the click targets, in panel coordinates (596 x 492).
import { seededRandom } from './config.js';

export const DIFFERENCES = [
  [ // Lantern Market
    { x: 492, y: 66, r: 44, label: 'the moon turns crescent' },
    { x: 212, y: 52, r: 40, label: 'a shooting star appears' },
    { x: 338, y: 198, r: 32, label: 'one window goes dark' },
    { x: 86, y: 104, r: 38, label: 'the rooftop flag changes colour' },
    { x: 150, y: 176, r: 40, label: 'one lantern turns teal' },
    { x: 196, y: 436, r: 44, label: 'melons become pumpkins' },
    { x: 498, y: 424, r: 42, label: 'the market cat vanishes' },
  ],
  [ // Harbour at Dawn
    { x: 492, y: 196, r: 48, label: 'the lighthouse stripes change colour' },
    { x: 250, y: 392, r: 50, label: 'the boat hull changes colour' },
    { x: 272, y: 272, r: 42, label: 'a patch appears on the sail' },
    { x: 362, y: 92, r: 38, label: 'a fourth gull joins' },
    { x: 432, y: 432, r: 38, label: 'the buoy changes colour' },
    { x: 84, y: 326, r: 38, label: 'the pier lantern goes out' },
    { x: 250, y: 192, r: 36, label: 'the mast flag changes colour' },
  ],
  [ // Dusk Station
    { x: 298, y: 98, r: 46, label: 'the station clock jumps' },
    { x: 92, y: 152, r: 40, label: 'the platform number changes' },
    { x: 520, y: 212, r: 38, label: 'the signal turns red' },
    { x: 204, y: 362, r: 42, label: 'a passenger loses her hat' },
    { x: 452, y: 434, r: 42, label: 'the top suitcase changes colour' },
    { x: 122, y: 302, r: 42, label: 'the poster star becomes a moon' },
    { x: 402, y: 148, r: 38, label: 'one hanging lamp goes dark' },
  ],
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function skyGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, 492);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 596, 492);
}
function stars(ctx, seed, count, maxY) {
  const rand = seededRandom(seed);
  for (let i = 0; i < count; i++) {
    const x = rand() * 596, y = rand() * maxY, r = 0.8 + rand() * 1.8;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    circle(ctx, x, y, r, '#fff8dc');
  }
  ctx.globalAlpha = 1;
}
function lantern(ctx, x, y, r, color, lit = true) {
  if (lit) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.6);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,40,0.35)'; ctx.lineWidth = 1.4;
  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(r * 0.82 * k) + 2, r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#3a2b18';
  ctx.fillRect(x - r * 0.34, y - r - 4, r * 0.68, 5);
  ctx.fillRect(x - r * 0.34, y + r - 1, r * 0.68, 5);
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y + r + 4); ctx.lineTo(x, y + r + 14); ctx.stroke();
}
function person(ctx, x, y, h, color, hatColor) {
  ctx.fillStyle = color;
  circle(ctx, x, y - h + 9, 9, color);
  rr(ctx, x - 10, y - h + 17, 20, h - 17, 8); ctx.fill();
  if (hatColor) {
    ctx.fillStyle = hatColor;
    ctx.beginPath(); ctx.ellipse(x, y - h + 3, 15, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    rr(ctx, x - 8, y - h - 8, 16, 11, 4); ctx.fill();
  }
}
function cat(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, x + 24, y - 12, 13, color);
  for (const dx of [15, 30]) {
    ctx.beginPath();
    ctx.moveTo(x + dx - 6, y - 20); ctx.lineTo(x + dx, y - 34); ctx.lineTo(x + dx + 7, y - 19);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 24, y - 2);
  ctx.quadraticCurveTo(x - 44, y - 22, x - 34, y - 38); ctx.stroke();
  circle(ctx, x + 28, y - 14, 2.4, '#ffe9a3');
}
function flag(ctx, x, y, color, wave) {
  ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y + 44); ctx.lineTo(x, y - 26); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 26);
  ctx.quadraticCurveTo(x + 22, y - 26 + wave, x + 44, y - 18);
  ctx.quadraticCurveTo(x + 22, y - 10 + wave, x, y - 4);
  ctx.closePath(); ctx.fill();
  circle(ctx, x + 15, y - 16 + wave * 0.4, 5, '#fff6e3');
}
function crate(ctx, x, y, w, h, tone) {
  ctx.fillStyle = tone; rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,10,0.55)'; ctx.lineWidth = 2.4;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h);
  ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke();
}
function fruitPile(ctx, x, y, color, rows) {
  for (let row = 0; row < rows; row++) {
    const n = rows - row;
    for (let i = 0; i < n; i++) {
      circle(ctx, x + (i - (n - 1) / 2) * 22, y - row * 17, 11, color);
      circle(ctx, x + (i - (n - 1) / 2) * 22 - 3, y - row * 17 - 4, 3.4, 'rgba(255,255,255,0.5)');
    }
  }
}
function awning(ctx, x, y, w, colorA, colorB) {
  const stripes = 7, sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? colorA : colorB;
    ctx.beginPath();
    ctx.moveTo(x + i * sw, y + 26); ctx.lineTo(x + i * sw + 10, y);
    ctx.lineTo(x + (i + 1) * sw + 10, y); ctx.lineTo(x + (i + 1) * sw, y + 26);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x + i * sw + sw / 2, y + 26, sw / 2, 0, Math.PI); ctx.fill();
  }
}
function stall(ctx, x, y, w, colorA, colorB, goods) {
  ctx.fillStyle = '#241b3a';
  ctx.fillRect(x + 6, y + 20, 8, 118); ctx.fillRect(x + w - 14, y + 20, 8, 118);
  ctx.fillStyle = '#3d2c50'; ctx.fillRect(x - 4, y + 96, w + 8, 46);
  ctx.fillStyle = '#5a4030'; ctx.fillRect(x - 8, y + 88, w + 16, 12);
  awning(ctx, x - 6, y, w + 12, colorA, colorB);
  goods(ctx, x, y);
}
function stringLights(ctx, x0, y0, x1, y1, sag, seed, colors) {
  const rand = seededRandom(seed);
  ctx.strokeStyle = 'rgba(16,12,34,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); ctx.stroke();
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
    lantern(ctx, x, y + 13, 8 + rand() * 3, colors[i % colors.length]);
  }
}

function drawMarket(ctx, changed, seed) {
  skyGradient(ctx, [[0, '#171a45'], [0.55, '#3b2a6b'], [1, '#6b3a6e']]);
  stars(ctx, seed + 11, 90, 230);
  // Moon: full on the left, crescent on the right.
  const moonGlow = ctx.createRadialGradient(492, 66, 8, 492, 66, 84);
  moonGlow.addColorStop(0, 'rgba(255,240,190,0.6)'); moonGlow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = moonGlow; ctx.beginPath(); ctx.arc(492, 66, 84, 0, Math.PI * 2); ctx.fill();
  circle(ctx, 492, 66, 31, '#ffedb8');
  circle(ctx, 482, 56, 6, '#e8d29a'); circle(ctx, 503, 78, 4.5, '#e8d29a');
  if (changed) circle(ctx, 510, 54, 28, '#232058');
  // Shooting star only in the changed picture.
  if (changed) {
    const trail = ctx.createLinearGradient(178, 68, 248, 34);
    trail.addColorStop(0, 'rgba(255,255,255,0)'); trail.addColorStop(1, '#ffffff');
    ctx.strokeStyle = trail; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(178, 68); ctx.lineTo(246, 35); ctx.stroke();
    circle(ctx, 248, 34, 4, '#ffffff');
  }
  // Rooftops and windows.
  const rand = seededRandom(seed + 23);
  const roofs = [[-10, 150, 150], [128, 118, 170], [286, 142, 150], [424, 108, 182]];
  for (const [x, y, w] of roofs) {
    ctx.fillStyle = '#211a42'; ctx.fillRect(x, y, w, 240);
    ctx.fillStyle = '#171233';
    ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + w / 2, y - 30); ctx.lineTo(x + w + 6, y); ctx.closePath(); ctx.fill();
    for (let wy = y + 22; wy < y + 150; wy += 34) {
      for (let wx = x + 16; wx < x + w - 18; wx += 36) {
        const lit = rand() > 0.42;
        ctx.fillStyle = lit ? '#ffd97a' : '#2c2652';
        rr(ctx, wx, wy, 18, 24, 3); ctx.fill();
      }
    }
  }
  // The one window that goes dark.
  ctx.fillStyle = changed ? '#2c2652' : '#ffe08a';
  rr(ctx, 329, 186, 18, 24, 3); ctx.fill();
  ctx.strokeStyle = '#171233'; ctx.lineWidth = 2; ctx.strokeRect(329, 186, 18, 24);
  flag(ctx, 64, 104, changed ? '#2ec4b6' : '#ff6b5e', 3);
  // Cobblestone ground.
  ctx.fillStyle = '#2a2148'; ctx.fillRect(0, 392, 596, 100);
  const cobble = seededRandom(seed + 37);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = cobble() > 0.5 ? '#352a5c' : '#241c40';
    ctx.beginPath();
    ctx.ellipse(cobble() * 596, 400 + cobble() * 86, 16 + cobble() * 20, 6 + cobble() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  stringLights(ctx, -6, 128, 300, 104, 54, seed + 41, ['#ff6b5e', '#ffc94d', '#ff9f68', '#e86aa8']);
  stringLights(ctx, 296, 104, 602, 132, 54, seed + 43, ['#ffc94d', '#e86aa8', '#ff6b5e', '#ff9f68']);
  // The hero lantern that changes colour, hung lower than the strings.
  ctx.strokeStyle = '#14102e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(150, 118); ctx.lineTo(150, 152); ctx.stroke();
  lantern(ctx, 150, 176, 23, changed ? '#2ec4b6' : '#ff4757');
  lantern(ctx, 438, 168, 19, '#ffc94d');
  ctx.beginPath(); ctx.moveTo(438, 112); ctx.lineTo(438, 146); ctx.stroke();
  // Market sign.
  ctx.fillStyle = '#4a2f1d'; rr(ctx, 246, 196, 108, 34, 6); ctx.fill();
  ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 2.4; rr(ctx, 246, 196, 108, 34, 6); ctx.stroke();
  ctx.fillStyle = '#ffe9a3'; ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center'; ctx.fillText('PASAR', 300, 220);
  // Three stalls with goods.
  stall(ctx, 18, 262, 168, '#ff6b5e', '#fff1d6', (c, x, y) => {
    fruitPile(c, x + 44, y + 82, '#ff9f43', 3);
    fruitPile(c, x + 112, y + 82, '#e84393', 3);
    crate(c, x + 18, y + 108, 52, 34, '#8a5a33');
  });
  stall(ctx, 214, 252, 176, '#2ec4b6', '#fff1d6', (c, x, y) => {
    for (let i = 0; i < 5; i++) lantern(c, x + 26 + i * 32, y + 66, 12, ['#ffc94d', '#ff6b5e', '#e86aa8', '#2ec4b6', '#ff9f68'][i]);
    fruitPile(c, x + 88, y + 86, '#a3e635', 2);
  });
  stall(ctx, 418, 262, 162, '#7b61c9', '#ffe9a3', (c, x, y) => {
    fruitPile(c, x + 42, y + 82, '#facc15', 3);
    fruitPile(c, x + 116, y + 82, '#fb7185', 3);
    crate(c, x + 96, y + 108, 52, 34, '#7c4f2c');
  });
  // Melons become pumpkins.
  crate(ctx, 150, 442, 92, 40, '#8a5a33');
  fruitPile(ctx, 196, 440, changed ? '#f97316' : '#22c55e', 3);
  // Shoppers and the cat on its crate.
  person(ctx, 112, 470, 74, '#4a3670', '#ffc94d');
  person(ctx, 330, 478, 80, '#5b4382', '#2ec4b6');
  person(ctx, 392, 468, 70, '#4a3670', '#ff6b5e');
  crate(ctx, 462, 436, 76, 46, '#7c4f2c');
  if (!changed) cat(ctx, 498, 424, '#120e2c');
  else { circle(ctx, 492, 430, 7, '#ffd97a'); circle(ctx, 508, 430, 7, '#ff9f68'); }
}

function gull(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 16 * s, y); ctx.quadraticCurveTo(x - 6 * s, y - 9 * s, x, y);
  ctx.quadraticCurveTo(x + 6 * s, y - 9 * s, x + 16 * s, y);
  ctx.stroke();
}
function drawHarbour(ctx, changed, seed) {
  skyGradient(ctx, [[0, '#7fb2e5'], [0.45, '#f7c98b'], [0.72, '#ffd9a0'], [1, '#2e7ea6']]);
  const sunGlow = ctx.createRadialGradient(110, 88, 8, 110, 88, 110);
  sunGlow.addColorStop(0, 'rgba(255,224,150,0.85)'); sunGlow.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = sunGlow; ctx.beginPath(); ctx.arc(110, 88, 110, 0, Math.PI * 2); ctx.fill();
  circle(ctx, 110, 88, 34, '#fff3c4');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y, s] of [[210, 64, 1], [420, 48, 0.8], [70, 150, 0.7]]) {
    for (const [dx, dy, r] of [[0, 0, 24], [26, 4, 18], [-26, 5, 17], [4, -10, 18]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.55 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  gull(ctx, 286, 74, 1, '#33415e'); gull(ctx, 330, 108, 0.8, '#33415e'); gull(ctx, 196, 118, 0.7, '#46587a');
  if (changed) gull(ctx, 362, 92, 1.05, '#26324e');
  // Distant headland and sea.
  ctx.fillStyle = '#5b7fa6';
  ctx.beginPath(); ctx.moveTo(0, 252); ctx.quadraticCurveTo(140, 196, 300, 248);
  ctx.lineTo(596, 238); ctx.lineTo(596, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
  const sea = ctx.createLinearGradient(0, 286, 0, 492);
  sea.addColorStop(0, '#3d9db8'); sea.addColorStop(1, '#1d5f86');
  ctx.fillStyle = sea; ctx.fillRect(0, 286, 596, 206);
  const sparkle = seededRandom(seed + 53);
  ctx.strokeStyle = 'rgba(255,240,200,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = sparkle() * 596, y = 296 + sparkle() * 180, w = 8 + sparkle() * 22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  // Lighthouse on its rock.
  ctx.fillStyle = '#4c4a63';
  ctx.beginPath(); ctx.moveTo(438, 492); ctx.lineTo(462, 372); ctx.lineTo(540, 372); ctx.lineTo(572, 492); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e3' : (changed ? '#2ec4b6' : '#ff6b5e');
    const wTop = 34 - i * 2.4, wBot = 36.4 - i * 2.4, y = 372 - (i + 1) * 44;
    ctx.beginPath();
    ctx.moveTo(500 - wBot, y + 44); ctx.lineTo(500 - wTop, y);
    ctx.lineTo(500 + wTop, y); ctx.lineTo(500 + wBot, y + 44);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#26324e'; ctx.fillRect(472, 128, 56, 26);
  ctx.fillStyle = '#ffe08a'; ctx.fillRect(484, 133, 32, 16);
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath(); ctx.moveTo(464, 128); ctx.lineTo(500, 98); ctx.lineTo(536, 128); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26324e'; rr(ctx, 490, 330, 20, 42, 8); ctx.fill();
  // Fishing boat: hull, mast, sails, flag.
  ctx.strokeStyle = '#4a2f1d'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(250, 398); ctx.lineTo(250, 168); ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.moveTo(258, 182); ctx.lineTo(258, 360); ctx.lineTo(348, 360); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9c9';
  ctx.beginPath(); ctx.moveTo(242, 200); ctx.lineTo(242, 360); ctx.lineTo(168, 360); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(258, 182); ctx.lineTo(348, 360); ctx.stroke();
  if (changed) {
    ctx.fillStyle = '#ffc94d'; rr(ctx, 256, 254, 34, 34, 4); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.setLineDash([5, 4]); ctx.strokeRect(259, 257, 28, 28); ctx.setLineDash([]);
  }
  flag(ctx, 250, 192, changed ? '#7b61c9' : '#ff6b5e', -3);
  ctx.fillStyle = changed ? '#ff6b5e' : '#159a8c';
  ctx.beginPath();
  ctx.moveTo(142, 378); ctx.lineTo(366, 378); ctx.lineTo(330, 428); ctx.lineTo(182, 428);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e3'; ctx.fillRect(142, 378, 224, 10);
  ctx.fillStyle = '#26324e'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('S.S. LANTERN', 254, 412);
  person(ctx, 206, 380, 56, '#26324e', '#ffc94d');
  crate(ctx, 286, 348, 46, 30, '#8a5a33');
  fruitPile(ctx, 309, 348, '#c0d6e4', 2);
  // Small boat behind.
  ctx.fillStyle = '#7b61c9';
  ctx.beginPath(); ctx.moveTo(28, 330); ctx.lineTo(118, 330); ctx.lineTo(100, 354); ctx.lineTo(46, 354); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.moveTo(74, 330); ctx.lineTo(74, 268); ctx.lineTo(112, 330); ctx.closePath(); ctx.fill();
  // Pier, lantern post, buoy, barrels. The pier stops short of the boat
  // so the hull (a difference) and its name stay fully visible.
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(0, 428, 168, 16);
  for (let x = 8; x < 168; x += 34) ctx.fillRect(x, 444, 10, 48);
  ctx.strokeStyle = '#3a2b18'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(84, 430); ctx.lineTo(84, 330); ctx.stroke();
  lantern(ctx, 84, 314, 17, changed ? '#5b6478' : '#ffc94d', !changed);
  crate(ctx, 104, 392, 54, 38, '#8a5a33');
  ctx.fillStyle = '#7c4f2c';
  for (const x of [24, 50]) { rr(ctx, x, 388, 24, 42, 8); ctx.fill(); }
  ctx.strokeStyle = '#4a2f1d'; ctx.lineWidth = 3;
  for (const x of [24, 50]) { ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x + 24, 400); ctx.stroke(); }
  circle(ctx, 432, 432, 21, changed ? '#ffc94d' : '#ff4757');
  ctx.fillStyle = '#fff6e3'; ctx.fillRect(411, 426, 42, 11);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(432, 456, 34, 8, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(254, 440, 120, 10, 0, 0, Math.PI * 2); ctx.stroke();
}

function suitcase(ctx, x, y, w, h, color) {
  ctx.fillStyle = color; rr(ctx, x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,40,0.45)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(x + w * 0.3, y); ctx.lineTo(x + w * 0.3, y + h);
  ctx.moveTo(x + w * 0.7, y); ctx.lineTo(x + w * 0.7, y + h); ctx.stroke();
  ctx.strokeStyle = '#3a2b18'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 11, y); ctx.lineTo(x + w / 2 - 11, y - 8);
  ctx.lineTo(x + w / 2 + 11, y - 8); ctx.lineTo(x + w / 2 + 11, y); ctx.stroke();
}
function drawStation(ctx, changed, seed) {
  skyGradient(ctx, [[0, '#2b2a5e'], [0.5, '#8a4a72'], [0.78, '#e8845f'], [1, '#3a3358']]);
  stars(ctx, seed + 61, 46, 150);
  circle(ctx, 72, 58, 22, '#ffedb8');
  if (true) circle(ctx, 84, 50, 19, '#3d3168');
  // Station building and roof.
  ctx.fillStyle = '#4a3a63'; ctx.fillRect(36, 150, 524, 190);
  ctx.fillStyle = '#33284d';
  ctx.beginPath(); ctx.moveTo(16, 152); ctx.lineTo(298, 74); ctx.lineTo(580, 152); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241b3d'; ctx.fillRect(16, 146, 564, 14);
  const rand = seededRandom(seed + 67);
  for (let x = 58; x < 530; x += 62) {
    if (Math.abs(x + 18 - 298) < 52) continue;
    ctx.fillStyle = rand() > 0.3 ? '#ffd97a' : '#5b4a7a';
    rr(ctx, x, 196, 36, 54, 14); ctx.fill();
    ctx.strokeStyle = '#241b3d'; ctx.lineWidth = 3; rr(ctx, x, 196, 36, 54, 14); ctx.stroke();
  }
  // Clock: 6:00 becomes 7:25.
  circle(ctx, 298, 98, 40, '#fff6e3');
  ctx.strokeStyle = '#241b3d'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(298, 98, 40, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.fillStyle = '#241b3d';
    circle(ctx, 298 + Math.sin(a) * 31, 98 - Math.cos(a) * 31, i % 3 ? 2 : 3.6, '#241b3d');
  }
  const hourAngle = (changed ? 7.42 : 6) * Math.PI / 6;
  const minuteAngle = (changed ? 25 : 0) * Math.PI / 30;
  ctx.strokeStyle = '#241b3d'; ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(298, 98);
  ctx.lineTo(298 + Math.sin(hourAngle) * 19, 98 - Math.cos(hourAngle) * 19); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(298, 98);
  ctx.lineTo(298 + Math.sin(minuteAngle) * 29, 98 - Math.cos(minuteAngle) * 29); ctx.stroke();
  circle(ctx, 298, 98, 4.5, '#ff6b5e');
  // Platform number sign.
  ctx.fillStyle = '#173a5e'; rr(ctx, 58, 118, 68, 68, 10); ctx.fill();
  ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 3.4; rr(ctx, 58, 118, 68, 68, 10); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 46px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(changed ? '5' : '3', 92, 168);
  // Departure board.
  ctx.fillStyle = '#191238'; rr(ctx, 392, 182, 150, 74, 8); ctx.fill();
  ctx.fillStyle = '#ffc94d'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
  ctx.fillText('18:40  HARBOUR', 404, 206);
  ctx.fillStyle = '#9be7c4'; ctx.fillText('19:05  MARKET ', 404, 228);
  ctx.fillStyle = '#f9a8d4'; ctx.fillText('19:30  LANTERN', 404, 250);
  // Hanging lamps under the canopy; one goes dark.
  ctx.fillStyle = '#241b3d'; ctx.fillRect(24, 268, 548, 12);
  for (const x of [120, 212, 402, 492]) {
    ctx.strokeStyle = '#14102e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, 280); ctx.lineTo(x, 300); ctx.stroke();
  }
  lantern(ctx, 120, 318, 15, '#ffc94d');
  lantern(ctx, 212, 318, 15, '#ff9f68');
  lantern(ctx, 492, 318, 15, '#ffc94d');
  // The lamp that changes hangs by the departure board instead.
  ctx.strokeStyle = '#14102e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(402, 112); ctx.lineTo(402, 128); ctx.stroke();
  lantern(ctx, 402, 148, 17, changed ? '#5b6478' : '#ffd97a', !changed);
  // Signal gantry.
  ctx.strokeStyle = '#1d1838'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(520, 340); ctx.lineTo(520, 176); ctx.stroke();
  ctx.fillStyle = '#1d1838'; rr(ctx, 500, 178, 40, 72, 10); ctx.fill();
  circle(ctx, 520, 198, 12, changed ? '#ff4757' : '#3d2b3d');
  circle(ctx, 520, 228, 12, changed ? '#1f3d33' : '#2ee66b');
  if (!changed) circle(ctx, 520, 228, 20, 'rgba(46,230,107,0.25)');
  if (changed) circle(ctx, 520, 198, 20, 'rgba(255,71,87,0.25)');
  // Train.
  const trainY = 340;
  ctx.fillStyle = '#175e63'; rr(ctx, 24, trainY, 430, 96, 16); ctx.fill();
  ctx.fillStyle = '#ffc94d'; ctx.fillRect(24, trainY + 62, 430, 10);
  ctx.fillStyle = '#0f454a'; rr(ctx, 24, trainY, 430, 18, 9); ctx.fill();
  for (let i = 0; i < 6; i++) {
    const x = 44 + i * 68;
    ctx.fillStyle = '#ffe9b8'; rr(ctx, x, trainY + 26, 48, 34, 8); ctx.fill();
    if (i % 2 === 0) person(ctx, x + 24, trainY + 62, 40, '#5b3a63', i === 2 && !changed ? '#ff6b5e' : null);
  }
  // Passenger window target sits over the third window.
  ctx.fillStyle = 'rgba(255,233,184,0)';
  ctx.fillRect(188, trainY + 26, 48, 34);
  ctx.fillStyle = '#26324e';
  for (const x of [80, 170, 300, 400]) { circle(ctx, x, trainY + 104, 17, '#26324e'); circle(ctx, x, trainY + 104, 7, '#8a93a8'); }
  // Poster: star becomes moon.
  ctx.fillStyle = '#fff6e3'; rr(ctx, 88, 262, 68, 84, 6); ctx.fill();
  ctx.fillStyle = '#2b2a5e'; rr(ctx, 94, 268, 56, 52, 4); ctx.fill();
  if (!changed) {
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 21;
      const x = 122 + Math.cos(a) * r, y = 294 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  } else {
    circle(ctx, 122, 294, 19, '#ffedb8');
    circle(ctx, 132, 286, 16, '#2b2a5e');
  }
  ctx.fillStyle = '#2b2a5e'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('NIGHT LINE', 122, 338);
  // Platform, bench, travellers, suitcases, pigeons, tracks.
  ctx.fillStyle = '#57496e'; ctx.fillRect(0, 444, 596, 48);
  ctx.fillStyle = '#ffd97a'; ctx.fillRect(0, 444, 596, 6);
  ctx.strokeStyle = '#8a93a8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 482); ctx.lineTo(596, 482); ctx.stroke();
  person(ctx, 500, 448, 76, '#191238', '#2ec4b6');
  person(ctx, 548, 452, 68, '#2b1d4d', null);
  suitcase(ctx, 414, 430, 76, 42, '#7b61c9');
  suitcase(ctx, 424, 396, 58, 38, changed ? '#2ec4b6' : '#ff6b5e');
  ctx.fillStyle = '#8a93a8';
  for (const [x, y] of [[150, 462], [182, 470], [330, 466]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, x + 12, y - 6, 5.5, '#8a93a8');
  }
  cat(ctx, 262, 462, '#171233');
}

export function drawScene(ctx, sceneIndex, changed, seed) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 596, 492); ctx.clip();
  if (sceneIndex === 0) drawMarket(ctx, changed, seed);
  else if (sceneIndex === 1) drawHarbour(ctx, changed, seed);
  else drawStation(ctx, changed, seed);
  ctx.restore();
}
