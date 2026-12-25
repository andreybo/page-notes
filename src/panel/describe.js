// Everything the page can tell about a place, so that whoever reads the note finds it in the sources.
const PRIVATE = /token|secret|passw|nonce|csrf|xsrf|session|api-?key|auth/i;
const STYLES = ['color', 'background-color', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'display', 'position', 'width', 'height', 'margin', 'padding', 'gap', 'border', 'border-radius', 'box-shadow', 'opacity'];
const DULL = new Set(['none', 'normal', 'static', '0px', 'auto', 'rgba(0, 0, 0, 0)', '1']);
const cut = (text, most) => (text.length > most ? `${text.slice(0, most)}…` : text);
export const tidy = (text) => text.replace(/\s+/g, ' ').trim();
const count = (selector) => {
  try {
    return document.querySelectorAll(selector).length;
  } catch {
    return 0;
  }
};

/** The shortest way to an element that only it answers to. Ids made by frameworks change at every load and are passed over. */
export function selectorOf(element) {
  const steps = [];
  for (let at = element; at?.parentElement; at = at.parentElement) {
    const test = ['data-testid', 'data-test', 'data-cy'].find((name) => at.getAttribute(name));
    const own = at.id && !/^(:|«|_r_|radix-)|\d{4,}/.test(at.id) ? `#${CSS.escape(at.id)}` : test && `[${test}="${CSS.escape(at.getAttribute(test))}"]`;
    if (own && count(own) === 1) return [own, ...steps].join(' > ');
    const same = [...at.parentElement.children].filter((other) => other.localName === at.localName);
    steps.unshift(CSS.escape(at.localName) + (same.length > 1 ? `:nth-of-type(${same.indexOf(at) + 1})` : ''));
    if (at === document.body) break;
  }
  return steps.join(' > ') || element.localName;
}

export const labelOf = (element) => cut(element.localName + (element.id ? `#${element.id}` : '') + [...element.classList].map((name) => `.${name}`).join(''), 120);
function pathOf(element) {
  const steps = [];
  for (let at = element; at && at !== document.documentElement; at = at.parentElement) steps.unshift(at.localName + (at.id ? `#${at.id}` : at.classList[0] ? `.${at.classList[0]}` : ''));
  return steps.join(' > ');
}
export function headingOf(element) {
  const headings = [...document.querySelectorAll('h1,h2,h3,h4')].filter((heading) => heading.contains(element) || element.contains(heading) || heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
  // Inside a big element the first heading names it, before it the nearest one.
  const inside = headings.find((heading) => element.contains(heading));
  return cut(tidy((inside ?? headings.at(-1))?.textContent ?? ''), 200);
}

/** The file an element is written in, where the framework's dev mode tells it. */
function originOf(element) {
  const components = [];
  let source;
  for (let at = element; at && !source; at = at.parentElement) {
    const { source: marked, sourcefile } = at.dataset ?? {};
    const svelte = at.__svelte_meta?.loc;
    if (at.__pageNotesSource) source = at.__pageNotesSource; // astro.mjs
    else if (svelte?.file) source = `${svelte.file}:${svelte.line}:${svelte.column}`;
    else if (marked ?? sourcefile) source = marked ?? sourcefile;
    for (let vue = at.__vueParentComponent; vue && !components.length; vue = null) {
      for (let one = vue; one; one = one.parent) if (one.type?.__name ?? one.type?.name) components.push(one.type.__name ?? one.type.name);
      source ??= vue.type?.__file;
    }
    const key = Object.keys(at).find((name) => name.startsWith('__reactFiber$'));
    if (key && !components.length) {
      for (let fiber = at[key]; fiber; fiber = fiber.return) {
        const name = typeof fiber.type === 'function' && (fiber.type.displayName || fiber.type.name);
        if (name) components.push(name);
        const { fileName, lineNumber } = fiber._debugSource ?? {};
        if (fileName) source ??= `${fileName}:${lineNumber}`;
        // React 19 keeps the stack of the JSX call instead: its line is one of the compiled file, so only the file is told.
        source ??= fiber._debugStack?.stack?.split('\n').map((line) => line.match(/https?:\/\/[^/]+(\/[^?:)\s]+)/)?.[1]).find((file) => file && !/node_modules|react/.test(file));
      }
    }
  }
  return { source, components: components.slice(0, 6) };
}

/** The rules that dress the element, with the file of each where the dev server names it. */
function rulesOf(element) {
  const found = [];
  const look = (rules, file) => {
    for (const rule of rules) {
      if (rule.selectorText && !/^[*:]/.test(rule.selectorText)) {
        let fits = false;
        try {
          fits = element.matches(rule.selectorText);
        } catch {}
        if (fits) found.push({ selector: cut(rule.selectorText, 160), ...(file && { file }) });
      } else if (rule.cssRules && !rule.selectorText) look(rule.cssRules, file);
    }
  };
  for (const sheet of document.styleSheets) {
    const file = sheet.ownerNode?.dataset?.viteDevId ?? (sheet.href ? new URL(sheet.href).pathname : undefined);
    try {
      look(sheet.cssRules, file);
    } catch {} // a sheet of another site
  }
  return found.slice(-15);
}
function stylesOf(element) {
  const style = getComputedStyle(element);
  return Object.fromEntries(STYLES.map((name) => [name, style.getPropertyValue(name)]).filter(([, value]) => value && !DULL.has(value) && !/^0px none/.test(value)));
}

