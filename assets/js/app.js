const CHECK_EVERY = 5 * 60000;
const AWAY_LONG = 30 * 60000;

const settings = new Settings();
const slideshow = new Slideshow({ stage: $('#stage'), settings });
const effects = new Effects({ sky: $('#sky'), ground: $('#ground'), settings });
const drawClock = startClock(settings);

const root = document.documentElement;
const { body } = document;
let items = readList();
let running = false;

// ---- notices ------------------------------------------------------------------------------------------------

function notify(text, { symbol = 'gallery', seconds = 7 } = {}) {
  const notice = h('div', { class: 'notice' }, icon(symbol), h('span', { text }));
  $('#notices').append(notice);
  while ($('#notices').children.length > 3) $('#notices').firstChild.remove();
  setTimeout(() => {
    notice.classList.add('leaving');
    setTimeout(() => notice.remove(), 600);
  }, seconds * 1000);
}

// ---- appearance ---------------------------------------------------------------------------------------------

function applyLook() {
  const s = settings;
  const set = (name, value) => root.style.setProperty(name, value);
  set('--back-blur', `${s.backBlur}px`);
  set('--back-darkness', s.backDarkness / 100);
  set('--back-saturation', s.backSaturation / 100);
  set('--radius', `${s.radius}px`);
  set('--vignette', s.vignette / 100);
  set('--clock-size', s.clockSize / 100);
  set('--clock-opacity', s.clockOpacity / 100);
  set('--picture', s.brightness === 100 ? 'none' : `brightness(${s.brightness / 100})`);
  body.classList.toggle('match', s.colorMatch);
  const clockLeft = s.clockPosition.endsWith('left');
  $('#info').dataset.at = clockLeft || s.clockPosition === 'bottom-center' ? 'right' : 'left';
  $('#notices').dataset.at = s.clockPosition === 'top-right' ? 'left' : 'right';
  drawClock();
}

function applySeason() {
  const theme = resolveTheme(settings);
  effects.setTheme(theme);
  root.style.setProperty('--accent', theme.accent);
  body.classList.toggle('walkers', Boolean(theme.outfit) && settings.characters > 0 && settings.effectsOpacity > 0);

  const hour = new Date().getHours();
  const { nightStart: from, nightEnd: to } = settings;
  const night = settings.idle === 'dim' && from !== to && (from < to ? hour >= from && hour < to : hour >= from || hour < to);
  root.style.setProperty('--night-dim', night ? 1 - settings.nightLevel / 100 : 0);
}

let wakeLock = null;
async function holdScreen() {
  const wanted = running && settings.idle !== 'sleep' && !document.hidden;
  if (!wanted) {
    await wakeLock?.release().catch(() => {});
    wakeLock = null;
  } else if (!wakeLock || wakeLock.released) {
    wakeLock = await navigator.wakeLock?.request('screen').catch(() => null);
  }
}

// ---- caption and "on this day" ------------------------------------------------------------------------------

function showCaption(item) {
  const info = $('#info');
  const date = longDate(item.takenOn);
  info.hidden = !settings.showInfo || !(item.caption || date);
  info.replaceChildren(h('b', { text: item.caption }), h('span', { text: date }));
}

const remembered = new Map();
function onThisDay(item) {
  if (!settings.onThisDay || item.kind === 'video' || !item.takenOn) return;
  const today = new Date();
  const [year, month, day] = item.takenOn.split('-').map(Number);
  const years = today.getFullYear() - year;
  if (years < 1 || month !== today.getMonth() + 1 || day !== today.getDate()) return;
  if (Date.now() - (remembered.get(item.id) ?? 0) < 3600e3) return; // at most once an hour each
  remembered.set(item.id, Date.now());
  setTimeout(() => {
    if (slideshow.current?.item.id === item.id) notify(`On this day, ${plural(years, 'year')} ago`, { symbol: 'restart' });
  }, 2200);
}

// ---- new photos ---------------------------------------------------------------------------------------------

const listKey = (list) => list.map((item) => item.url).join('|');

/** Picks up photos from a new push without reloading the page or disturbing what is on screen. */
async function checkForNew() {
  const latest = await reloadList();
  if (listKey(latest) === listKey(items)) return;
  const known = new Set(items.map((item) => item.id));
  const added = latest.filter((item) => !known.has(item.id)).length;
  const wasEmpty = !items.length;
  items = latest;
  slideshow.setItems(items);
  if (wasEmpty && items.length) slideshow.start(items[0].id);
  panels.itemsChanged();
  rememberSeen();
  if (added && settings.notifyUploads) notify(`${plural(added, 'new memory', 'new memories')} added`);
}

const rememberSeen = () => memoryStore.set('seen', items.map((item) => item.id));

