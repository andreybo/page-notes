import assert from 'node:assert/strict';
import test from 'node:test';
import { change, code, toMarkdown } from '../src/panel/notes.js';

const note = {
  id: 'a1', note: 'First line\nsecond line', author: 'Ann', createdAt: '2026-12-25T10:00:00.000Z',
  page: { url: 'http://localhost/about', path: '/about', title: 'About', heading: 'Us' },
  selection: { type: 'text', text: 'blue', before: 'the ', after: ' sky' },
  element: { label: 'p.lead', selector: 'main > p', path: 'body > main > p.lead', classes: ['lead', 'text-lg'], source: 'src/pages/about.astro:4:2', attributes: { title: 'x' }, html: '<p class="lead">\n```\n# not a heading\n</p>' },
  rules: [{ selector: '.lead', file: '/src/site.css' }], styles: { color: 'red' },
  place: { x: 1, y: 2, width: 3, height: 4, window: { width: 800, height: 600 } },
};

test('everything about the place is told', () => {
  const text = toMarkdown([note]);
  for (const part of ['## `/about`', '> First line\n> second line', '`Ann`', '`blue`', '`the [[blue]] sky`', '`Us`', '`lead`, `text-lg`', '`main > p`', '`src/pages/about.astro:4:2`', '`.lead` in `/src/site.css`', '`color: red`', '3 × 4 px']) assert.ok(text.includes(part), part);
});

test('the page cannot break out of its code', () => {
  assert.equal(code('a `b` c'), '``a `b` c``');
  assert.equal(code('`x`'), '`` `x` ``');
  assert.equal(code('a\n# b'), '`a # b`');
  assert.match(toMarkdown([note]), /\n````html\n/);
});

test('notes stand under their pages', () => {
  const at = (id, path) => ({ ...note, id, page: { ...note.page, path } });
  const headings = toMarkdown([at('1', '/a'), at('2', '/b'), at('3', '/a')]).match(/^##+ .*/gm);
  assert.deepEqual(headings, ['## `/a`', '### Note 1', '### Note 3', '## `/b`', '### Note 2']);
});

test('a list is changed without touching the old one', () => {
  const list = change([], { note: { id: 'a', note: 'x', author: 'Ann' } });
  assert.ok(list[0].createdAt);
  const changed = change(list, { note: { id: 'a', note: 'y' } });
  assert.deepEqual(changed, [{ ...list[0], note: 'y' }]);
  assert.equal(list[0].note, 'x');
  assert.equal(change([], { note: { id: 'b', createdAt: 'then' } })[0].createdAt, 'then', 'a note moved from a browser keeps its time');
  assert.deepEqual(change(changed, { remove: 'a' }), []);
  assert.deepEqual(change([{ id: 'a' }, { id: 'b' }, { id: 'c' }], { remove: ['a', 'c'] }), [{ id: 'b' }]);
});
