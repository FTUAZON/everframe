const range = (key, label, min, max, step, value, unit = '') => ({ key, label, type: 'range', min, max, step, value, unit });
const toggle = (key, label, value, note) => ({ key, label, type: 'toggle', value, note });
const choice = (key, label, options, value, note) => ({ key, label, type: 'choice', options, value, note });
const isCustom = (s) => s.theme === 'custom';

/** Every setting, its limits and its default. The panel is drawn from this list and saved values are checked against it. */
const GROUPS = [
  {
    title: 'Season',
    fields: [
      choice('theme', 'Theme', [['auto', 'Follow the calendar'], ...Object.entries(THEMES).map(([id, t]) => [id, t.name])], 'auto'),
      { key: 'customName', label: 'Theme name', type: 'text', value: 'Our Family', max: 30, when: isCustom },
      { key: 'customColor', label: 'Main colour', type: 'color', value: '#ffb86b', when: isCustom },
      { key: 'customColor2', label: 'Second colour', type: 'color', value: '#7ad1c0', when: isCustom },
      { ...choice('customFall', 'Falling effect', [['none', 'None'], ['snow', 'Snow'], ['petals', 'Petals'], ['confetti', 'Confetti'], ['hearts', 'Hearts'], ['leaves', 'Leaves'], ['rain', 'Rain']], 'petals'), when: isCustom },
      range('fall', 'Snow and falling effects', 0, 100, 5, 45, '%'),
      range('fireworks', 'Fireworks', 0, 20, 1, 4, ' / min'),
      range('particles', 'Floating glow', 0, 100, 5, 35, '%'),
      range('characters', 'Tiny walkers', 0, 8, 1, 4),
      toggle('lights', 'String lights', true),
      toggle('decor', 'Seasonal decorations', true),
      range('effectsOpacity', 'Effects visibility', 0, 100, 5, 85, '%'),
    ],
  },
  {
    title: 'Slideshow',
    fields: [
      range('imageDuration', 'Show each photo for', 3, 60, 1, 10, ' s'),
      choice('transitionStyle', 'Transition', [['varied', 'A gentle mix'], ['crossfade', 'Crossfade'], ['fade', 'Fade through black'], ['zoom', 'Cinematic zoom'], ['kenburns', 'Ken Burns'], ['slide', 'Subtle slide']], 'varied'),
      range('transitionDuration', 'Transition length', 0.3, 4, 0.1, 1.6, ' s'),
      toggle('shuffle', 'Shuffle', false),
      toggle('autoplay', 'Play automatically', true),
      toggle('loop', 'Loop forever', true),
      toggle('showInfo', 'Caption and date', true),
      toggle('notifyUploads', 'New memory notices', true),
      toggle('onThisDay', 'On this day', true, 'A small note when a photo was taken on today’s date in an earlier year.'),
      toggle('welcome', 'Welcome animation', true),
    ],
  },
  {
    title: 'Picture',
    fields: [
      choice('fit', 'Photo fit', [['contain', 'Show everything'], ['cover', 'Fill the screen']], 'contain', 'Fill crops wide photos to fit. Portraits are always shown whole.'),
      range('brightness', 'Brightness', 40, 130, 5, 100, '%'),
      range('backDarkness', 'Background darkness', 0, 90, 5, 40, '%'),
      range('backBlur', 'Background blur', 0, 100, 5, 45, ' px'),
      range('backSaturation', 'Background colour', 0, 200, 10, 130, '%'),
      toggle('colorMatch', 'Colour-matched glow', true),
      range('radius', 'Rounded corners', 0, 48, 2, 0, ' px'),
      range('vignette', 'Vignette', 0, 100, 5, 30, '%'),
    ],
  },
  {
    title: 'Clock and date',
    fields: [
      toggle('showClock', 'Clock', true),
      toggle('showDate', 'Date', true),
      toggle('showSeconds', 'Seconds', false),
      choice('hours', 'Time format', [['12', '12-hour'], ['24', '24-hour']], '12'),
      choice('dateFormat', 'Date format', [['long', 'December 31, 2026'], ['dayfirst', '31 December 2026'], ['short', 'Dec 31'], ['us', '12/31/2026'], ['eu', '31/12/2026'], ['iso', '2026-12-31']], 'long'),
      choice('clockPosition', 'Position', [['bottom-left', 'Bottom left'], ['bottom-right', 'Bottom right'], ['top-left', 'Top left'], ['top-right', 'Top right'], ['bottom-center', 'Bottom centre'], ['top-center', 'Top centre']], 'bottom-left'),
      range('clockSize', 'Size', 50, 200, 5, 100, '%'),
      range('clockOpacity', 'Visibility', 20, 100, 5, 90, '%'),
    ],
  },
  {
    title: 'Display',
    fields: [
      toggle('fullscreenOnStart', 'Fullscreen on startup', false, 'Browsers allow this only after the first click or key press.'),
      toggle('autoHide', 'Hide controls automatically', true),
      range('hideAfter', 'Hide after', 2, 15, 1, 4, ' s'),
      choice('idle', 'When nobody is using it', [['awake', 'Keep the screen on'], ['dim', 'Dim at night'], ['sleep', 'Let the screen sleep']], 'awake'),
      { ...range('nightStart', 'Dim from', 0, 23, 1, 22, ':00'), when: (s) => s.idle === 'dim' },
      { ...range('nightEnd', 'Until', 0, 23, 1, 6, ':00'), when: (s) => s.idle === 'dim' },
      { ...range('nightLevel', 'Night brightness', 5, 80, 5, 25, '%'), when: (s) => s.idle === 'dim' },
      toggle('shortcuts', 'Keyboard shortcuts', true),
    ],
  },
];

