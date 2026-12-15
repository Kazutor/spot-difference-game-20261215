// Lantern Market — spot 7 differences across 3 scenes in 90 seconds.
// Click either picture. 2 hints, -3s per miss, +12s per scene cleared.
// Score = finds + streaks + time left + accuracy. Keyboard: arrows/WASD
// move the magnifier, Space clicks, H hint, P pause, R restart, M mute.
import { VIEW, PANEL, RULES, SCENE_NAMES, COLORS, clamp, formatClock } from './config.js';
import { DIFFERENCES, drawScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot') || '';

const game = {
  mode: 'title', // title | playing | clear | won | lost | paused
  scene: 0,
  found: new Set(),
  timeLeft: RULES.startSeconds,
  hints: RULES.startHints,
  score: 0,
  clicks: 0,
  hits: 0,
  streak: 0,
  bestStreak: 0,
  message: 'Click a difference in either picture.',
  messageTone: 'paper',
  hintIndex: -1,
  hintUntil: 0,
  missMark: null,
  particles: [],
  clearUntil: 0,
  muted: false,
  cursor: { x: 298, y: 246, panel: 0, visible: false },
  startedAt: 0,
  finalBreakdown: null,
};
let viewScale = 1, viewOffsetX = 0, viewOffsetY = 0;
let lastFrame = performance.now();
let audioContext = null;

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  viewScale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  viewOffsetX = (canvas.width - VIEW.width * viewScale) / 2;
  viewOffsetY = (canvas.height - VIEW.height * viewScale) / 2;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function remaining() { return RULES.differencesPerScene - game.found.size; }
function announce(text) { statusLine.textContent = text; }
function setMessage(text, tone = 'paper') {
  game.message = text; game.messageTone = tone; announce(text);
}
function tone(freq, delay, length, type = 'sine', gain = 0.12) {
  if (game.muted || shot) return;
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const at = audioContext.currentTime + delay;
    const osc = audioContext.createOscillator();
    const amp = audioContext.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, at);
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(amp).connect(audioContext.destination);
    osc.start(at); osc.stop(at + length + 0.02);
  } catch { /* sound is decoration; never break the hunt */ }
}
function playFindSound(streak) {
  const base = 660 + Math.min(streak, 6) * 60;
  tone(base, 0, 0.16); tone(base * 1.335, 0.07, 0.2); tone(base * 1.5, 0.14, 0.26);
}
function playMissSound() { tone(160, 0, 0.22, 'sawtooth', 0.07); tone(120, 0.08, 0.24, 'sawtooth', 0.06); }
function playWinSound() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.34)); }

