// srcdoc inherits the parent's origin, while location.origin is "null" for
// about:srcdoc. window.origin preserves the actual same-origin message target.
const origin = window.origin;
let phase = 'loading';
let phasePayload = {};
const send = (type, payload = {}) => {
  phase = type;
  phasePayload = payload;
  parent.postMessage({ source: 'cv-igloo', type, ...payload }, origin);
};
let api;
let latest = { progress: 0, active: true, paused: false, reduced: false };
let staticFrame = '';

// Quality follows what this device can actually draw. Everyone starts in the
// middle; a level changes only after two poor or two excellent samples in a row,
// and a level that proved too heavy is not tried again.
const LEVELS = [
  { fps: 30, pixels: 900000, ratio: 1 },
  { fps: 75, pixels: 900000, ratio: 1 },
  { fps: 75, pixels: 1700000, ratio: 1.5 },
];
const SAMPLE_MS = 1200;
let level = 1;
let ceiling = 2;
let streak = 0;
let sample = null;

function setLevel(value) {
  level = value;
  streak = 0;
  api.setFrameRate(LEVELS[level].fps);
  api.setPixelBudget(LEVELS[level].pixels, LEVELS[level].ratio);
}

function measure() {
  const drawing = latest.active && !latest.paused && !latest.reduced && !document.hidden;
  const previous = sample;
  sample = drawing ? { time: performance.now(), frame: api.getState().frame } : null;
  if (!previous || !sample || level === 0) return;
  const fps = (sample.frame - previous.frame) * 1000 / (sample.time - previous.time);
  const poor = fps < (level === 2 ? 50 : 38);
  const excellent = fps > 56 && level < ceiling;
  streak = poor ? Math.min(streak, 0) - 1 : excellent ? Math.max(streak, 0) + 1 : 0;
  if (streak <= -2) {
    ceiling = level - 1;
    setLevel(level - 1);
    sample = null;
  } else if (streak >= 2) {
    setLevel(level + 1);
    sample = null;
  }
}

function update() {
  if (!api) return;
  const progress = latest.reduced ? 0 : latest.progress;
  api.setProgress(progress);
  if (!latest.active) {
    staticFrame = '';
    api.setActive(false);
  } else if (latest.paused || latest.reduced) {
    const key = `${progress}:${innerWidth}:${innerHeight}:${latest.reduced}`;
    if (key !== staticFrame) {
      api.renderOnce();
      staticFrame = key;
    }
  } else {
    staticFrame = '';
    api.setActive(true);
  }
}

window.addEventListener('message', event => {
  if (event.origin !== origin || event.source !== parent || event.data?.source !== 'cv-portfolio') return;
  const message = event.data;
  if (message.type === 'hello') {
    if (phase !== 'loading') send(phase, phasePayload);
  } else if (message.type === 'pointer' && api && !latest.paused && !latest.reduced && latest.active) {
    api.setPointer(Math.max(0, Math.min(1, Number(message.x) || 0)), Math.max(0, Math.min(1, Number(message.y) || 0)));
  } else if (message.type === 'state') {
    latest = { progress: Math.max(0, Math.min(1, Number(message.progress) || 0)), active: !!message.active, paused: !!message.paused, reduced: !!message.reduced };
    update();
  }
});
window.addEventListener('resize', () => { staticFrame = ''; update(); });
window.addEventListener('pagehide', () => api?.setActive(false));

function supportsWebGL2() {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

if (supportsWebGL2()) {
  import('./assets/igloo-runtime.js').then(({ createPortfolioExperience }) =>
    createPortfolioExperience(document.querySelector('#scene'))
  ).then(result => {
    api = result;
    setLevel(level);
    update();
    setInterval(measure, SAMPLE_MS);
    requestAnimationFrame(() => requestAnimationFrame(() => send('ready')));
  }).catch(error => {
    console.error('Portfolio scene failed', error);
    send('error', { message: 'The 3D scene could not be loaded.' });
  });
} else send('error', { message: 'WebGL2 unavailable.' });

// Read-only diagnostics for integration verification; no engine internals exposed.
export function getSceneState() { return { ...latest, level, renderer: api?.getState() }; }
