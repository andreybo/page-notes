import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createMiddleware, PATH } from '../src/index.mjs';
import { mayAsk } from '../src/server.mjs';

export const note = {
  id: 'a1', note: 'Make it blue', author: 'Ann',
  page: { url: 'http://localhost/about', path: '/about', title: 'About' },
  selection: { type: 'text', text: 'Hello' },
  element: { label: 'h1.big', selector: 'main > h1', classes: ['big'] },
};

async function site(run) {
  const root = mkdtempSync(join(tmpdir(), 'page-notes-'));
  const opened = [];
  const middleware = createMiddleware({ root, open: async (folder) => opened.push(folder) });
  const server = createServer((req, res) => middleware(req, res, () => res.writeHead(404).end()));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const send = async (body, headers = { Origin: origin }) => {
    const answer = await fetch(origin + PATH + '/notes', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
    return { status: answer.status, ...(await answer.json()) };
  };
  try {
    await run({ root, opened, origin, send, get: async () => (await (await fetch(`${origin}${PATH}/notes`)).json()).notes, file: (name) => join(root, 'page-notes', name) });
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(root, { recursive: true });
  }
}

test('a note is saved, changed and removed in both files', () => site(async ({ send, get, file }) => {
  assert.deepEqual(await get(), []);
  assert.equal(existsSync(file('notes.json')), false, 'reading writes nothing');
  assert.equal((await send({ note })).status, 200);
  const [saved] = await get();
  assert.equal(saved.author, 'Ann');
  assert.ok(saved.createdAt);
  assert.equal(readFileSync(file('.gitignore'), 'utf8'), '*\n');
  assert.match(readFileSync(file('notes.md'), 'utf8'), /> Make it blue/);
  await send({ note: { id: 'a1', note: 'Make it red' } });
  assert.deepEqual(await get(), [{ ...saved, note: 'Make it red' }], 'the place stays');
  assert.match(readFileSync(file('notes.md'), 'utf8'), /> Make it red/);
  assert.deepEqual((await send({ remove: 'a1' })).notes, []);
  assert.doesNotMatch(readFileSync(file('notes.md'), 'utf8'), /Make it/);
}));

test('many notes are removed at once, and only those named', () => site(async ({ send, get }) => {
  for (const id of ['a1', 'b2', 'c3']) await send({ note: { ...note, id } });
  assert.deepEqual((await send({ remove: ['a1', 'c3'] })).notes.map(({ id }) => id), ['b2']);
  assert.equal((await get()).length, 1);
}));

test('the folder is opened, and made when there are no notes yet', () => site(async ({ send, opened, file, root }) => {
  assert.equal((await send({ open: true }, { Origin: 'https://evil.example' })).status, 403);
  assert.deepEqual(opened, []);
  assert.equal((await send({ open: true })).status, 200);
  assert.deepEqual(opened, [join(root, 'page-notes')]);
  assert.ok(existsSync(file('.gitignore')));
}));

test('files are named from the root of the project', () => site(async ({ send, root }) => {
  const { notes } = await send({ note: { ...note, element: { ...note.element, source: join(root, 'src', 'a.vue') }, rules: [{ selector: 'h1', file: `${root.replaceAll('\\', '/')}/src/a.css?inline` }, { selector: 'h2', file: '/b.css' }] } });
  assert.equal(notes[0].element.source, 'src/a.vue');
  assert.deepEqual(notes[0].rules.map((rule) => rule.file), ['src/a.css', '/b.css']);
}));

test('a note taken out of notes.json by hand leaves notes.md too', () => site(async ({ send, get, file }) => {
  await send({ note });
  writeFileSync(file('notes.json'), '{"notes":[]}');
  assert.deepEqual(await get(), []);
  assert.doesNotMatch(readFileSync(file('notes.md'), 'utf8'), /Make it/);
}));

test('a broken file is told about and never written over', () => site(async ({ send, file }) => {
  await send({ note });
  writeFileSync(file('notes.json'), '{"notes": [');
  const error = console.error;
  console.error = () => {};
  try {
    assert.equal((await send({ note: { ...note, id: 'b2' } })).status, 500);
  } finally {
    console.error = error;
  }
  assert.equal(readFileSync(file('notes.json'), 'utf8'), '{"notes": [');
}));

test('what is not a note is refused', () => site(async ({ send, get, origin }) => {
  for (const body of ['', 'x', 'null', {}, { note: null }, { remove: [] }, { remove: [1] }, { open: 'x' }, { note: { ...note, note: ' ' } }, { note: { ...note, author: '' } }, { note: { ...note, page: undefined } }, { note: { id: 'new', note: 'x', author: 'y' } }]) assert.equal((await send(body)).status, 400, JSON.stringify(body));
  assert.equal((await send('x'.repeat(1_100_000))).status, 413);
  assert.deepEqual(await get(), []);
  assert.equal((await fetch(`${origin}/other`)).status, 404);
}));

test('the panel and every file it imports are served', () => site(async ({ origin }) => {
  const seen = new Set();
  const load = async (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    const answer = await fetch(`${origin}${PATH}/${name}`);
    assert.equal(answer.status, 200, name);
    assert.match(answer.headers.get('content-type'), /javascript/);
    for (const [, next] of (await answer.text()).matchAll(/from '\.\/([\w.]+)'/g)) await load(next);
  };
  await load('panel.js');
  assert.equal(seen.size, 5);
}));

test('only pages of this computer may ask', () => site(async ({ send, origin }) => {
  assert.equal((await send({ note }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await send({ note }, {})).status, 403);
  const other = await fetch(`${origin}${PATH}/notes`, { method: 'OPTIONS', headers: { Origin: 'http://localhost:3000', 'Access-Control-Request-Method': 'POST' } });
  assert.equal(other.headers.get('access-control-allow-origin'), 'http://localhost:3000');

  const host = 'localhost:5173';
  assert.ok(mayAsk({ host }));
  assert.ok(mayAsk({ host, origin: 'http://localhost:3000', method: 'POST' }));
  assert.ok(mayAsk({ host: '192.168.1.5:5173', origin: 'http://192.168.1.5:5173', method: 'POST' }));
  assert.ok(mayAsk({ host: 'my.site:80', allowedHosts: ['my.site'] }));
  assert.ok(!mayAsk({ host: 'rebound.example', origin: 'http://rebound.example', method: 'POST' }));
  assert.ok(!mayAsk({ host, origin: 'http://192.168.1.66', method: 'POST' }), 'another computer of the network');
  assert.ok(!mayAsk({ host, origin: 'http://localhost.evil.example', method: 'POST' }));
  assert.ok(!mayAsk({ host, origin: 'null', method: 'POST' }));
}));