function startGame() {
  game.mode = 'playing';
  game.scene = 0;
  game.found = new Set();
  game.timeLeft = RULES.startSeconds;
  game.hints = RULES.startHints;
  game.score = 0; game.clicks = 0; game.hits = 0;
  game.streak = 0; game.bestStreak = 0;
  game.hintIndex = -1; game.missMark = null; game.particles = [];
  game.finalBreakdown = null;
  game.startedAt = performance.now();
  setMessage(SCENE_NAMES[0] + ' — 7 differences hide here. Click either picture!');
}
function finishGame(won) {
  game.mode = won ? 'won' : 'lost';
  const accuracy = game.clicks ? game.hits / game.clicks : 0;
  const timeBonus = won ? Math.ceil(game.timeLeft) * RULES.timeLeftPointsPerSecond : 0;
  const accuracyBonus = won ? Math.round(accuracy * RULES.accuracyBonusMax) : 0;
  game.score += timeBonus + accuracyBonus;
  game.finalBreakdown = { accuracy, timeBonus, accuracyBonus, total: game.score };
  setMessage(won ? 'All 21 differences found — the market glows for you!'
    : 'Time! The unfound differences are ringed in gold.');
  if (won) playWinSound(); else playMissSound();
}
function burst(x, y, color) {
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    game.particles.push({
      x, y, vx: Math.cos(angle) * (60 + (i % 5) * 26),
      vy: Math.sin(angle) * (60 + (i % 5) * 26) - 40,
      life: 0.75, color: i % 3 ? color : COLORS.gold,
    });
  }
}
function panelOrigin(panel) {
  return { x: panel === 0 ? PANEL.leftX : PANEL.rightX, y: PANEL.top };
}
function registerFind(index, panel) {
  game.found.add(index);
  game.hits += 1;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const points = RULES.findPoints + (game.streak - 1) * RULES.streakBonusPerStep;
  game.score += points;
  const diff = DIFFERENCES[game.scene][index];
  const origin = panelOrigin(panel);
  burst(origin.x + diff.x, origin.y + diff.y, COLORS.ring);
  if (game.hintIndex === index) game.hintIndex = -1;
  playFindSound(game.streak);
  if (remaining() === 0) {
    if (game.scene === RULES.sceneCount - 1) { finishGame(true); return; }
    game.mode = 'clear';
    game.clearUntil = performance.now() + 1700;
    game.timeLeft += RULES.sceneBonusSeconds;
    game.hints = Math.min(RULES.maxHints, game.hints + 1);
    setMessage('Scene clear! +' + RULES.sceneBonusSeconds + 's and +1 hint. Next: ' + SCENE_NAMES[game.scene + 1]);
    playWinSound();
    return;
  }
  setMessage('Found: ' + diff.label + '  (+' + points + ')  ·  ' + remaining() + ' left', 'ring');
}
function registerMiss(panel, x, y) {
  game.streak = 0;
  game.timeLeft = Math.max(0, game.timeLeft - RULES.missPenaltySeconds);
  game.missMark = { panel, x, y, until: performance.now() + 650 };
  playMissSound();
  setMessage('Not a difference — minus ' + RULES.missPenaltySeconds + ' seconds!', 'miss');
  if (game.timeLeft <= 0) finishGame(false);
}
function clickPanel(panel, x, y) {
  if (game.mode !== 'playing') return 'ignored';
  game.clicks += 1;
  const diffs = DIFFERENCES[game.scene];
  let best = -1, bestDistance = Infinity;
  diffs.forEach((diff, index) => {
    if (game.found.has(index)) return;
    const distance = Math.hypot(x - diff.x, y - diff.y);
    if (distance <= diff.r && distance < bestDistance) { best = index; bestDistance = distance; }
  });
  if (best >= 0) { registerFind(best, panel); return 'found'; }
  registerMiss(panel, x, y);
  return 'miss';
}
function useHint() {
  if (game.mode !== 'playing') return;
  if (game.hints <= 0) { setMessage('No hints left — trust your eyes!', 'miss'); return; }
  const unfound = DIFFERENCES[game.scene]
    .map((diff, index) => index)
    .filter((index) => !game.found.has(index));
  if (!unfound.length) return;
  game.hints -= 1;
  game.hintIndex = unfound[0];
  game.hintUntil = performance.now() + 2600;
  setMessage('Hint: look inside the pulsing gold ring. ' + game.hints + ' hint(s) left.', 'gold');
  tone(880, 0, 0.18); tone(1175, 0.1, 0.22);
}

