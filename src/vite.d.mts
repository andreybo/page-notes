import type { Options } from './index.mjs';
/** Vite plugin. `inject: false` leaves the script tag to you (frameworks that do not use index.html). */
export default function pageNotes(options?: Options & { inject?: boolean }): any;