function showEmpty() {
  const empty = $('#empty');
  empty.hidden = false;
  empty.replaceChildren(h('div', { class: 'empty-card' }, h('div', {},
    h('p', { class: 'wordmark', text: 'EVERFRAME' }),
    h('h1', { text: 'Your first memory goes here' }),
    h('p', { text: location.protocol === 'file:'
      ? 'Put photos and videos in the assets/photos folder, then double-click PREVIEW.bat.'
      : 'Put photos and videos in the assets/photos folder, then push to GitHub. They appear here a minute or two later.' }))));
}

// ---- welcome ------------------------------------------------------------------------------------------------

async function welcome(line) {
  const intro = $('#intro');
  if (!settings.welcome) return;
  $('.intro-line').textContent = line;
  intro.hidden = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = 'cubic-bezier(.2, .8, .2, 1)';
  const frame = $('.intro-frame');
  if (!calm) {
    frame.animate([{ clipPath: 'inset(-4px 100% -4px -4px)' }, { clipPath: 'inset(-4px)' }], { duration: 1300, easing: ease, fill: 'both' });
    $('.intro-name').animate([{ opacity: 0, letterSpacing: '.75em' }, { opacity: 1, letterSpacing: '.4em' }], { duration: 1700, delay: 250, easing: ease, fill: 'both' });
    $('.intro-line').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1200, fill: 'both' });
  }
  await new Promise((resolve) => setTimeout(resolve, 3000));
  return async () => {
    if (!calm) frame.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: 1200, easing: 'cubic-bezier(.6, 0, .3, 1)', fill: 'forwards' });
    await intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1200, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
    intro.hidden = true;
    for (const animation of intro.getAnimations({ subtree: true })) animation.cancel();
  };
}

const seenBefore = memoryStore.get('seen');
function welcomeLine() {
  if (!seenBefore) return 'Every picture holds a memory.';
  const known = new Set(seenBefore);
  const fresh = items.filter((item) => !known.has(item.id)).length;
  return fresh ? `Welcome back. ${plural(fresh, 'new memory', 'new memories')} since last time.` : 'Welcome back.';
}

// ---- controls -----------------------------------------------------------------------------------------------

const button = (name) => $(`#controls [data-do=${name}]`);
const setIcon = (name, symbol) => $('use', button(name)).setAttribute('href', `#${symbol}`);

function drawControls() {
  setIcon('toggle', slideshow.playing ? 'pause' : 'play');
  button('toggle').setAttribute('aria-label', slideshow.playing ? 'Pause' : 'Play');
  setIcon('mute', settings.muted || settings.volume === 0 ? 'muted' : 'sound');
  button('mute').setAttribute('aria-pressed', String(settings.muted));
  button('shuffle').setAttribute('aria-pressed', String(settings.shuffle));
  setIcon('fullscreen', document.fullscreenElement ? 'unfull' : 'full');
  $('#volume').value = settings.volume;
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    notify('This browser does not allow fullscreen here.', { symbol: 'full' });
  }
}

/** Browsers only allow fullscreen from a click or key press, so "on startup" means "at the first one". */
let fullscreenTried = false;
function startFullscreen() {
  if (fullscreenTried || !settings.fullscreenOnStart || document.fullscreenElement) return;
  fullscreenTried = true;
  root.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}

const actions = {
  toggle: () => slideshow.toggle(),
  next: slideshow.forward,
  back: slideshow.back,
  restart: () => slideshow.restart(),
  shuffle: () => settings.set('shuffle', !settings.shuffle),
  mute: () => settings.set('muted', !settings.muted),
  fullscreen: toggleFullscreen,
  queue: () => panels.open('queue'),
  settings: () => panels.open('settings'),
};

let idleTimer;
function wake() {
  body.classList.remove('idle');
  clearTimeout(idleTimer);
  if (!settings.autoHide) return;
  idleTimer = setTimeout(() => {
    if ($('#controls').matches(':hover')) return wake();
    if ($('#controls').contains(document.activeElement)) document.activeElement.blur();
    body.classList.add('idle');
  }, settings.hideAfter * 1000);
}

const KEYS = { ' ': 'toggle', k: 'toggle', MediaPlayPause: 'toggle', MediaTrackNext: 'next', MediaTrackPrevious: 'back', r: 'restart', x: 'shuffle', m: 'mute', f: 'fullscreen', q: 'queue', s: 'settings' };

/** Up and down move between controls, so a TV remote can use every panel. */
function moveFocus(container, step) {
  const stops = [...container.querySelectorAll('button:not(:disabled), input:not(:disabled), select')].filter((el) => el.offsetParent);
  const at = stops.indexOf(document.activeElement);
  const target = stops[Math.max(0, Math.min(stops.length - 1, at + step))];
  target?.focus();
  target?.scrollIntoView({ block: 'nearest' });
}

