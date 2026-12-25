// The address of the notes, as a middleware for any Node server (Vite, Connect, Express, node:http):
//   GET  /__page-notes/panel.js   the panel, with the files beside it that it imports
//   GET  /__page-notes/notes      all notes
//   POST /__page-notes/notes      { note } to save one | { remove: id or [ids] } | { open: true } to show their folder
// It writes into the project, and what it writes may be read by an agent. So it answers only pages of this computer:
// a site open in another tab, or a name that was made to point at this address, gets 403.
import { readFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { resolve } from 'node:path';
import { openFolder } from './open.mjs';
import { createStore, isNote } from './store.mjs';

export const PATH = '/__page-notes';
const FILES = ['panel.js', 'describe.js', 'notes.js', 'styles.js', 'words.js'];
const MAX_BYTES = 1_000_000;

const nameOf = (host) => {
  try {
    return new URL(`http://${host}`).hostname.replace(/^\[|\]$/g, '').toLowerCase();
  } catch {
    return '';
  }
};
const isLoopback = (name) => name === 'localhost' || name === '::1' || /\.(localhost|test)$/.test(name) || (isIP(name) === 4 && name.startsWith('127.'));
/** A phone on the same network opens the dev server by the computer's address. A name can be pointed anywhere, a number cannot. */
const isPrivate = (name) => (isIP(name) === 4 && /^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(name)) || (isIP(name) === 6 && /^(f[cd]|fe[89ab])/.test(name));

export function mayAsk({ host = '', origin, method = 'GET', allowedHosts = [] }) {
  const own = nameOf(host);
  if (!isLoopback(own) && !isPrivate(own) && !allowedHosts.includes(own)) return false;
  // Browsers leave Origin out only where a page reads its own address.
  if (!origin) return method === 'GET';
  let from;
  try {
    from = new URL(origin);
  } catch {
    return false;
  }
  const name = nameOf(from.host);
  return from.host === host || isLoopback(name) || allowedHosts.includes(name);
}

/** Did the request come from the computer the server runs on? By its network address too, both ends are then the same. */
const isHere = ({ remoteAddress = '', localAddress }) => remoteAddress === localAddress || isLoopback(remoteAddress.replace(/^::ffff:/, ''));

/** `open` is there for the tests. */
export function createMiddleware({ root = process.cwd(), dir = 'page-notes', allowedHosts = [], open = openFolder } = {}) {
  const folder = resolve(root, dir);
  const store = createStore(folder);
  const base = `${resolve(root).replaceAll('\\', '/')}/`.toLowerCase();
  /** Dev servers name files by their whole path: from the root of the project it is shorter and the same for everybody. */
  const fromRoot = (file) => {
    const path = String(file).replaceAll('\\', '/');
    return path.toLowerCase().startsWith(base) ? path.slice(base.length) : path;
  };
  function shorten(note) {
    if (note.element?.source) note.element.source = fromRoot(note.element.source);
    if (Array.isArray(note.rules)) for (const rule of note.rules) if (rule?.file) rule.file = fromRoot(rule.file).split('?')[0];
    return note;
  }

  return async function pageNotes(req, res, next) {
    const path = (req.originalUrl ?? req.url ?? '/').split('?')[0];
    const file = FILES.find((name) => path === `${PATH}/${name}`);
    if (!file && path !== `${PATH}/notes`) return next ? next() : void res.writeHead(404).end();
    const { host, origin } = req.headers;
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    const answer = (status, body, type = 'application/json') => {
      res.writeHead(status, { ...headers, 'Content-Type': `${type}; charset=utf-8` });
      res.end(typeof body === 'string' ? body : JSON.stringify(body));
    };
    const method = req.method === 'OPTIONS' ? req.headers['access-control-request-method'] : req.method;
    if (!mayAsk({ host, origin, method, allowedHosts })) return answer(403, { error: 'Not a page of this computer. See "allowedHosts" in the README.' });
    if (origin) headers['Access-Control-Allow-Origin'] = origin;
    if (req.method === 'OPTIONS') {
      Object.assign(headers, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Private-Network': 'true' });
      return answer(200, '');
    }
    try {
      if (file) return answer(200, readFileSync(new URL(`./panel/${file}`, import.meta.url), 'utf8'), 'text/javascript');
      const tell = (notes) => answer(200, { notes });
      if (req.method === 'GET') return tell(store.read());
      if (req.method !== 'POST') return answer(405, { error: 'Method not allowed' });
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size <= MAX_BYTES) chunks.push(chunk);
      }
      // Only now: an answer in the middle of the body closes the connection, and the page may never see it.
      if (size > MAX_BYTES) return answer(413, { error: 'Too large' });
      let sent = null;
      try {
        sent = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {}
      if (sent?.open === true) {
        // A phone would only make a window pop up on a computer somewhere else.
        if (!isHere(req.socket)) return answer(403, { error: 'The folder is on another computer.' });
        store.prepare();
        await open(folder);
        return answer(200, {});
      }
      const gone = [sent?.remove].flat();
      if (gone.length && gone.every((id) => id && typeof id === 'string')) return tell(store.change({ remove: gone }));
      if (!isNote(sent?.note, store.read().some((note) => note.id === sent?.note?.id))) return answer(400, { error: 'Not a note' });
      return tell(store.change({ note: shorten(sent.note) }));
    } catch (error) {
      console.error(`[page-notes] ${folder}: ${error.message}`);
      return answer(500, { error: `${dir}: ${error.message}` });
    }
  };
}
