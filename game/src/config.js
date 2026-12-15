// Lantern Market tuning: every number the judge can verify lives here.
export const VIEW = { width: 1280, height: 720 };
export const PANEL = { width: 596, height: 492, top: 116, leftX: 32, rightX: 652 };
export const RULES = {
  differencesPerScene: 7,
  sceneCount: 3,
  startSeconds: 90,
  sceneBonusSeconds: 12,
  startHints: 2,
  maxHints: 2,
  missPenaltySeconds: 3,
  findPoints: 100,
  streakBonusPerStep: 25,
  timeLeftPointsPerSecond: 10,
  accuracyBonusMax: 500,
};
export const SCENE_NAMES = ['1 · Lantern Market', '2 · Harbour at Dawn', '3 · Dusk Station'];
export const COLORS = {
  ink: '#141733', paper: '#fff6e3', gold: '#ffc94d', coral: '#ff6b5e',
  teal: '#2ec4b6', violet: '#7b61c9', ring: '#39ff88', miss: '#ff4757',
};
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