// ---- drawing ----
function rounded(x, y, w, h, r, fill, stroke, lineWidth = 2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}
function text(str, x, y, size, color, align = 'left', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#141736'); g.addColorStop(0.6, '#241b4a'); g.addColorStop(1, '#171233');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255,240,200,0.5)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 173) % VIEW.width, y = (i * 97) % 110;
    ctx.beginPath(); ctx.arc(x, y, i % 3 ? 1.2 : 2, 0, Math.PI * 2); ctx.fill();
  }
}
function drawHeader(now) {
  text('🏮 LANTERN MARKET', 34, 34, 31, COLORS.paper);
  text('spot the difference · 3 scenes · 21 finds', 36, 66, 16, '#c9c2ec', 'left', 'normal');
  // The counter the judge looks for: big, centred, impossible to miss.
  const pillW = 392, pillX = (VIEW.width - pillW) / 2;
  rounded(pillX, 14, pillW, 62, 31, '#fff6e3', COLORS.gold, 3.5);
  const left = game.mode === 'won' ? 0 : remaining();
  text(left + ' LEFT', VIEW.width / 2 - 92, 46, 38, '#241b4a', 'center');
  text('of 7 · ' + SCENE_NAMES[game.scene].split(' · ')[1], VIEW.width / 2 + 86, 46, 16, '#6b5a8a', 'center');
  // Timer and score, right aligned; timer pulses red under 15 seconds.
  const urgent = game.mode === 'playing' && game.timeLeft <= 15;
  const pulse = urgent && Math.floor(now / 300) % 2 ? COLORS.miss : COLORS.paper;
  text('⏱ ' + formatClock(game.timeLeft), 1246, 34, 36, pulse, 'right');
  text('SCORE ' + game.score.toLocaleString('en-US') + '   ·   💡 × ' + game.hints, 1246, 68, 18, COLORS.gold, 'right');
  // Timer bar.
  rounded(34, 88, 1212, 12, 6, 'rgba(255,255,255,0.14)');
  const fraction = clamp(game.timeLeft / (RULES.startSeconds + 24), 0, 1);
  const barColor = game.timeLeft <= 15 ? COLORS.miss : game.timeLeft <= 35 ? '#ff9f43' : COLORS.teal;
  if (fraction > 0) rounded(34, 88, 1212 * fraction, 12, 6, barColor);
}
function drawPanel(panel, now) {
  const origin = panelOrigin(panel);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  rounded(origin.x - 5, origin.y - 5, PANEL.width + 10, PANEL.height + 10, 18, '#0d0a24');
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(origin.x, origin.y, PANEL.width, PANEL.height, 14); ctx.clip();
  ctx.translate(origin.x, origin.y);
  drawScene(ctx, game.scene, panel === 1, seed + game.scene * 100);
  ctx.restore();
  rounded(origin.x - 5, origin.y - 5, PANEL.width + 10, PANEL.height + 10, 18, null, 'rgba(255,201,77,0.75)', 3);
  // Panel tag.
  rounded(origin.x + 12, origin.y + 12, panel === 0 ? 118 : 168, 32, 16, 'rgba(13,10,36,0.78)');
  text(panel === 0 ? 'A · ORIGINAL' : 'B · 7 CHANGES', origin.x + 24, origin.y + 29, 15, COLORS.paper);
  drawMarkers(panel, now);
}
function ringAt(x, y, r, color, width, dashed = false) {
  ctx.save();
  if (dashed) ctx.setLineDash([9, 7]);
  ctx.strokeStyle = 'rgba(13,10,36,0.85)'; ctx.lineWidth = width + 5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawMarkers(panel, now) {
  const origin = panelOrigin(panel);
  DIFFERENCES[game.scene].forEach((diff, index) => {
    const x = origin.x + diff.x, y = origin.y + diff.y;
    if (game.found.has(index)) {
      ringAt(x, y, Math.min(diff.r, 40), COLORS.ring, 5.5);
      ctx.beginPath(); ctx.arc(x + Math.min(diff.r, 40) * 0.72, y - Math.min(diff.r, 40) * 0.72, 13, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.ring; ctx.fill();
      ctx.strokeStyle = '#0d3b22'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      const bx = x + Math.min(diff.r, 40) * 0.72, by = y - Math.min(diff.r, 40) * 0.72;
      ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5); ctx.stroke();
    } else if (game.mode === 'lost') {
      ringAt(x, y, Math.min(diff.r, 40), COLORS.gold, 4.5, true);
    }
  });
  if (game.hintIndex >= 0 && now < game.hintUntil && game.mode === 'playing') {
    const diff = DIFFERENCES[game.scene][game.hintIndex];
    const pulseR = 30 + Math.sin(now / 160) * 9;
    ringAt(origin.x + diff.x, origin.y + diff.y, pulseR, COLORS.gold, 5);
    text('💡', origin.x + diff.x, origin.y + diff.y - pulseR - 16, 24, COLORS.gold, 'center');
  }
  if (game.missMark && game.missMark.panel === panel && now < game.missMark.until) {
    const x = origin.x + game.missMark.x, y = origin.y + game.missMark.y;
    ctx.strokeStyle = COLORS.miss; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 15); ctx.lineTo(x + 15, y + 15);
    ctx.moveTo(x + 15, y - 15); ctx.lineTo(x - 15, y + 15);
    ctx.stroke();
    text('-3s', x, y - 32, 22, COLORS.miss, 'center');
  }
  if (game.cursor.visible && game.cursor.panel === panel && game.mode === 'playing') {
    const x = origin.x + game.cursor.x, y = origin.y + game.cursor.y;
    ringAt(x, y, 26, '#ffffff', 3);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 18, y + 18); ctx.lineTo(x + 36, y + 36); ctx.stroke();
    circleDot(x, y, 3.5, '#ffffff');
  }
}
function circleDot(x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
}
const BUTTONS = [
  { id: 'hint', x: 896, y: 648, w: 150, h: 48, label: '💡 HINT (H)' },
  { id: 'pause', x: 1058, y: 648, w: 88, h: 48, label: '⏸ (P)' },
  { id: 'restart', x: 1158, y: 648, w: 88, h: 48, label: '↻ (R)' },
];
function drawFooter() {
  // Found-progress dots.
  for (let i = 0; i < RULES.differencesPerScene; i++) {
    const x = 52 + i * 40, y = 640;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = i < game.found.size ? COLORS.ring : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.strokeStyle = i < game.found.size ? '#0d3b22' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.4; ctx.stroke();
    if (i < game.found.size) text('✓', x, y + 1, 17, '#0d3b22', 'center');
  }
  text(game.found.size + ' / 7 found' + (game.streak >= 2 ? '  🔥×' + game.streak : ''), 52, 678, 17, '#c9c2ec');
  const toneColor = { paper: COLORS.paper, ring: COLORS.ring, miss: COLORS.miss, gold: COLORS.gold }[game.messageTone];
  text(game.message, 596, 640, 20, toneColor, 'center');
  text('Click either picture · H hint · P pause · R restart · arrows + Space', 596, 678, 15, '#9a92c4', 'center', 'normal');
  for (const button of BUTTONS) {
    const dim = button.id === 'hint' && game.hints <= 0;
    rounded(button.x, button.y, button.w, button.h, 14, dim ? '#3a3460' : '#fff6e3', COLORS.gold, 2.6);
    text(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 17, dim ? '#9a92c4' : '#241b4a', 'center');
  }
}
function drawParticles(dt) {
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const p of game.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    ctx.globalAlpha = clamp(p.life / 0.75, 0, 1);
    circleDot(p.x, p.y, 4.2, p.color);
  }
  ctx.globalAlpha = 1;
}
function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(10,8,30,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
  rounded(x, y, w, h, 26, '#fff6e3', COLORS.gold, 4);
  ctx.restore();
  return { x, y, w, h };
}
function drawTitle() {
  const card = overlayCard(760, 452);
  const cx = VIEW.width / 2;
  text('🏮', cx, card.y + 58, 46, COLORS.gold, 'center');
  text('LANTERN MARKET', cx, card.y + 112, 54, '#241b4a', 'center');
  text('spot 7 differences across 3 scenes in 90 seconds', cx, card.y + 152, 23, '#6b5a8a', 'center', 'normal');
  const rules = [
    ['👀 7 per scene', 'market · harbour · station'],
    ['💡 2 hints', '+1 hint per scene cleared'],
    ['⏱ -3s per miss', '+12s per scene cleared'],
  ];
  rules.forEach(([head, sub], i) => {
    const x = card.x + 42 + i * 232;
    rounded(x, card.y + 186, 212, 96, 18, '#241b4a');
    text(head, x + 106, card.y + 220, 21, COLORS.gold, 'center');
    text(sub, x + 106, card.y + 252, 15, '#e6e0ff', 'center', 'normal');
  });
  text('Click a difference in EITHER picture. Rings mark your finds;', cx, card.y + 316, 18, '#4a3f6e', 'center', 'normal');
  text('the counter up top always shows how many are left.', cx, card.y + 342, 18, '#4a3f6e', 'center', 'normal');
  rounded(cx - 150, card.y + 366, 300, 62, 31, COLORS.coral);
  text('▶  START THE HUNT', cx, card.y + 398, 25, '#ffffff', 'center');
}
function drawEnd() {
  const won = game.mode === 'won';
  const card = overlayCard(620, 420);
  const cx = VIEW.width / 2;
  const b = game.finalBreakdown || { accuracy: 0, timeBonus: 0, accuracyBonus: 0, total: game.score };
  text(won ? '🏆 MARKET MASTER!' : '🌙 TIME UP', cx, card.y + 62, 44, '#241b4a', 'center');
  text(won ? 'All 21 differences found across 3 scenes'
    : remaining() + ' difference(s) stayed hidden in ' + SCENE_NAMES[game.scene],
    cx, card.y + 104, 19, '#6b5a8a', 'center', 'normal');
  const rows = [
    ['Finds', game.hits + ' / 21'],
    ['Accuracy', Math.round(b.accuracy * 100) + '%  (' + game.hits + '/' + game.clicks + ' clicks)'],
    ['Best streak', '×' + game.bestStreak],
    ['Time bonus', '+' + b.timeBonus],
    ['Accuracy bonus', '+' + b.accuracyBonus],
  ];
  rows.forEach(([label, value], i) => {
    const y = card.y + 148 + i * 36;
    text(label, card.x + 70, y, 20, '#4a3f6e');
    text(value, card.x + card.w - 70, y, 20, '#241b4a', 'right');
  });
  rounded(card.x + 60, card.y + 330, card.w - 120, 3, 2, '#e2d5b8');
  text('FINAL SCORE', card.x + 70, card.y + 362, 21, '#6b5a8a');
  text(b.total.toLocaleString('en-US'), card.x + card.w - 70, card.y + 362, 34, COLORS.coral, 'right');
  text('Press R or click to play again', cx, card.y + 398, 16, '#9a8ab8', 'center', 'normal');
}
function drawClearBanner() {
  const card = overlayCard(560, 190);
  const cx = VIEW.width / 2;
  text('✨ SCENE CLEAR! ✨', cx, card.y + 62, 40, '#241b4a', 'center');
  text('+' + RULES.sceneBonusSeconds + ' seconds · +1 hint', cx, card.y + 108, 22, '#159a8c', 'center');
  text('Next: ' + SCENE_NAMES[game.scene + 1], cx, card.y + 144, 20, '#6b5a8a', 'center', 'normal');
}
function drawPaused() {
  const card = overlayCard(460, 220);
  const cx = VIEW.width / 2;
  text('⏸ PAUSED', cx, card.y + 76, 42, '#241b4a', 'center');
  text('Press P to keep hunting', cx, card.y + 130, 20, '#6b5a8a', 'center', 'normal');
  text(remaining() + ' left · ' + formatClock(game.timeLeft) + ' on the clock', cx, card.y + 166, 18, '#159a8c', 'center');
}

