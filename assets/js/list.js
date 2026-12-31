const PHOTO_FOLDER = 'assets/photos/';
const CAMERA_NAME = /^(img|dsc[nf]?|pxl|mvi?|vid|dji|gopr|p|image|photo|video|screenshot|whatsapp|received|fb|snapchat|viber)?[\s_-]*[\d\s_.()-]*(\b(wa|at|am|pm|image|video)\b[\s\d_.()-]*)*$/i;

/** "3 Beach day.jpg" becomes "Beach day". Names made up by a camera or app give no caption. */
function captionFrom(file) {
  const name = file.split('/').pop().replace(/\.[^.]+$/, '');
  const words = name.replace(/^\d+[\s._)-]+/, '').replaceAll('_', ' ').trim();
  // Downloads and AI images: a long code, or several codes joined together, is not something a person typed.
  const code = words.split(/[\s-]+/).some((part) => /^(?=.*\d)[a-f\d]{7,}$/i.test(part) || /^[a-z\d]{20,}$/i.test(part));
  return code || /^(gemini|chatgpt|dall.?e|copilot).*image/i.test(words) || CAMERA_NAME.test(name) || CAMERA_NAME.test(words) ? '' : words;
}

/** Entries may be the full form that make-list.js writes, or just a file name typed by hand. */
function readList() {
  return (window.EVERFRAME_PHOTOS ?? []).map((entry) => {
    const { file, version, taken } = typeof entry === 'string' ? { file: entry } : entry;
    const path = file.split('/').map(encodeURIComponent).join('/');
    return {
      id: file, version, takenOn: taken, caption: captionFrom(file),
      kind: /\.(mp4|m4v|mov|webm)$/i.test(file) ? 'video' : 'image',
      url: `${PHOTO_FOLDER}${path}${version ? `?v=${version}` : ''}`,
    };
  });
}

/** Loads assets/photos.js again, to pick up memories published since the page was opened. */
function reloadList() {
  return new Promise((resolve, reject) => {
    const script = h('script', { src: `assets/photos.js?t=${Date.now()}` });
    script.addEventListener('load', () => { script.remove(); resolve(readList()); });
    script.addEventListener('error', () => { script.remove(); reject(new Error('offline')); });
    document.head.append(script);
  });
}

const longDate = (day) => (day ? new Date(`${day}T12:00`).toLocaleDateString('en', { dateStyle: 'long' }) : '');
