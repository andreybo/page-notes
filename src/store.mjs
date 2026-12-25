// The notes on disk: notes.json is the source, notes.md is written from it for people and agents to read.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { change, toMarkdown } from './panel/notes.js';

/** Whole or not at all: a reader never meets half a file. */
function write(file, text) {
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, text);
  renameSync(temporary, file);
}

export function createStore(folder) {
  const [json, markdown] = [join(folder, 'notes.json'), join(folder, 'notes.md')];

  /** Read every time: a person or an agent may have edited the file since. Throws when it is broken, so that it is never written over. */
  function read() {
    if (!existsSync(json)) return [];
    const { notes } = JSON.parse(readFileSync(json, 'utf8').replace(/^\uFEFF/, ''));
    if (!Array.isArray(notes)) throw new Error('"notes" is not a list');
    // Whoever took a note out of notes.json by hand finds it gone from notes.md too.
    const text = toMarkdown(notes);
    if (!existsSync(markdown) || readFileSync(markdown, 'utf8') !== text) write(markdown, text);
    return notes;
  }
  function prepare() {
    if (existsSync(folder)) return;
    mkdirSync(folder, { recursive: true });
    // Notes are private until somebody deletes this file.
    writeFileSync(join(folder, '.gitignore'), '*\n');
  }
  function save(notes) {
    prepare();
    write(json, `${JSON.stringify({ notes }, null, 2)}\n`);
    write(markdown, toMarkdown(notes));
    return notes;
  }
  return { read, prepare, change: (body) => save(change(read(), body)) };
}

/** A change to a note already kept has no place; a new note must say where it stands. */
export function isNote(note, kept) {
  const text = (value, most) => typeof value === 'string' && value.trim() !== '' && value.length <= most;
  if (!note || !text(note.id, 64) || !text(note.note, 20_000)) return false;
  return kept || (text(note.author, 200) && text(note.page?.path, 4000) && text(note.page?.url, 8000) && text(note.element?.selector, 8000) && typeof note.element?.label === 'string' && typeof note.selection?.text === 'string');
}