const cleanAttributes = (element) => {
  for (const { name } of [...element.attributes]) if (PRIVATE.test(name) || (name === 'value' && element.localName === 'input') || (name === 'content' && PRIVATE.test(element.getAttribute('name') ?? ''))) element.removeAttribute(name);
};
/** The markup without scripts and without anything typed or secret. The copy lives in a dead document: nothing in it loads or runs. */
function htmlOf(element) {
  const copy = document.implementation.createHTMLDocument('').importNode(element, element.querySelectorAll('*').length < 300);
  for (const one of copy.querySelectorAll('script,style,noscript')) one.remove();
  for (const one of [copy, ...copy.querySelectorAll('*')]) cleanAttributes(one);
  return cut(copy.outerHTML, 2000);
}
function attributesOf(element) {
  const copy = element.cloneNode(false);
  cleanAttributes(copy);
  return Object.fromEntries([...copy.attributes].filter(({ name }) => !['class', 'id'].includes(name) && !name.startsWith('data-astro-source')).map(({ name, value }) => [name, cut(value, 200)]));
}
function urlOf() {
  const url = new URL(location.href);
  for (const name of [...url.searchParams.keys()]) if (PRIVATE.test(name) || name === 'code') url.searchParams.set(name, '…');
  return url.href;
}
export const pagePath = () => location.pathname + (/^#!?\//.test(location.hash) ? location.hash : '');

const meets = (a, b) => a.width > 0 && a.left < b.left + b.width && a.left + a.width > b.left && a.top < b.top + b.height && a.top + a.height > b.top;
/** The words a box touches, line by line. */
export function wordsIn(element, rect) {
  const words = [];
  const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    if (!walk.currentNode.data.trim() || walk.currentNode.parentElement.closest('script,style,noscript')) continue;
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    if ([...range.getClientRects()].some((line) => meets(line, rect))) words.push(walk.currentNode.data);
  }
  return words.join(' ');
}
/** The words just before and after a selection: the same word may stand on the page many times. */
export function aroundOf(range, element) {
  const [before, after] = [document.createRange(), document.createRange()];
  before.setStart(element, 0);
  before.setEnd(range.startContainer, range.startOffset);
  after.setStart(range.endContainer, range.endOffset);
  after.setEnd(element, element.childNodes.length);
  // The note keeps the words without the spaces taken with them.
  const [, lead, tail] = range.toString().match(/^(\s*)[^]*?(\s*)$/);
  return { before: (before + lead).replace(/\s+/g, ' ').slice(-80), after: (tail + after).replace(/\s+/g, ' ').slice(0, 80) };
}

/** `rect` in the window; `selection` = { type, text, before, after }. */
export function describe(element, rect, selection) {
  const own = element.getBoundingClientRect();
  const part = (value, whole) => (whole ? Number((value / whole).toFixed(4)) : 0);
  return {
    page: { url: urlOf(), path: pagePath(), title: document.title, language: document.documentElement.lang || undefined, heading: headingOf(element) },
    selection: { ...selection, text: cut(tidy(selection.text), 2000) },
    element: {
      label: labelOf(element), tag: element.localName, id: element.id || undefined, classes: [...element.classList], selector: selectorOf(element), path: pathOf(element),
      ...originOf(element), attributes: attributesOf(element), html: htmlOf(element),
    },
    images: [element, ...element.querySelectorAll('img')].filter((one) => one.localName === 'img' && meets(one.getBoundingClientRect(), rect)).map((one) => one.getAttribute('src')).filter((src) => src && !src.startsWith('data:')).slice(0, 12),
    rules: rulesOf(element),
    styles: stylesOf(element),
    place: {
      x: Math.round(rect.left + scrollX), y: Math.round(rect.top + scrollY), width: Math.round(rect.width), height: Math.round(rect.height),
      // Shares of the element, so that the mark stands right in a window of another size.
      inside: { x: part(rect.left - own.left, own.width), y: part(rect.top - own.top, own.height), width: part(rect.width, own.width), height: part(rect.height, own.height) },
      window: { width: innerWidth, height: innerHeight, ratio: devicePixelRatio },
    },
    browser: navigator.userAgent,
  };
}

/** Where the selected words of a note stand now, or null. */
function findWords(element, { text, before = '' }) {
  const spots = [];
  let whole = '';
  const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const { data } = walk.currentNode;
    for (let i = 0; i < data.length; i++) {
      const letter = /\s/.test(data[i]) ? ' ' : data[i];
      if (letter === ' ' && whole.endsWith(' ')) continue;
      whole += letter;
      spots.push([walk.currentNode, i]);
    }
  }
  const exact = before && whole.indexOf(before + text);
  const at = before && exact >= 0 ? exact + before.length : whole.indexOf(text);
  if (!text || at < 0) return null;
  const range = document.createRange();
  range.setStart(...spots[at]);
  const [node, offset] = spots[at + text.length - 1];
  range.setEnd(node, offset + 1);
  return range.getBoundingClientRect();
}
/** Where a note's place is in the window now, or null when the page has lost it. */
export function placeNow(note) {
  let element = null;
  try {
    element = document.querySelector(note.element.selector);
  } catch {}
  if (!element) return null;
  const words = note.selection?.type === 'text' ? findWords(element, note.selection) : null;
  if (words) return words;
  const own = element.getBoundingClientRect();
  if (!own.width && !own.height) return null;
  const { x = 0, y = 0, width = 1, height = 1 } = note.place?.inside ?? {};
  return new DOMRect(own.left + x * own.width, own.top + y * own.height, width * own.width, height * own.height);
}