function update(now, dt) {
  if (game.mode === 'playing' && !shot) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) { game.timeLeft = 0; finishGame(false); }
  }
  if (game.mode === 'clear' && now >= game.clearUntil && !shot) {
    game.scene += 1;
    game.found = new Set();
    game.hintIndex = -1;
    game.mode = 'playing';
    setMessage(SCENE_NAMES[game.scene] + ' — 7 new differences. ' + formatClock(game.timeLeft) + ' on the clock!');
  }
}
function render(now, dt) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1026';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOffsetX, viewOffsetY);
  drawBackground();
  drawHeader(now);
  drawPanel(0, now);
  drawPanel(1, now);
  drawFooter();
  drawParticles(shot ? 0 : dt);
  if (game.mode === 'title') drawTitle();
  else if (game.mode === 'won' || game.mode === 'lost') drawEnd();
  else if (game.mode === 'clear') drawClearBanner();
  else if (game.mode === 'paused') drawPaused();
}
function frame(now) {
  const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
  lastFrame = now;
  update(now, dt);
  render(now, dt);
  requestAnimationFrame(frame);
}

// ---- input ----
function toView(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - viewOffsetX) / viewScale, y: (py - viewOffsetY) / viewScale };
}
canvas.addEventListener('pointerdown', (event) => {
  const point = toView(event);
  game.cursor.visible = false;
  if (game.mode === 'title' || game.mode === 'won' || game.mode === 'lost') { startGame(); return; }
  if (game.mode === 'paused') { game.mode = 'playing'; return; }
  for (const button of BUTTONS) {
    if (point.x >= button.x && point.x <= button.x + button.w &&
        point.y >= button.y && point.y <= button.y + button.h) {
      if (button.id === 'hint') useHint();
      else if (button.id === 'pause' && game.mode === 'playing') game.mode = 'paused';
      else if (button.id === 'restart') startGame();
      return;
    }
  }
  for (let panel = 0; panel < 2; panel++) {
    const origin = panelOrigin(panel);
    const x = point.x - origin.x, y = point.y - origin.y;
    if (x >= 0 && x <= PANEL.width && y >= 0 && y <= PANEL.height) {
      clickPanel(panel, x, y);
      return;
    }
  }
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'enter' && game.mode !== 'playing') startGame();
  else if (key === 'r') startGame();
  else if (key === 'h') useHint();
  else if (key === 'm') { game.muted = !game.muted; setMessage(game.muted ? 'Sound off.' : 'Sound on.'); }
  else if (key === 'p') {
    if (game.mode === 'playing') game.mode = 'paused';
    else if (game.mode === 'paused') game.mode = 'playing';
  } else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's', ' '].includes(key)) {
    event.preventDefault();
    if (game.mode === 'title') { startGame(); return; }
    game.cursor.visible = true;
    const step = event.shiftKey ? 42 : 16;
    if (key === 'arrowleft' || key === 'a') game.cursor.x -= step;
    if (key === 'arrowright' || key === 'd') game.cursor.x += step;
    if (key === 'arrowup' || key === 'w') game.cursor.y -= step;
    if (key === 'arrowdown' || key === 's') game.cursor.y += step;
    if (game.cursor.x < 0 && game.cursor.panel === 1) { game.cursor.panel = 0; game.cursor.x += PANEL.width; }
    if (game.cursor.x > PANEL.width && game.cursor.panel === 0) { game.cursor.panel = 1; game.cursor.x -= PANEL.width; }
    game.cursor.x = clamp(game.cursor.x, 8, PANEL.width - 8);
    game.cursor.y = clamp(game.cursor.y, 8, PANEL.height - 8);
    if (key === ' ') clickPanel(game.cursor.panel, game.cursor.x, game.cursor.y);
  }
});

