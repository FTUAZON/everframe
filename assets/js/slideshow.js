/**
 * The slideshow engine.
 *
 * Plays one queue forever: images for a set time, videos to their natural end. The next item is loaded while
 * the current one is showing, and everything is released as soon as it leaves the screen, so at most three
 * items are ever in memory.
 *
 * Events: change {item, index, total}, state, loading {active}, empty, trouble, sound {blocked}, layout {box}
 */
const LOAD_TIMEOUT = 60000;
const STALL_LIMIT = 25000;
const RETRY_AFTER = 10 * 60000;
const VARIED = ['crossfade', 'zoom', 'kenburns', 'slide', 'kenburns'];
const EASE = 'cubic-bezier(.4, 0, .2, 1)';

const withTimeout = (promise, ms, message) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); }),
  ]).finally(() => clearTimeout(timer));
};

const once = (target, good, bad = 'error') => new Promise((resolve, reject) => {
  target.addEventListener(good, resolve, { once: true });
  target.addEventListener(bad, () => reject(new Error(`could not load (${target.error?.message || bad})`)), { once: true });
});

/** One photo or video on screen: sharp in front, with a blurred copy of itself filling the space behind. */
class Slide {
  constructor(item) {
    this.item = item;
    this.isVideo = item.kind === 'video';
    this.animations = [];
    this.disposed = false;

    this.el = document.createElement('div');
    this.el.className = 'slide';
    this.back = document.createElement('canvas');
    this.back.className = 'slide-back';
    this.back.width = 192;
    this.back.height = 108;
    const veil = document.createElement('div');
    veil.className = 'slide-veil';
    this.front = document.createElement('div');
    this.front.className = 'slide-front';
    this.media = document.createElement(this.isVideo ? 'video' : 'img');
    this.media.className = 'slide-media';
    this.media.draggable = false;
    this.front.append(this.media);
    this.el.append(this.back, veil, this.front);
    this.ready = withTimeout(this.load(), LOAD_TIMEOUT + 5000, 'took too long to load');
    this.ready.catch(() => {});
  }

  async load() {
    const { media } = this;
    const { url } = this.item;
    if (this.isVideo) {
      media.muted = true;
      media.playsInline = true;
      media.preload = 'auto';
      const loaded = once(media, 'loadeddata');
      media.src = url;
      await withTimeout(loaded, LOAD_TIMEOUT, 'video took too long to load');
      // Some browsers "play" an unsupported video as sound with no picture.
      if (!media.videoWidth) throw new Error('this video format is not supported here');
      [this.width, this.height] = [media.videoWidth, media.videoHeight];
    } else {
      const loaded = once(media, 'load');
      media.decoding = 'async';
      media.src = url;
      await withTimeout(loaded, LOAD_TIMEOUT, 'photo took too long to load');
      await media.decode?.().catch(() => {}); // decode off the main thread, before it is needed
      [this.width, this.height] = [media.naturalWidth, media.naturalHeight];
    }
    if (!this.width || !this.height) throw new Error('empty media');
    this.paintBack();
    this.sampleColor();
  }

  /** Cover-fit the current frame into the small background canvas. CSS does the blurring. */
  paintBack() {
    if (!this.width || this.disposed) return;
    const { width: w, height: ht } = this.back;
    const scale = Math.max(w / this.width, ht / this.height);
    const [dw, dh] = [this.width * scale, this.height * scale];
    try {
      this.back.getContext('2d').drawImage(this.media, (w - dw) / 2, (ht - dh) / 2, dw, dh);
    } catch { /* a frame was not ready; the next one will be */ }
  }

  /** The average colour becomes a faint halo around the photo. */
  sampleColor() {
    try {
      const tiny = document.createElement('canvas');
      tiny.width = tiny.height = 1;
      const ctx = tiny.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.back, 0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      this.el.style.setProperty('--match', `${r} ${g} ${b}`);
    } catch { /* streamed from another address, so its pixels are private */ }
  }