function onKey(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  startFullscreen();
  const { key, target } = event;
  const done = () => event.preventDefault();
  if (key === 'Escape') {
    if (panels.view) { panels.close(); done(); }
    return;
  }
  const typing = target.matches?.('input[type=text], input[type=password], select');
  if ($('#panel').contains(target)) {
    if (!typing && (key === 'ArrowDown' || key === 'ArrowUp')) { moveFocus($('#panel'), key === 'ArrowDown' ? 1 : -1); return done(); }
    if (typing || target.matches('input') || key === ' ' || key === 'Enter') return;
  }
  const inBar = $('#controls').contains(target);
  if (inBar) {
    wake();
    if (key === ' ' || key === 'Enter') return;
    if ((key === 'ArrowLeft' || key === 'ArrowRight') && target.id !== 'volume') { moveFocus($('#controls'), key === 'ArrowRight' ? 1 : -1); return done(); }
    if (target.id === 'volume' && key.startsWith('Arrow')) return;
  } else if (key === 'Enter') { // the OK button on a remote brings up the controls
    wake();
    button('toggle').focus();
    return done();
  }
  if (!settings.shortcuts) return;
  if (key === 'ArrowRight') slideshow.forward();
  else if (key === 'ArrowLeft') slideshow.back();
  else if (key === 'ArrowUp' || key === 'ArrowDown') {
    settings.set('volume', Math.max(0, Math.min(100, settings.volume + (key === 'ArrowUp' ? 5 : -5))));
    wake();
  } else {
    const name = KEYS[key] ?? KEYS[key.toLowerCase()];
    if (!name || event.repeat) return;
    actions[name]();
  }
  done();
}

const panels = new Panels({ slideshow, settings });

$('#controls').addEventListener('click', (event) => {
  const name = event.target.closest('[data-do]')?.dataset.do;
  if (name) actions[name]();
});
$('#volume').addEventListener('input', (event) => {
  settings.set('volume', Number(event.target.value));
  if (settings.muted) settings.set('muted', false);
});
document.addEventListener('keydown', onKey);
document.addEventListener('pointermove', wake, { passive: true });
document.addEventListener('pointerdown', () => { wake(); startFullscreen(); });
for (const type of ['pointerup', 'keyup']) {
  document.addEventListener(type, () => { if (soundBlocked) slideshow.applySound(); });
}
$('#stage').addEventListener('click', () => panels.close());
$('#stage').addEventListener('dblclick', toggleFullscreen);
document.addEventListener('fullscreenchange', drawControls);

// ---- wiring -------------------------------------------------------------------------------------------------

settings.addEventListener('change', ({ detail: { key } }) => {
  applyLook();
  applySeason();
  drawControls();
  slideshow.settingChanged(key);
  if (key === 'shuffle') slideshow.setShuffle(settings.shuffle, items);
  if (key === 'showInfo') {
    if (slideshow.current) showCaption(slideshow.current.item);
  }
  if (key === 'idle') holdScreen();
  if (key === 'autoHide' || key === 'hideAfter') wake();
});

let soundBlocked = false;
slideshow.addEventListener('sound', ({ detail }) => {
  if (detail.blocked && !soundBlocked) notify('Press any key or tap the screen to turn on sound', { symbol: 'muted' });
  soundBlocked = detail.blocked;
});
slideshow.addEventListener('state', drawControls);
slideshow.addEventListener('loading', ({ detail }) => { $('#loading').hidden = !detail.active; });
slideshow.addEventListener('trouble', () => notify('These memories cannot be shown right now. Trying again soon.', { symbol: 'restart' }));
slideshow.addEventListener('empty', () => {
  $('#info').hidden = true;
  showEmpty();
});
let shownId = null;
slideshow.addEventListener('change', ({ detail: { item } }) => {
  $('#empty').hidden = true;
  showCaption(item);
  memoryStore.set('last', item.id);
  if (item.id !== shownId) onThisDay(item);
  shownId = item.id;
});

// Coming back after the computer slept or the tab was away: greet, then carry on from the same memory.
let lastBeat = Date.now();
async function returned() {
  if (!running) return;
  holdScreen();
  checkForNew().catch(() => {});
  if (document.hidden) return;
  slideshow.suspend(true);
  const reveal = await welcome('Welcome back.');
  slideshow.suspend(false);
  await reveal?.();
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (Date.now() - hiddenAt > AWAY_LONG) returned();
  else holdScreen();
});
setInterval(() => {
  const now = Date.now();
  if (now - lastBeat > 10 * 60000 && !document.hidden) returned();
  lastBeat = now;
  applySeason();
  holdScreen();
}, 30000);

async function begin() {
  applyLook();
  applySeason();
  drawControls();
  body.classList.add('idle');
  const reveal = await welcome(welcomeLine());
  running = true;
  slideshow.setItems(items);
  slideshow.start(memoryStore.get('last'));
  rememberSeen();
  holdScreen();
  wake();
  setInterval(() => checkForNew().catch(() => {}), CHECK_EVERY);
  const skipped = window.EVERFRAME_SKIPPED ?? [];
  if (skipped.length) notify(`${plural(skipped.length, 'file')} cannot be shown in a browser. Save HEIC photos as JPG and other videos as MP4.`, { seconds: 15 });
  await reveal?.();
}

begin();
