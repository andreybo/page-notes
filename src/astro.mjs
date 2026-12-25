import { fileURLToPath } from 'node:url';
import { PATH } from './server.mjs';
import vitePlugin from './vite.mjs';

// Astro writes the file and line of every element into the page, and its toolbar takes them out again as it starts:
// they are read before any module runs, and after every page shown by <ClientRouter />.
const KEEP = `{const k=()=>{for(const e of document.querySelectorAll('[data-astro-source-file]'))e.__pageNotesSource=e.dataset.astroSourceFile+':'+e.dataset.astroSourceLoc};document.addEventListener('readystatechange',k);document.addEventListener('astro:after-swap',k)}`;
const LOAD = `{const s=document.createElement('script');s.type='module';s.src='${PATH}/panel.js';document.head.append(s)}`;

/** Only for `astro dev`: a build has neither the panel nor the address. */
export default function pageNotes(options = {}) {
  return {
    name: 'page-notes',
    hooks: {
      'astro:config:setup': ({ command, config, injectScript, updateConfig }) => {
        if (command !== 'dev') return;
        updateConfig({ vite: { plugins: [vitePlugin({ root: fileURLToPath(config.root), ...options, inject: false })] } });
        injectScript('head-inline', KEEP + LOAD);
      },
    },
  };
}
