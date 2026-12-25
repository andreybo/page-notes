import assert from 'node:assert/strict';
import test from 'node:test';
import astro from '../src/astro.mjs';
import vite from '../src/vite.mjs';

test('Vite: only the dev server, and saving a note does not reload the page', () => {
  const plugin = vite();
  assert.equal(plugin.apply, 'serve');
  assert.match(plugin.config({ root: '/site' }).server.watch.ignored[0], /\/site\/page-notes\/\*\*$/);
  assert.equal(plugin.config({ server: { watch: null } }), undefined);
  assert.equal(plugin.transformIndexHtml.handler()[0].attrs.src, '/__page-notes/panel.js');
});

test('Astro: only the dev server', () => {
  for (const [command, times] of [['dev', 1], ['build', 0], ['preview', 0], ['sync', 0]]) {
    let calls = 0;
    astro().hooks['astro:config:setup']({ command, config: { root: new URL('file:///C:/site/') }, updateConfig: () => {}, injectScript: () => calls++ });
    assert.equal(calls, times, command);
  }
});
