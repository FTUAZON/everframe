const DATES = {
  long: { month: 'long', day: 'numeric', year: 'numeric' },
  short: { month: 'short', day: 'numeric' },
};
const two = (n) => String(n).padStart(2, '0');

function formatDate(now, format) {
  const [y, m, d] = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  if (format === 'us') return `${two(m)}/${two(d)}/${y}`;
  if (format === 'eu') return `${two(d)}/${two(m)}/${y}`;
  if (format === 'iso') return `${y}-${two(m)}-${two(d)}`;
  if (format === 'dayfirst') return `${d} ${now.toLocaleDateString('en', { month: 'long' })} ${y}`;
  return now.toLocaleDateString('en-US', DATES[format]);
}

/** Ticks on the second, in the display's own time zone. */
function startClock(settings) {
  const root = $('#clock');
  const [day, date, time] = [$('.clock-day', root), $('.clock-date', root), $('.clock-time', root)];
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  const draw = () => {
    const now = new Date();
    root.hidden = !settings.showClock && !settings.showDate;
    root.dataset.at = settings.clockPosition;
    day.hidden = date.hidden = !settings.showDate;
    time.hidden = !settings.showClock;
    put(day, now.toLocaleDateString('en', { weekday: 'long' }));
    put(date, formatDate(now, settings.dateFormat));
    const twelve = settings.hours === '12';
    const hour = twelve ? now.getHours() % 12 || 12 : now.getHours();
    const text = `${two(hour)}:${two(now.getMinutes())}${settings.showSeconds ? `:${two(now.getSeconds())}` : ''}`;
    const suffix = twelve ? (now.getHours() < 12 ? 'AM' : 'PM') : '';
    if (time.dataset.now !== text + suffix) {
      time.dataset.now = text + suffix;
      time.replaceChildren(text);
      if (suffix) time.append(Object.assign(document.createElement('small'), { textContent: suffix }));
    }
  };
  const tick = () => {
    draw();
    setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  };
  tick();
  return draw;
}