  layout(stageWidth, stageHeight, fit) {
    if (!this.width) return null;
    const landscapeMedia = this.width >= this.height;
    const landscapeStage = stageWidth >= stageHeight;
    // "Cover" crops, so it only applies when the shapes roughly agree. A portrait is never cropped to landscape.
    const cover = fit === 'cover' && landscapeMedia === landscapeStage;
    const scale = Math[cover ? 'max' : 'min'](stageWidth / this.width, stageHeight / this.height);
    const width = Math.round(this.width * scale);
    const height = Math.round(this.height * scale);
    this.fills = width >= stageWidth - 2 && height >= stageHeight - 2;
    Object.assign(this.front.style, { width: `${width}px`, height: `${height}px` });
    this.el.classList.toggle('fills', this.fills);
    this.box = { x: (stageWidth - width) / 2, y: (stageHeight - height) / 2, width, height };
    return this.box;
  }

  /** Repaint the background about 15 times a second, from the very frames being shown. */
  startBackground() {
    if (!this.isVideo || this.fills || this.backTimer) return;
    this.backTimer = setInterval(() => {
      if (!this.media.paused && !document.hidden) this.paintBack();
    }, 66);
  }

  stopBackground() {
    clearInterval(this.backTimer);
    this.backTimer = null;
  }

  animate(el, frames, options) {
    const animation = el.animate(frames, { fill: 'both', easing: EASE, ...options });
    this.animations.push(animation);
    return animation;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopBackground();
    for (const animation of this.animations) animation.cancel();
    this.animations = [];
    if (this.isVideo) {
      this.media.pause();
      this.media.removeAttribute('src');
      this.media.load(); // makes the browser let go of the decoder
    } else this.media.removeAttribute('src');
    this.back.width = this.back.height = 0;
    this.el.remove();
  }
}

