import type { IncomingMessage, ServerResponse } from 'node:http';

export interface Options {
  /** Folder of the notes, from the root of the project. Default: "page-notes". */
  dir?: string;
  /** Root of the project. Default: the root of the dev server, or the current folder. */
  root?: string;
  /** Host names of the dev site other than localhost, *.localhost, *.test and addresses of the local network. */
  allowedHosts?: string[];
}

export const PATH: '/__page-notes';
/** A middleware for any Node server: Express, Connect, node:http. */
export function createMiddleware(options?: Options): (req: IncomingMessage, res: ServerResponse, next?: (error?: unknown) => void) => Promise<void>;
