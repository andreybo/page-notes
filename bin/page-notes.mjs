#!/usr/bin/env node
// A small server of its own for sites that no plugin covers (Next.js, PHP, Rails, plain HTML…).
import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { PATH, createMiddleware } from '../src/server.mjs';

const HELP = `page-notes: notes on the pages of your dev site

  npx page-notes [--port 4747] [--dir page-notes] [--allow-host name]

Then put the script it prints into the pages of your dev site.`;

let options;
try {
  ({ values: options } = parseArgs({
    options: {
      port: { type: 'string', default: '4747' },
      dir: { type: 'string', default: 'page-notes' },
      'allow-host': { type: 'string', multiple: true, default: [] },
      help: { type: 'boolean', short: 'h' },
    },
  }));
} catch (error) {
  console.error(`${error.message}\n\n${HELP}`);
  process.exit(1);
}
if (options.help) {
  console.log(HELP);
  process.exit(0);
}
const server = createServer(createMiddleware({ dir: options.dir, allowedHosts: options['allow-host'] }));
server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${options.port} is taken. Try --port ${Number(options.port) + 1}` : error.message);
  process.exit(1);
});
server.listen(Number(options.port), '127.0.0.1', () => {
  console.log(`Notes are saved in ${options.dir}/notes.md and ${options.dir}/notes.json

Put this into the pages of your dev site (never into production):

  <script type="module" src="http://localhost:${server.address().port}${PATH}/panel.js"></script>
`);
});
