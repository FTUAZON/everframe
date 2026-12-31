// Lists everything in assets/photos and saves it as assets/photos.js, which the slideshow reads.
// Vercel runs this by itself on every push. There is nothing to install.
const { createHash } = require('node:crypto');
const { readdirSync, readFileSync, statSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const folder = join(__dirname, 'assets', 'photos');
const PLAYS = /\.(jpe?g|png|webp|gif|avif|mp4|m4v|mov|webm)$/i;
const CANNOT = /\.(heic|heif|avi|mkv|wmv|3gp|tiff?|bmp)$/i;

/** The day a photo was taken, from the information cameras store inside JPG files. */
function takenOn(bytes) {
  try {
    const at = bytes.indexOf('Exif\0\0', 0, 'latin1');
    if (at < 0) return undefined;
    const tiff = bytes.subarray(at + 6);
    const little = tiff.toString('latin1', 0, 2) === 'II';
    const u16 = (i) => (little ? tiff.readUInt16LE(i) : tiff.readUInt16BE(i));
    const u32 = (i) => (little ? tiff.readUInt32LE(i) : tiff.readUInt32BE(i));
    const find = (start, tag) => {
      for (let n = 0; n < u16(start); n += 1) if (u16(start + 2 + n * 12) === tag) return u32(start + 10 + n * 12);
      return 0;
    };
    const details = find(u32(4), 0x8769);
    const date = details && find(details, 0x9003);
    const text = date ? tiff.toString('latin1', date, date + 10) : '';
    return /^[12]\d{3}:\d{2}:\d{2}$/.test(text) ? text.replaceAll(':', '-') : undefined;
  } catch {
    return undefined;
  }
}

const names = readdirSync(folder, { recursive: true })
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => !name.split('/').some((part) => part.startsWith('.')) && statSync(join(folder, name)).isFile())
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' })); // 2 comes before 10

const items = names.filter((name) => PLAYS.test(name)).map((file) => {
  const bytes = readFileSync(join(folder, file));
  // The code changes only when the file does, so the TV downloads each photo once.
  return { file, version: createHash('sha1').update(bytes).digest('hex').slice(0, 10), taken: /\.jpe?g$/i.test(file) ? takenOn(bytes) : undefined };
});
const skipped = names.filter((name) => CANNOT.test(name));

writeFileSync(join(__dirname, 'assets', 'photos.js'), `// Made by make-list.js. Vercel remakes it on every push.
window.EVERFRAME_SKIPPED = ${JSON.stringify(skipped)};
window.EVERFRAME_PHOTOS = [
${items.map((item) => `  ${JSON.stringify(item)},`).join('\n')}
];
`);
console.log(`EVERFRAME: ${items.length} photos and videos listed.`);
if (skipped.length) console.log(`Not shown, because browsers cannot open these types: ${skipped.join(', ')}`);
