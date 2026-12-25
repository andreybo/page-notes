// The panel: select text or mark a place, write, go on to the next page. It lives in a shadow root, so neither the
// site's styles reach it nor its own reach the site. The browser loads these files as they are: there is no build.
import { aroundOf, describe, labelOf, pagePath, placeNow, tidy, wordsIn } from './describe.js';
import { change, toMarkdown } from './notes.js';
import css from './styles.js';
import words from './words.js';

const API = new URL('./notes', import.meta.url).href;
/** Is there a server that writes files, or was this file loaded from somewhere else (a CDN, a static folder)? */
const SERVED = API.includes('/__page-notes/');
const PLACE = 'page-notes:place';
const NOTES = 'page-notes:notes';
const inBrowser = () => !SERVED || localStorage.getItem(PLACE) === 'browser';
const browserNotes = () => JSON.parse(localStorage.getItem(NOTES) ?? '[]');
const NAME = 'page-notes:name';
const SHOW = 'page-notes:show';
const name = () => localStorage.getItem(NAME) ?? '';
const HIDDEN = 'page-notes:hidden';
const CORNER = 'page-notes:corner';
const corner = () => (Object.hasOwn(words.corners, localStorage.getItem(CORNER)) ? localStorage.getItem(CORNER) : 'bottom right');
const EMOJI = 'page-notes:emoji';
/** There is no courgette among the emoji: the cucumber is the nearest. */
const emoji = () => localStorage.getItem(EMOJI) || '🥒';

/** Page text only ever becomes text nodes and attributes. */
function h(tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children.filter(Boolean));
  return element;
}

/** `shapes`: [tag, attributes] of an icon 20 by 20. */
function icon(...shapes) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  for (const [tag, attributes] of shapes) {
    const shape = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
    svg.append(shape);
  }
  return svg;
}
const PAGE = ['path', { d: 'M5 2.75h7l3.25 3.25v11.25H5zM7.5 8.5h5M7.5 11h5M7.5 13.5h3' }];
const CROSS = ['path', { d: 'M6 6l8 8M14 6l-8 8' }];
const DASH = ['path', { d: 'M5 10h10' }];
// A ring, and the teeth as the dashes of a wider one.
const COG = [['circle', { cx: 10, cy: 10, r: 5, 'stroke-width': 2.5 }], ['circle', { cx: 10, cy: 10, r: 7.5, 'stroke-width': 2.5, 'stroke-dasharray': '2.945 2.945' }]];

