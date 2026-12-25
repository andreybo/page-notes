<h1 align="center">page-notes</h1>

<p align="center">Leave notes right on your site while it runs on the dev server.<br>They land in your project as Markdown and JSON, ready for you or a coding agent.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/page-notes"><img alt="npm" src="https://img.shields.io/npm/v/page-notes?color=4f46e5"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-4f46e5"></a>
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-4f46e5">
</p>

<p align="center"><img alt="A page with a word marked as note 1 and a small form open under a button: the note says “Bigger, and the same green as the logo”" src="https://raw.githubusercontent.com/andreybo/page-notes/main/docs/screenshot.jpg" width="820"></p>

1. **Select text**, or press **Mark** and click an element or draw a box.
2. **Write** what should change. Your name is asked with the first note; change it in the settings.
3. Go on to the next page. Every note is saved at once in `page-notes/` in your project.

**Notes** lists them all: go to one, delete one or all of them, or open their folder on your computer.
The dash hides everything but one faint emoji in the corner; click it to come back. Pick the emoji and the corner in the settings.
The page icon shows all notes as text, to copy or to export as `notes.md` or `notes.json`.

<p align="center"><img alt="All notes as Markdown over the page, with the buttons Copy, Export .md and Export .json" src="https://raw.githubusercontent.com/andreybo/page-notes/main/docs/preview.jpg" width="820"></p>

## Install

```sh
npm install --save-dev page-notes
```

**Vite** (React, Vue, Svelte, plain HTML…)

```js
// vite.config.js
import pageNotes from 'page-notes/vite';

export default { plugins: [pageNotes()] };
```

**Astro**

```js
// astro.config.mjs
import pageNotes from 'page-notes/astro';

export default { integrations: [pageNotes()] };
```

Both work only on the dev server. Nothing gets into a build.

**Anything else** (Next.js, PHP, Rails, static files…): run it beside your dev server

```sh
npx page-notes
```

and put the script it prints into the pages of your dev site, never into production:

```html
<script type="module" src="http://localhost:4747/__page-notes/panel.js"></script>
```

<details>
<summary>Your own Node server, or a framework on Vite without an index.html (SvelteKit…)</summary>

With Express, Connect or `node:http`:

```js
import { createMiddleware } from 'page-notes';

if (process.env.NODE_ENV !== 'production') app.use(createMiddleware());
```

Put it before anything that reads the body of a request. Then, as with a framework whose pages do not come from
`index.html`, add the script to the pages of the dev site yourself:

```html
<script type="module" src="/__page-notes/panel.js"></script>
```

</details>

**No server at all**: load the panel from a CDN, and the notes stay in the browser until you copy or export them

```html
<script type="module" src="https://unpkg.com/page-notes/src/panel/panel.js"></script>
```

## Files or browser

With a dev server the notes go into the project folder. In the settings you can keep them only in your browser instead.
Switch back, and the notes from the browser are added to the files; the files themselves are never emptied by switching.

## What a note knows

`page-notes/notes.md` (shortened):

```md
## `/`

### Note 1

> Say "ten minutes from a station"

- **From:** `Ann`, 2026-12-25T21:23:01.236Z
- **Selected text:** `easy to reach`
- **In the sentence:** `We list only the paths that are [[easy to reach]] by train or by bus.`
- **Under the heading:** `Quiet trails, close to home`
- **Element:** `p.lead`
- **Classes:** `lead`
- **Selector:** `body > section:nth-of-type(1) > p`
- **Source:** `src/pages/index.astro:12:7`
- **CSS rules:** `.hero p` in `src/styles/site.css`
- **Styles:** `color: rgb(28, 43, 34); font-size: 18px; …`
- **Place:** 105 × 24 px at x 524, y 202 of the page; window 1024 × 768
- **Page:** `http://localhost:4321/`, `Fernway`
```

Also attributes, pictures, the HTML of the element, the browser, and the names of React and Vue components.
The source file is told where the framework's dev mode gives it away (Astro, React, Vue, Svelte).
`notes.json` holds the same as data.

## Give the notes to an agent

> Go through page-notes/notes.md. For each note find the place in the sources and make the change, then remove the note from page-notes/notes.json.

`notes.md` is written from `notes.json`, so only the JSON is ever edited.

## Options

| Option | Default | |
| --- | --- | --- |
| `dir` | `'page-notes'` | Folder of the notes, from the root of the project |
| `allowedHosts` | `[]` | Host names of your dev site other than `localhost`, `*.localhost`, `*.test` and addresses of the local network |

For the command: `--dir`, `--allow-host` and `--port` (4747).

## Good to know

- The folder has a `.gitignore` of its own, so notes stay out of git. Delete that file to share them with your team.
- The panel sends the notes nowhere but to your own dev server. Only pages of your own dev site can read or write notes.
- What is typed into fields is not saved, nor are scripts and attributes that look like tokens. Text that is visible on the page is.
- Places inside an `<iframe>` or a shadow root are noted by the element that holds them.
- The panel speaks English and Russian. Another language is a dozen lines in [`src/panel/words.js`](src/panel/words.js).

## Contributing

page-notes is open source, and issues and pull requests are welcome. There is no build and nothing to install:
clone it and run `npm test`.

[MIT](LICENSE) © Andrew Bro