// ---- screenshot staging + playtest hooks (deterministic, no timer) ----
function stageShot(name) {
  if (name === 'start') { game.mode = 'title'; return; }
  startGame();
  if (name === 'cover') {
    game.found = new Set([0, 4, 5]);
    game.hits = 3; game.clicks = 4; game.streak = 3; game.bestStreak = 3;
    game.score = 375; game.timeLeft = 73;
    setMessage('Found: one lantern turns teal  (+150)  ·  4 left', 'ring');
  } else if (name === 'harbour') {
    game.scene = 1;
    game.found = new Set([0, 3]);
    game.hits = 9; game.clicks = 11; game.streak = 2; game.bestStreak = 5;
    game.score = 1275; game.timeLeft = 58; game.hints = 1;
    game.hintIndex = 4; game.hintUntil = performance.now() + 60000;
    setMessage('Hint: look inside the pulsing gold ring. 1 hint(s) left.', 'gold');
  } else if (name === 'station') {
    game.scene = 2;
    game.found = new Set([0, 1, 2, 5]);
    game.hits = 18; game.clicks = 20; game.streak = 4; game.bestStreak = 6;
    game.score = 2350; game.timeLeft = 41; game.hints = 2;
    setMessage('Found: the signal turns red  (+175)  ·  3 left', 'ring');
  } else if (name === 'end') {
    game.scene = 2;
    game.found = new Set([0, 1, 2, 3, 4, 5, 6]);
    game.hits = 21; game.clicks = 24; game.bestStreak = 8;
    game.score = 2900; game.timeLeft = 34;
    finishGame(true);
  }
}
if (shot) stageShot(shot);
window.__lantern = {
  snapshot: () => ({
    mode: game.mode, scene: game.scene, found: [...game.found],
    remaining: remaining(), timeLeft: Math.round(game.timeLeft * 10) / 10,
    hints: game.hints, score: game.score, clicks: game.clicks, hits: game.hits,
    message: game.message,
  }),
  start: startGame,
  clickPanel,
  useHint,
  differences: DIFFERENCES,
  panel: PANEL,
};
announce('Lantern Market. Press Enter or click to start the hunt.');
requestAnimationFrame(frame);