function start() {
  const host = document.createElement('page-notes');
  for (const [property, value] of Object.entries({ all: 'initial', position: 'absolute', top: '0', left: '0', 'z-index': '2147483647' })) host.style.setProperty(property, value, 'important');
  const shadow = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  shadow.adoptedStyleSheets = [sheet];

  let notes = [];
  let page = pagePath();
  let draft = null;

  const marks = h('div');
  const cover = h('div', { className: 'cover', hidden: true });
  const outline = h('div', { className: 'outline', hidden: true });
  const label = h('div', { className: 'label', hidden: true });
  const pick = h('button', { className: 'button main pick', hidden: true }, words.add);
  const form = h('form', { className: 'card form', hidden: true });
  const list = h('div', { className: 'card list', hidden: true });
  const settings = h('form', { className: 'card list', hidden: true });
  const preview = h('div', { className: 'card list preview', hidden: true });
  const toast = h('div', { className: 'card toast', role: 'status', hidden: true });
  const markButton = h('button', { className: 'button', ariaPressed: 'false', onclick: () => { closeForm(); mark(cover.hidden); } }, words.mark);
  const listButton = h('button', { className: 'button', ariaExpanded: 'false', onclick: () => openList(list.hidden) });
  const iconButton = (title, picture, card, show) => h('button', { className: 'button icon', title, ariaLabel: title, onclick: () => (card.hidden ? show() : openList(false)) }, picture);
  const previewButton = iconButton(words.preview, icon(PAGE), preview, openPreview);
  const settingsButton = iconButton(words.settings, icon(...COG), settings, openSettings);
  const hideButton = h('button', { className: 'button icon', title: words.hide, ariaLabel: words.hide, onclick: () => hide(true) }, icon(DASH));
  const dot = h('button', { className: 'dot', title: words.unhide, ariaLabel: words.unhide, onclick: () => hide(false) });
  const root = h('div', {}, marks, cover, outline, label, pick, form, list, settings, preview, toast, h('div', { className: 'card bar' }, markButton, listButton, previewButton, settingsButton, hideButton), dot);
  shadow.append(root);

  const isHidden = () => localStorage.getItem(HIDDEN) === 'yes';
  /** The corner, the emoji, and whether only the emoji is seen (styles.js). */
  function dress() {
    root.className = `root ${corner()}${isHidden() ? ' away' : ''}`;
    dot.textContent = emoji();
  }
  /** A form with words not saved yet comes back as it was. */
  function hide(on) {
    mark(false);
    if (on) localStorage.setItem(HIDDEN, 'yes');
    else localStorage.removeItem(HIDDEN);
    dress();
    (on ? dot : hideButton).focus({ preventScroll: true });
  }

  const put = (element, { left, top, width, height }) => Object.assign(element.style, { left: `${left}px`, top: `${top}px` }, width !== undefined && { width: `${width}px`, height: `${height}px` });
  /** From the window to the host, wherever the page's own styles have put it. */
  function fromHost({ left, top, width, height }) {
    const own = host.getBoundingClientRect();
    return { left: left - own.left, top: top - own.top, width, height };
  }
  /** Beside `rect`, whole inside the window and clear of the bar. */
  function beside(element, rect) {
    element.hidden = false;
    const [least, most] = corner().startsWith('top') ? [72, innerHeight - 10] : [10, innerHeight - 72];
    const below = Math.max(least, rect.top + rect.height + 10);
    const top = below + element.offsetHeight < most ? below : Math.max(least, rect.top - element.offsetHeight - 10);
    put(element, fromHost({ left: Math.max(10, Math.min(rect.left, document.documentElement.clientWidth - element.offsetWidth - 10)), top }));
  }
  function say(...text) {
    toast.replaceChildren(...text.filter(Boolean).map((line) => h('p', {}, line)));
    openList(false);
    toast.hidden = false;
    clearTimeout(say.timer);
    say.timer = setTimeout(() => (toast.hidden = true), 7000);
  }

  /** Reads the notes, or saves the change in `body` (notes.js) first. → all notes */
  async function keep(body, browser = inBrowser()) {
    if (browser) {
      const kept = body ? change(browserNotes(), body) : browserNotes();
      if (body) localStorage.setItem(NOTES, JSON.stringify(kept));
      return kept;
    }
    const answer = await fetch(API, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const { notes: kept, error } = await answer.json();
    if (!answer.ok) throw new Error(error);
    return kept;
  }
  /** → true when it worked. */
  async function ask(body) {
    try {
      notes = await keep(body);
      draw();
      return true;
    } catch (error) {
      if (body) say(body.note ? words.unsaved : words.failed, error.message);
      return false;
    }
  }

  function draw() {
    listButton.replaceChildren(words.notes, h('span', { className: 'count' }, String(notes.length)));
    const paths = [...new Set(notes.map((note) => note.page.path))];
    list.replaceChildren(...[...(notes.length ? paths.flatMap((path) => [
      h('h2', {}, path),
      ...notes.filter((note) => note.page.path === path).map((note) => h('div', { className: 'item' }, h('a', { href: note.page.url, onclick: (event) => go(event, note) },
        h('span', { className: 'soft' }, `${notes.indexOf(note) + 1}. `), note.note, note.author && h('span', { className: 'soft' }, ` · ${note.author}`)),
      h('button', { className: 'button icon', title: words.remove, ariaLabel: `${words.remove}: ${note.note}`, onclick: () => remove([note.id]) }, icon(CROSS)))),
    ]) : [h('p', { className: 'soft' }, words.empty)]),
    (notes.length || !inBrowser()) && h('div', { className: 'row foot' },
      !inBrowser() && h('button', { className: 'button', onclick: openFolder }, words.openFolder),
      notes.length && h('button', { className: 'button red', onclick: () => { if (confirm(`${words.sure} ${notes.length}`)) remove(notes.map((note) => note.id)); } }, words.removeAll)),
    ].filter(Boolean));
    drawMarks();
  }
  /** By their ids, so that a note somebody else has just added is not lost with the rest. */
  async function remove(ids) {
    if (await ask({ remove: ids }) && ids.includes(draft?.id)) closeForm();
  }
  async function openFolder() {
    try {
      await keep({ open: true }, false);
    } catch (error) {
      say(words.failed, error.message);
    }
  }
  function drawMarks() {
    marks.replaceChildren(...notes.flatMap((note, index) => {
      const rect = note.page.path === page && placeNow(note);
      if (!rect) return [];
      const box = h('div', { className: 'mark' }, h('button', { title: note.note, onclick: () => openForm(note, placeNow(note) ?? rect) }, String(index + 1)));
      put(box, fromHost({ left: rect.left - 3, top: rect.top - 3, width: rect.width + 6, height: rect.height + 6 }));
      return [box];
    }));
  }
  function openList(on) {
    list.hidden = !on;
    toast.hidden = settings.hidden = preview.hidden = true;
    listButton.ariaExpanded = String(on);
  }
  function go(event, note) {
    if (note.page.path !== page) return sessionStorage.setItem(SHOW, note.id);
    event.preventDefault();
    show(note);
  }
  function show(note) {
    openList(false);
    if (!placeNow(note)) return say(words.lost, note.note);
    document.querySelector(note.element.selector).scrollIntoView({ block: 'nearest', behavior: 'instant' });
    scrollBy({ top: placeNow(note).top - innerHeight / 3, behavior: 'instant' });
    openForm(note, placeNow(note));
  }

  /** The name stands in this browser and goes into every new note: asked with the first one, changed in the settings. */
  const nameField = () => h('input', { name: 'author', required: true, maxLength: 60, placeholder: words.yourName, ariaLabel: words.yourName, value: name() });
  function openSettings() {
    openList(false);
    const field = Object.assign(nameField(), { required: false });
    const place = (value, text) => h('label', { className: 'choice' }, h('input', { type: 'radio', name: 'place', value, checked: (value === 'browser') === inBrowser() }), text);
    settings.replaceChildren(...[
      h('label', {}, words.yourName, field),
      h('div', { className: 'pair' },
        h('label', {}, words.corner, h('select', { name: 'corner' }, ...Object.entries(words.corners).map(([value, text]) => h('option', { value, selected: value === corner() }, text)))),
        h('label', {}, words.emoji, h('input', { name: 'emoji', maxLength: 32, value: emoji() }))),
      SERVED && h('p', { className: 'soft' }, words.place), SERVED && place('files', words.files), SERVED && place('browser', words.browser),
      h('div', { className: 'row' }, h('button', { className: 'button main' }, words.save), h('button', { className: 'button', type: 'button', onclick: () => openList(false) }, words.cancel)),
    ].filter(Boolean));
    settings.hidden = false;
    field.focus({ preventScroll: true });
  }
  settings.onsubmit = async (event) => {
    event.preventDefault();
    const { author, place, ...looks } = Object.fromEntries(new FormData(settings));
    localStorage.setItem(NAME, author.trim());
    localStorage.setItem(CORNER, looks.corner);
    // One sign, however many characters it is made of. An empty field brings the first one back.
    localStorage.setItem(EMOJI, [...new Intl.Segmenter().segment(looks.emoji.trim())][0]?.segment ?? '');
    dress();
    if (place === 'files' && inBrowser()) {
      // The files take over what the browser has gathered. The other way nothing moves: the files may be shared.
      try {
        for (const note of browserNotes()) await keep({ note }, false);
      } catch (error) {
        return say(words.unsaved, error.message);
      }
      localStorage.removeItem(NOTES);
    }
    if (place) localStorage.setItem(PLACE, place);
    openList(false);
    ask();
  };

  /** All notes as they stand in notes.md, to copy or to take away as a file. */
  function openPreview() {
    openList(false);
    const text = h('textarea', { readOnly: true, value: toMarkdown(notes), ariaLabel: words.preview });
    const download = (file, type, content) => h('a', { className: 'button', download: file, href: URL.createObjectURL(new Blob([content], { type })) }, `${words.export} ${file.slice(file.indexOf('.'))}`);
    const copy = h('button', {
      className: 'button main', onclick: async () => {
        text.select();
        // The clipboard is closed to pages opened by http://192.168…: there the old way still works.
        try {
          await navigator.clipboard.writeText(text.value);
        } catch {
          if (!document.execCommand('copy')) return; // the text is selected: Ctrl+C
        }
        copy.textContent = words.copied;
      },
    }, words.copy);
    for (const old of preview.querySelectorAll('a')) URL.revokeObjectURL(old.href);
    preview.replaceChildren(text, h('div', { className: 'row' }, copy, download('notes.md', 'text/markdown', text.value), download('notes.json', 'application/json', `${JSON.stringify({ notes }, null, 2)}\n`)));
    preview.hidden = false;
  }

  /** `note` is one already kept, or a place just described. */
  function openForm(note, rect) {
    pick.hidden = true;
    draft = note;
    openList(false);
    const area = h('textarea', { name: 'note', required: true, placeholder: words.what, ariaLabel: words.what, value: note.note ?? '' });
    form.replaceChildren(...[
      h('p', { className: 'element', title: note.element.selector }, note.element.label),
      h('p', { className: 'quote' }, note.selection.text || words.noText),
      area, !note.id && !name() && nameField(), note.author && note.author !== name() && h('p', { className: 'soft' }, note.author),
      h('div', { className: 'row' }, h('button', { className: 'button main' }, words.save), h('button', { className: 'button', type: 'button', onclick: closeForm }, words.cancel),
        note.id && h('button', { className: 'button red', type: 'button', onclick: () => remove([note.id]) }, words.remove)),
    ].filter(Boolean));
    beside(form, rect);
    area.focus({ preventScroll: true });
  }
  function closeForm() {
    form.hidden = true;
    draft = null;
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    const note = form.elements.note.value.trim();
    const author = form.elements.author?.value.trim() ?? name();
    if (!note || (!draft.id && !author)) return;
    if (form.elements.author) localStorage.setItem(NAME, author);
    // A note already kept keeps its place as it was described.
    if (await ask({ note: draft.id ? { id: draft.id, note } : { ...draft, id: newId(), note, author } })) {
      getSelection().removeAllRanges();
      closeForm();
    }
  };
  // crypto.randomUUID is missing on a phone that opens the dev server by http://192.168…
  const newId = () => [...crypto.getRandomValues(new Uint8Array(5))].map((byte) => byte.toString(16).padStart(2, '0')).join('');

  function mark(on) {
    cover.hidden = !on;
    outline.hidden = label.hidden = pick.hidden = true;
    markButton.ariaPressed = String(on);
    openList(false);
    if (on) say(words.hint);
  }
  function under(x, y) {
    cover.style.pointerEvents = 'none';
    const found = document.elementFromPoint(x, y);
    cover.style.pointerEvents = '';
    return found && found !== host && found !== document.documentElement ? found : document.body;
  }
  let from = null;
  const boxOf = ({ clientX, clientY }) => ({ left: Math.min(from.x, clientX), top: Math.min(from.y, clientY), width: Math.abs(clientX - from.x), height: Math.abs(clientY - from.y) });
  const isClick = ({ width, height }) => width < 6 && height < 6;
  cover.onpointerdown = (event) => {
    event.preventDefault();
    from = { x: event.clientX, y: event.clientY };
    cover.setPointerCapture(event.pointerId);
  };
  cover.onpointermove = (event) => {
    const drawn = from && boxOf(event);
    const element = !drawn || isClick(drawn) ? under(event.clientX, event.clientY) : null;
    const rect = element ? element.getBoundingClientRect() : drawn;
    outline.hidden = false;
    label.hidden = !element;
    put(outline, rect);
    if (!element) return;
    label.textContent = labelOf(element);
    put(label, { left: Math.max(4, rect.left), top: rect.top > 28 ? rect.top - 26 : Math.max(4, rect.top + 4) });
  };
  cover.onpointercancel = () => (from = null);
  cover.onpointerup = (event) => {
    if (!from) return;
    let rect = boxOf(event);
    from = null;
    let element = under(rect.left + rect.width / 2, rect.top + rect.height / 2);
    const type = isClick(rect) ? 'element' : 'box';
    if (type === 'element') rect = element.getBoundingClientRect();
    // The smallest thing that holds the whole box.
    const holds = (own) => own.left <= rect.left + 8 && own.top <= rect.top + 8 && own.right >= rect.left + rect.width - 8 && own.bottom >= rect.top + rect.height - 8;
    while (type === 'box' && element !== document.body && !holds(element.getBoundingClientRect())) element = element.parentElement ?? document.body;
    mark(false);
    openForm(describe(element, rect, { type, text: wordsIn(element, rect) }), rect);
  };

  document.addEventListener('pointerup', (event) => {
    if (isHidden() || event.composedPath().includes(host)) return;
    // The selection is settled only after the event.
    setTimeout(() => {
      const selection = getSelection();
      pick.hidden = true;
      if (!form.hidden || !tidy(selection.toString())) return;
      const range = selection.getRangeAt(0).cloneRange();
      const common = range.commonAncestorContainer;
      const element = common.nodeType === Node.ELEMENT_NODE ? common : common.parentElement;
      beside(pick, { left: event.clientX + 6, top: event.clientY, height: 4 });
      pick.onclick = () => {
        const rect = range.getBoundingClientRect();
        openForm(describe(element, rect, { type: 'text', text: range.toString(), ...aroundOf(range, element) }), rect);
      };
    });
  });

  // The site has keys of its own (search, arrows, games): what is typed here stays here.
  for (const type of ['keydown', 'keyup', 'keypress']) shadow.addEventListener(type, (event) => event.stopPropagation());
  form.addEventListener('keydown', (event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) form.requestSubmit(); });
  for (const root of [document, shadow]) root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!cover.hidden) return mark(false);
    pick.hidden = true;
    openList(false);
    // Words not saved yet are not thrown away by one key.
    if (draft && form.elements.note.value === (draft.note ?? '')) closeForm();
  });

  let waiting = false;
  /** The page moved, grew or was changed by its own scripts. */
  function later() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      if (!host.isConnected) document.documentElement.append(host);
      if (pagePath() !== page) {
        page = pagePath();
        pick.hidden = true;
      }
      drawMarks();
      const wanted = document.readyState === 'complete' && notes.find((note) => note.id === sessionStorage.getItem(SHOW) && note.page.path === page);
      if (!wanted) return;
      sessionStorage.removeItem(SHOW);
      show(wanted);
    });
  }
  document.documentElement.append(host);
  for (const type of ['resize', 'load']) addEventListener(type, later);
  // A single-page site may change its address and nothing else, and no event tells of it in every browser.
  setInterval(() => { if (pagePath() !== page) later(); }, 300);
  addEventListener('scroll', later, { capture: true, passive: true });
  addEventListener('focus', () => ask());
  new ResizeObserver(later).observe(document.documentElement);
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  dress();
  draw();
  ask().then(later);
}

if (!globalThis.__pageNotes) {
  globalThis.__pageNotes = true;
  if (document.body) start();
  else addEventListener('DOMContentLoaded', start, { once: true });
}
