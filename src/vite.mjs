import { resolve } from 'node:path';
import { PATH, createMiddleware } from './server.mjs';

/** Only for `vite dev`: a build has neither the panel nor the address. */
export default function pageNotes({ inject = true, ...options } = {}) {
  const { dir = 'page-notes' } = options;
  let root = process.cwd();
  return {
    name: 'page-notes',
    apply: 'serve',
    // The notes are not part of the site: saving one must not reload the page.
    config(config) {
      if (config.server?.watch === null) return;
      const folder = resolve(options.root ?? config.root ?? root, dir).replaceAll('\\', '/');
      return { server: { watch: { ignored: [`${folder}/**`] } } };
    },
    configResolved(config) {
      root = options.root ?? config.root;
    },
    configureServer(server) {
      server.middlewares.use(createMiddleware({ ...options, root }));
    },
    transformIndexHtml: {
      order: 'post',
      handler: () => (inject ? [{ tag: 'script', attrs: { type: 'module', src: `${PATH}/panel.js` }, injectTo: 'body' }] : []),
    },
  };
}
