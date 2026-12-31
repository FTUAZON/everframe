/**
 * Seasonal themes. To add one, add an entry here: the settings menu and effects engine pick it up.
 *
 * accent     colour used by the clock and controls
 * fall       snow | rain | petals | hearts | confetti | leaves | bubbles | null
 * glow       colour of the slow floating lights
 * decor      drifting shapes, drawn in effects.js
 * lights     bulb colours for the string across the top, or null
 * fireworks  burst colours, or null; `fireworksRate` multiplies the user's setting
 * outfit     what the tiny walkers wear
 */
const BULBS = ['#ff5b4d', '#ffc14d', '#4fd08a', '#58a8ff', '#ff8ad1'];

const THEMES = {
  christmas: {
    name: 'December: Christmas and New Year', accent: '#ffd38a', fall: 'snow', glow: '255 214 140',
    decor: ['ornament', 'star', 'gift'], lights: BULBS,
    fireworks: ['#ffd36b', '#ff6b5e', '#6fe3a1', '#7cc4ff', '#ffffff'], fireworksRate: 1, outfit: 'winter',
  },
  newyear: {
    name: 'New Year', accent: '#ffe08a', fall: 'confetti', glow: '255 224 138',
    decor: ['star', 'balloon'], lights: ['#ffe08a', '#fff4d0'],
    fireworks: ['#ffe08a', '#ff7ab8', '#7ce0ff', '#b79bff', '#ffffff'], fireworksRate: 2.5, outfit: 'party',
  },
  valentine: {
    name: 'Valentine’s Day', accent: '#ff9fb2', fall: 'hearts', glow: '255 160 180',
    decor: ['heart'], lights: ['#ff8fa8', '#ffd0da'], fireworks: null, outfit: 'love',
  },
  summer: {
    name: 'Summer', accent: '#ffd166', fall: 'bubbles', glow: '255 224 150',
    decor: ['sun', 'shell'], lights: null, fireworks: null, outfit: 'summer',
  },
  rainy: {
    name: 'Rainy Season', accent: '#9fd0ee', fall: 'rain', glow: '170 210 240',
    decor: ['leaf', 'cloud'], lights: null, fireworks: null, outfit: 'rain',
  },
  halloween: {
    name: 'Halloween', accent: '#ffa04d', fall: 'leaves', glow: '255 150 70',
    decor: ['pumpkin', 'bat'], lights: ['#ff8a2b', '#9b6bff'], fireworks: null, outfit: 'halloween',
  },
  birthday: {
    name: 'Birthday Celebration', accent: '#ffb3d1', fall: 'confetti', glow: '255 200 220',
    decor: ['balloon', 'gift'], lights: ['#ff7ab8', '#ffd166', '#6fd3ff', '#8be39a'],
    fireworks: ['#ff7ab8', '#ffd166', '#6fd3ff'], fireworksRate: 0.6, outfit: 'party',
  },
  anniversary: {
    name: 'Anniversary', accent: '#f1d9a7', fall: 'petals', glow: '246 222 176',
    decor: ['heart', 'star'], lights: ['#f6deb0', '#fff6e3'],
    fireworks: ['#f6deb0', '#ffffff', '#ffc9d3'], fireworksRate: 0.6, outfit: 'love',
  },
  custom: { name: 'Custom Family Theme' },
  quiet: {
    name: 'Quiet (no season)', accent: '#e9dcc4', fall: null, glow: '240 225 195',
    decor: [], lights: null, fireworks: null, outfit: null,
  },
};

/** The theme for a date. December keeps its own theme through New Year's Eve, then midnight brings the New Year. */
function themeForDate(date) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  if (day >= 1201) return 'christmas';
  if (day <= 107) return 'newyear';
  if (day >= 207 && day <= 215) return 'valentine';
  if (day >= 301 && day <= 531) return 'summer';
  if (day >= 601 && day <= 1023) return 'rainy';
  if (day >= 1024 && day <= 1102) return 'halloween';
  return 'quiet';
}

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(' ');

function resolveTheme(settings, now = new Date()) {
  const id = settings.theme === 'auto' ? themeForDate(now) : settings.theme;
  if (id !== 'custom') return { id, ...THEMES[id] };
  const { customColor: a, customColor2: b } = settings;
  return {
    id, name: settings.customName || THEMES.custom.name, accent: a, glow: rgb(a),
    fall: settings.customFall === 'none' ? null : settings.customFall, fallColors: [a, b, '#ffffff'],
    decor: ['heart', 'star'], lights: [a, b], fireworks: [a, b, '#ffffff'], fireworksRate: 1, outfit: 'custom', outfitColors: [a, b],
  };
}
