/** Small helpers shared by every screen. Text is always set as text, never as HTML. */
const $ = (selector, root = document) => root.querySelector(selector);

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${name}`);
  svg.append(use);
  return svg;
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const memoryStore = {
  get(key, fallback = null) {
    try {
      return JSON.parse(localStorage.getItem(`everframe.${key}`)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`everframe.${key}`, JSON.stringify(value));
    } catch { /* private browsing or full: carry on without remembering */ }
  },
  remove(key) {
    try {
      localStorage.removeItem(`everframe.${key}`);
    } catch { /* same */ }
  },
};
