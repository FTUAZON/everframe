const PANEL_TITLES = { queue: 'Photos and videos', settings: 'Settings' };

/** The drawer on the right: the list of memories, and settings. */
class Panels {
  constructor({ slideshow, settings }) {
    Object.assign(this, { slideshow, settings });
    this.panel = $('#panel');
    this.body = $('#panel-body');
    this.view = null;
    $('#panel-close').addEventListener('click', () => this.close());
    slideshow.addEventListener('change', () => { if (this.view === 'queue') this.markCurrent(); });
  }

  open(view) {
    if (this.view === view) return this.close();
    this.cleanup?.();
    this.cleanup = null;
    this.returnTo ??= document.activeElement;
    this.view = view;
    this.panel.inert = false;
    this.panel.classList.add('open');
    $('#panel-title').textContent = PANEL_TITLES[view];
    if (view === 'settings') this.cleanup = renderSettings(this.body, this.settings);
    else this.queue();
    this.body.scrollTop = 0;
    $('#panel-close').focus({ preventScroll: true });
  }

  close() {
    if (!this.view) return;
    this.cleanup?.();
    this.cleanup = null;
    this.view = null;
    this.panel.classList.remove('open');
    this.panel.inert = true;
    this.returnTo?.focus?.({ preventScroll: true });
    this.returnTo = null;
  }

  itemsChanged() {
    if (this.view === 'queue') this.queue();
  }

  queue() {
    const items = this.slideshow.queue;
    this.body.replaceChildren(
      h('p', { class: 'note', text: items.length ? `${plural(items.length, 'memory', 'memories')}${this.settings.shuffle ? ', shuffled' : ''}. Choose one to jump to it.` : 'No memories yet.' }),
      h('ol', { class: 'queue' }, items.map((item, index) => h('li', {},
        h('button', { type: 'button', 'data-id': item.id, onclick: () => this.slideshow.jumpTo(item.id) },
          icon(item.kind === 'video' ? 'video' : 'gallery'),
          h('span', {}, h('strong', { text: item.caption || item.id }), h('small', { text: [`${index + 1}`, longDate(item.takenOn)].filter(Boolean).join(' · ') })),
          h('span', { class: 'now' }))))));
    this.markCurrent();
  }

  markCurrent() {
    const id = this.slideshow.current?.item.id;
    for (const button of this.body.querySelectorAll('.queue button')) {
      const now = button.dataset.id === id;
      button.setAttribute('aria-current', String(now));
      $('.now', button).textContent = now ? 'On now' : '';
    }
  }
}