// Changed from the control bar rather than the panel, but saved and restored the same way.
const HIDDEN_FIELDS = [range('volume', 'Volume', 0, 100, 5, 70), toggle('muted', 'Muted', false)];
const FIELDS = [...GROUPS.flatMap((group) => group.fields), ...HIDDEN_FIELDS];
const DEFAULTS = Object.fromEntries(FIELDS.map((field) => [field.key, field.value]));

function valid(field, value) {
  switch (field.type) {
    case 'range': return typeof value === 'number' && value >= field.min && value <= field.max;
    case 'toggle': return typeof value === 'boolean';
    case 'choice': return field.options.some(([id]) => id === value);
    case 'color': return /^#[0-9a-f]{6}$/i.test(value);
    default: return typeof value === 'string' && value.length <= field.max;
  }
}

class Settings extends EventTarget {
  constructor() {
    super();
    const saved = memoryStore.get('settings', {});
    this.values = { ...DEFAULTS };
    for (const field of FIELDS) if (valid(field, saved[field.key])) this.values[field.key] = saved[field.key];
    // Read settings as plain properties: settings.imageDuration
    for (const { key } of FIELDS) Object.defineProperty(this, key, { get: () => this.values[key] });
  }

  set(key, value) {
    const field = FIELDS.find((f) => f.key === key);
    if (!field || !valid(field, value) || this.values[key] === value) return;
    this.values[key] = value;
    memoryStore.set('settings', this.values);
    this.dispatchEvent(new CustomEvent('change', { detail: { key, value } }));
  }

  reset() {
    for (const [key, value] of Object.entries(DEFAULTS)) this.set(key, value);
  }
}

function control(field, settings) {
  const value = settings[field.key];
  const id = `set-${field.key}`;
  const save = (next) => settings.set(field.key, next);
  if (field.type === 'toggle') {
    return h('input', { id, type: 'checkbox', class: 'switch', role: 'switch', checked: value, onchange: (e) => save(e.target.checked) });
  }
  if (field.type === 'choice') {
    return h('select', { id, onchange: (e) => save(e.target.value) },
      field.options.map(([option, label]) => h('option', { value: option, text: label, selected: option === value })));
  }
  if (field.type === 'range') {
    const show = (n) => `${n}${field.unit}`;
    const output = h('output', { for: id, text: show(value) });
    const input = h('input', { id, type: 'range', min: String(field.min), max: String(field.max), step: String(field.step) });
    input.value = value;
    input.addEventListener('input', () => {
      output.textContent = show(Number(input.value));
      save(Number(input.value));
    });
    return h('span', { class: 'range' }, input, output);
  }
  const input = h('input', { id, type: field.type, maxlength: field.max && String(field.max), oninput: (e) => save(e.target.value) });
  input.value = value;
  return input;
}

const SHORTCUTS = [
  ['Space', 'Play or pause'], ['← →', 'Previous or next'], ['↑ ↓', 'Volume'], ['M', 'Mute'], ['F', 'Fullscreen'], ['R', 'Start from the beginning'],
  ['X', 'Shuffle'], ['Q', 'Photos and videos'], ['S', 'Settings'], ['Esc', 'Close'],
];

/** Draws the settings panel. Changes apply at once; nothing needs saving. */
function renderSettings(container, settings) {
  const draw = () => {
    const scroll = container.scrollTop;
    container.replaceChildren(
      ...GROUPS.map((group) => h('section', { class: 'group' },
        h('h3', { text: group.title }),
        group.fields.filter((field) => !field.when || field.when(settings)).map((field) => h('div', { class: `field field-${field.type}` },
          h('label', { for: `set-${field.key}`, text: field.label }),
          control(field, settings),
          field.note && h('p', { class: 'note', text: field.note }))))),
      h('section', { class: 'group' },
        h('h3', { text: 'Shortcuts' }),
        h('dl', { class: 'shortcuts' }, SHORTCUTS.flatMap(([key, what]) => [h('dt', {}, h('kbd', { text: key })), h('dd', { text: what })]))),
      h('section', { class: 'group actions' },
        h('button', { class: 'button', type: 'button', text: 'Restore default settings', onclick: () => { settings.reset(); draw(); } })),
    );
    container.scrollTop = scroll;
  };
  draw();
  // Some choices reveal extra fields.
  const redraw = ({ detail }) => {
    if (!['theme', 'idle'].includes(detail.key)) return;
    draw();
    container.querySelector(`#set-${detail.key}`)?.focus({ preventScroll: true });
  };
  settings.addEventListener('change', redraw);
  return () => settings.removeEventListener('change', redraw);
}
