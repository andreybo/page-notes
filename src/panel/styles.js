// The panel's own styles: plain CSS in the manner of Tailwind (zinc and indigo, rounded cards), in px because `rem`
// is measured by the page's <html>.
export default `
:host { all: initial; }
.root {
  --card: #fff; --ink: #18181b; --soft: #71717a; --line: #e4e4e7; --hover: #f4f4f5; --field: #fff; --main: #4f46e5; --main-hover: #6366f1; --red: #dc2626; --accent: #4f46e5;
  font: 400 14px/20px ui-sans-serif, system-ui, sans-serif; color: var(--ink); color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  .root { --card: #18181b; --ink: #f4f4f5; --soft: #a1a1aa; --line: #3f3f46; --hover: #27272a; --field: #09090b; --red: #f87171; --accent: #a5b4fc; }
}
*, ::before, ::after { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid var(--line); }
[hidden] { display: none !important; }
button, input, select, textarea { font: inherit; color: inherit; background: none; border-radius: 8px; }
button { cursor: pointer; }
a { color: inherit; text-decoration: none; }
:focus { outline: none; }
:focus-visible { box-shadow: 0 0 0 2px var(--main-hover); }

.card { background: var(--card); border-width: 1px; border-radius: 12px; box-shadow: 0 20px 25px -5px #0002, 0 8px 10px -6px #0002; }
.button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 36px; padding: 0 12px; font-weight: 500; white-space: nowrap; }
.button:hover { background: var(--hover); }
.button.main, .button[aria-pressed=true] { color: #fff; background: var(--main); }
.button.main:hover { background: var(--main-hover); }
.button.red { margin-left: auto; color: var(--red); }
.soft { color: var(--soft); }
.row { display: flex; gap: 4px; margin-top: 12px; }
input, select { margin-top: 8px; }
input, select, textarea { display: block; width: 100%; padding: 8px; background: var(--field); border-width: 1px; }
select { height: 38px; }
textarea { height: 96px; resize: vertical; }

.bar { position: fixed; right: 16px; bottom: 16px; display: flex; align-items: center; gap: 4px; padding: 6px; }
a.button { color: inherit; border-radius: 8px; }
.icon { width: 36px; padding: 0; color: var(--soft); }
.icon:hover { color: var(--ink); }
.icon svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.5; }
.bar .count { min-width: 20px; padding: 0 6px; font-size: 12px; text-align: center; background: var(--line); border-radius: 10px; }

.cover { position: fixed; inset: 0; cursor: crosshair; touch-action: none; }
.outline { position: fixed; pointer-events: none; background: #6366f11a; border: 2px solid var(--main-hover); border-radius: 4px; }
.label { position: fixed; max-width: 320px; padding: 2px 6px; overflow: hidden; font: 12px/16px ui-monospace, monospace; color: #fff; white-space: nowrap; text-overflow: ellipsis; pointer-events: none; background: var(--main); border-radius: 4px; }
.mark { position: absolute; pointer-events: none; background: #6366f11a; border: 2px solid #6366f1cc; border-radius: 4px; }
.mark button { position: absolute; top: -12px; left: -12px; min-width: 24px; height: 24px; padding: 0 6px; font-size: 12px; font-weight: 600; color: #fff; pointer-events: auto; background: var(--main); border-radius: 12px; }
.pick { position: absolute; width: max-content; box-shadow: 0 10px 15px -3px #0003; }

.form { position: absolute; width: 320px; padding: 12px; }
.form .element { overflow: hidden; font: 12px/16px ui-monospace, monospace; color: var(--accent); white-space: nowrap; text-overflow: ellipsis; }
.form .quote { display: -webkit-box; margin: 4px 0 8px; overflow: hidden; font-size: 12px; line-height: 16px; color: var(--soft); -webkit-box-orient: vertical; -webkit-line-clamp: 2; }

.list, .toast { position: fixed; right: 16px; bottom: 76px; width: 384px; max-width: calc(100vw - 32px); }
.toast { padding: 16px; }
.list { max-height: 60vh; padding: 8px; overflow-y: auto; }
.list h2 { padding: 8px 8px 4px; font: 12px/16px ui-monospace, monospace; color: var(--soft); overflow-wrap: anywhere; }
.list a { display: block; padding: 6px 8px; overflow-wrap: anywhere; border-radius: 8px; }
.list .item { display: flex; align-items: flex-start; }
.list .item a { flex: 1; min-width: 0; }
.list a:hover { background: var(--hover); }
.list p, .list label { padding: 8px; }
.list label { display: block; }
.list .choice { display: flex; align-items: center; gap: 8px; padding: 4px 8px; }
.list input[type=radio] { width: 16px; height: 16px; margin: 0; accent-color: var(--main); }
.pair { display: flex; align-items: flex-end; }
.pair label { flex: 1; min-width: 0; }
.preview { width: 720px; }
.preview textarea { height: calc(60vh - 72px); font: 12px/18px ui-monospace, monospace; resize: none; }
.preview .row { flex-wrap: wrap; margin-top: 8px; }
.list .button { display: inline-flex; padding: 0 12px; }
.list .row { padding: 0 8px 8px; }
.list .item .icon { flex: none; width: 32px; height: 32px; padding: 0; }
.list .foot { position: sticky; bottom: -8px; margin: 8px -8px -8px; padding: 8px; background: var(--card); border-top-width: 1px; }
.preview .row { padding: 0; }

.dot { position: fixed; right: 16px; bottom: 16px; display: none; width: 40px; height: 40px; font-size: 24px; line-height: 40px; text-align: center; opacity: .5; }
.dot:hover, .dot:focus-visible { opacity: 1; }
.away > * { display: none !important; }
.away > .dot { display: block !important; }
.left > :is(.bar, .dot, .list, .toast) { right: auto; left: 16px; }
.top > :is(.bar, .dot) { top: 16px; bottom: auto; }
.top > :is(.list, .toast) { top: 76px; bottom: auto; }
@media (prefers-reduced-motion: no-preference) {
  .card { animation: pop .12s ease-out; }
  @keyframes pop { from { opacity: 0; transform: translateY(4px); } }
}
`;