class Slideshow extends EventTarget {
  constructor({ stage, settings }) {
    super();
    this.stage = stage;
    this.settings = settings;
    this.items = new Map();
    this.order = [];
    this.position = -1;
    this.current = null;
    this.next = null;
    this.playing = false;
    this.failed = new Map();
    this.turn = 0;
    this.variety = 0;
    this.leaving = new Set();
    this.suspended = false;

    new ResizeObserver(() => this.relayout()).observe(stage);
    setInterval(() => this.watchVideo(), 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.keepVideoRunning(); });
  }

  emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  // ---- queue ---------------------------------------------------------------------------------------------

  /** Takes the latest queue without disturbing what is on screen. */
  setItems(items) {
    const wasEmpty = this.order.length === 0;
    this.items = new Map(items.map((item) => [item.id, item]));
    const source = items.map((item) => item.id);
    if (this.settings.shuffle) {
      const known = new Set(this.order);
      this.order = [...this.order.filter((id) => this.items.has(id)), ...source.filter((id) => !known.has(id))];
      if (wasEmpty) this.shuffleOrder();
    } else this.order = source;
    this.afterReorder();
  }

  setShuffle(on, items) {
    this.order = items.map((item) => item.id);
    if (on) this.shuffleOrder(this.current?.item.id);
    this.afterReorder();
  }

  shuffleOrder(first) {
    for (let i = this.order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    if (first && this.order.includes(first)) this.order = [first, ...this.order.filter((id) => id !== first)];
  }

  afterReorder() {
    if (!this.order.length) {
      this.clear();
      this.emit('empty');
      return;
    }
    if (this.current) {
      const index = this.order.indexOf(this.current.item.id);
      if (index >= 0) {
        this.position = index;
        this.current.item = this.items.get(this.current.item.id);
        this.emitChange();
      } else {
        // The memory on screen was removed. What followed it has moved into its place.
        this.go(this.position < this.order.length ? this.position : 0, 1);
        return;
      }
    }
    if (this.next && this.nextIndex(this.position, 1, false) !== this.order.indexOf(this.next.item.id)) {
      this.next.dispose();
      this.next = null;
    }
    this.preload();
  }

  get queue() {
    return this.order.map((id) => this.items.get(id)).filter(Boolean);
  }

  isFailed(id) {
    const until = this.failed.get(id);
    if (until && until < Date.now()) this.failed.delete(id);
    return this.failed.has(id);
  }

  /** The next playable position, or -1. Unless forced, turning looping off stops the show after the last item. */
  nextIndex(from, direction, forced) {
    const total = this.order.length;
    for (let step = 1; step <= total; step += 1) {
      const raw = from + step * direction;
      if (!forced && !this.settings.loop && raw >= total) return -1;
      const index = ((raw % total) + total) % total;
      if (!this.isFailed(this.order[index])) return index;
    }
    return -1;
  }

  // ---- controls ------------------------------------------------------------------------------------------

  start(id) {
    this.playing = this.settings.autoplay;
    this.emit('state');
    const index = Math.max(0, this.order.indexOf(id));
    if (this.order.length) this.go(index, 1);
    else this.emit('empty');
  }

  forward = () => this.advance(1, true);
  back = () => this.advance(-1, true);

  advance(direction, forced) {
    if (!this.order.length) return;
    const index = this.nextIndex(this.position, direction, forced);
    if (index < 0) {
      if (!forced && !this.settings.loop) return this.pause();
      return this.go(this.position, direction);
    }
    if (this.settings.shuffle && direction > 0 && index <= this.position && this.order.length > 2) {
      const last = this.current?.item.id;
      this.shuffleOrder();
      if (this.order[0] === last) this.order.push(this.order.shift());
      this.next?.dispose();
      this.next = null;
      return this.go(0, 1);
    }
    this.go(index, direction);
  }

  restart() {
    this.playing = true;
    this.emit('state');
    this.go(0, 1);
  }

  jumpTo(id) {
    const index = this.order.indexOf(id);
    if (index < 0) return;
    this.failed.delete(id);
    this.go(index, 1);
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  play() {
    this.playing = true;
    this.emit('state');
    this.resumeCurrent();
  }

  pause() {
    this.playing = false;
    this.emit('state');
    this.holdCurrent();
  }

  /** Hold temporarily, behind the welcome animation, without changing what the play button says. */
  suspend(on) {
    this.suspended = on;
    if (on) this.holdCurrent();
    else if (this.playing) this.resumeCurrent();
  }

  get running() {
    return this.playing && !this.suspended;
  }

  // ---- showing an item -----------------------------------------------------------------------------------

  async go(index, direction) {
    const turn = ++this.turn;
    this.stopTimer();
    let target = index;

    for (let attempts = 0; attempts <= this.order.length; attempts += 1) {
      const item = this.items.get(this.order[target]);
      if (!item) return;

      if (this.current?.item.id === item.id && !this.current.disposed) {
        this.next?.dispose();
        this.next = null;
        this.position = target;
        return this.replay();
      }
      let slide = this.next?.item.id === item.id ? this.next : null;
      if (!slide) {
        this.next?.dispose();
        slide = new Slide(item);
      }
      this.next = slide;
      const slow = setTimeout(() => this.emit('loading', { active: true }), 700);
      try {
        await slide.ready;
        if (turn !== this.turn) return; // someone pressed a button meanwhile
        this.next = null;
        this.position = target;
        this.show(slide, direction);
        return;
      } catch (error) {
        console.warn(`[everframe] skipping ${item.id}: ${error.message}`);
        slide.dispose();
        if (turn !== this.turn) return;
        if (this.next === slide) this.next = null;
        this.failed.set(item.id, Date.now() + RETRY_AFTER);
        const following = this.nextIndex(target, direction, true);
        if (following < 0) break;
        target = following;
      } finally {
        clearTimeout(slow);
        if (turn === this.turn) this.emit('loading', { active: false });
      }
    }

    // Nothing in the whole queue could be shown. Keep trying quietly.
    this.emit('trouble');
    this.failed.clear();
    this.timer = setTimeout(() => this.go(0, 1), 20000);
  }

  /** A queue of one: start the video again, or simply keep the photo up. */
  replay() {
    if (this.current.isVideo) this.current.media.currentTime = 0;
    this.elapsed = 0;
    this.emitChange();
    if (this.running) this.resumeCurrent();
    this.preload();
  }

  show(slide, direction) {
    const old = this.current;
    this.current = slide;
    this.stage.append(slide.el);
    this.relayout();
    this.elapsed = 0;
    slide.stallSince = null;
    if (slide.isVideo) {
      slide.media.addEventListener('ended', () => {
        if (this.current === slide && !slide.disposed) this.advance(1, false);
      });
      slide.media.addEventListener('error', () => {
        if (this.current !== slide || slide.disposed) return;
        this.failed.set(slide.item.id, Date.now() + RETRY_AFTER);
        this.advance(1, true);
      });
    }
    this.transition(old, slide, direction);
    this.emitChange();
    if (this.running) this.resumeCurrent();
    this.preload();
  }

  transition(old, slide, direction) {
    // Pressing Next quickly must not pile up half-faded slides.
    for (const gone of this.leaving) gone.dispose();
    this.leaving.clear();

    let style = this.settings.transitionStyle;
    if (style === 'varied') style = VARIED[this.variety++ % VARIED.length];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) style = 'crossfade';
    const duration = this.settings.transitionDuration * 1000;
    const fadeIn = [{ opacity: 0 }, { opacity: 1 }];
    let arrival;

    if (style === 'fade') {
      old?.animate(old.el, [{ opacity: 1 }, { opacity: 0 }], { duration: duration / 2 });
      arrival = slide.animate(slide.el, fadeIn, { duration: duration / 2, delay: old ? duration / 2 : 0 });
    } else if (style === 'slide') {
      arrival = slide.animate(slide.el, [
        { opacity: 0, transform: `translateX(${5 * direction}%)` }, { opacity: 1, transform: 'none' }], { duration });
      old?.animate(old.el, [{ transform: 'none' }, { transform: `translateX(${-3 * direction}%)` }], { duration });
    } else {
      arrival = slide.animate(slide.el, fadeIn, { duration });
      if (style === 'zoom') slide.animate(slide.front, [{ transform: `scale(${slide.fills ? 1.07 : 0.93})` }, { transform: 'none' }], { duration: duration * 1.6, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
    if (style === 'kenburns' && !slide.isVideo) this.drift(slide, duration);

    if (!old) return;
    old.stopBackground();
    if (old.isVideo) this.fadeSound(old.media, duration);
    this.leaving.add(old);
    const finish = () => {
      this.leaving.delete(old);
      old.dispose();
    };
    arrival.finished.then(finish, finish);
  }

  /** Ken Burns. A photo with space around it only ever drifts smaller than full size, so nothing is cut off. */
  drift(slide, transition) {
    const [from, to] = slide.fills ? [1, 1.06] : [0.95, 1];
    const lean = this.variety % 2 ? 1 : -1;
    const shift = slide.fills ? 1 : 0.5;
    const frames = [
      { transform: `scale(${from}) translate(${lean * shift}%, 0)` },
      { transform: `scale(${to}) translate(0, 0)` },
    ];
    // Before scaling up, a full-bleed photo has no spare edge to slide into.
    if (slide.fills) frames[0].transform = `scale(${from})`;
    slide.motion = slide.animate(slide.front, frames, {
      duration: this.settings.imageDuration * 1000 + transition, easing: 'ease-in-out',
    });
    if (!this.running) slide.motion.pause();
  }

  fadeSound(video, duration) {
    const from = video.volume;
    const started = performance.now();
    const step = () => {
      const progress = (performance.now() - started) / Math.max(200, duration * 0.8);
      if (progress >= 1 || !video.src) return;
      video.volume = Math.max(0, from * (1 - progress));
      setTimeout(step, 50);
    };
    step();
  }

  preload() {
    if (this.next || !this.current || this.order.length < 2) return;
    const index = this.nextIndex(this.position, 1, false);
    const item = this.items.get(this.order[index]);
    if (item && item.id !== this.current.item.id) this.next = new Slide(item);
  }

  // ---- time ----------------------------------------------------------------------------------------------

  stopTimer() {
    clearTimeout(this.timer);
    if (this.startedAt) this.elapsed += performance.now() - this.startedAt;
    this.startedAt = null;
  }

  resumeCurrent() {
    const slide = this.current;
    if (!slide || !this.running) return;
    this.stopTimer();
    if (slide.isVideo) return this.playVideo(slide);
    slide.motion?.play();
    this.startedAt = performance.now();
    const wait = Math.max(300, this.settings.imageDuration * 1000 - this.elapsed);
    this.timer = setTimeout(() => this.advance(1, false), wait);
  }

  holdCurrent() {
    this.stopTimer();
    const slide = this.current;
    if (!slide) return;
    if (slide.isVideo) slide.media.pause();
    else if (slide.motion?.playState === 'running') slide.motion.pause();
  }

  async playVideo(slide) {
    const { media } = slide;
    media.volume = this.settings.volume / 100;
    media.muted = this.settings.muted;
    slide.startBackground();
    try {
      await media.play();
      this.emit('sound', { blocked: false });
    } catch (error) {
      if (error.name !== 'NotAllowedError' || slide.disposed || !this.running) return;
      // Browsers refuse sound until someone touches the page. Play silently rather than not at all.
      media.muted = true;
      await media.play().catch(() => {});
      if (!this.settings.muted) this.emit('sound', { blocked: true });
    }
  }

  /** Applies volume and mute to the playing video without restarting it. */
  applySound() {
    if (!this.current?.isVideo) return;
    this.current.media.volume = this.settings.volume / 100;
    this.current.media.muted = this.settings.muted;
  }

  keepVideoRunning() {
    const slide = this.current;
    if (this.running && slide?.isVideo && slide.media.paused && !slide.media.ended) this.playVideo(slide);
  }

  watchVideo() {
    const slide = this.current;
    if (!slide?.isVideo || !this.running || document.hidden) return;
    this.keepVideoRunning();
    const { currentTime } = slide.media;
    if (currentTime !== slide.lastTime) {
      slide.lastTime = currentTime;
      slide.stallSince = Date.now();
    } else if (slide.stallSince && Date.now() - slide.stallSince > STALL_LIMIT) {
      console.warn(`[everframe] ${slide.item.id} stopped responding, moving on`);
      this.failed.set(slide.item.id, Date.now() + RETRY_AFTER);
      this.advance(1, true);
    }
  }

  // ---- settings and layout -------------------------------------------------------------------------------

  settingChanged(key) {
    if (key === 'imageDuration' && this.current && !this.current.isVideo && this.running) this.resumeCurrent();
    if (key === 'volume' || key === 'muted') this.applySound();
    if (key === 'fit') this.relayout();
    if (key === 'loop') this.preload();
  }

  relayout() {
    const { clientWidth, clientHeight } = this.stage;
    for (const slide of this.leaving) slide.layout(clientWidth, clientHeight, this.settings.fit);
    const box = this.current?.layout(clientWidth, clientHeight, this.settings.fit);
    if (!box) return;
    if (this.current.fills) this.current.stopBackground();
    else if (this.running) this.current.startBackground();
    this.emit('layout', { box });
  }

  emitChange() {
    this.emit('change', { item: this.current.item, index: this.position, total: this.order.length });
  }

  clear() {
    this.turn += 1;
    this.stopTimer();
    this.next?.dispose();
    this.current?.dispose();
    this.next = this.current = null;
    this.position = -1;
  }
}
