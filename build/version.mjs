// node build/version.mjs 6.3: writes the version into index.html, at the top left and behind the address of every file of the game.
// Browsers keep files for ten minutes. With a new address they always load the new one, and old and new files never get mixed.
import fs from 'node:fs';
const v = process.argv[2], home = new URL('..', import.meta.url), at = new URL('index.html', home); if (!/^\d+\.\d+$/.test(v || '')) throw new Error('version?');
const map = { three: './vendor/three.module.min.js' }; for (const f of fs.readdirSync(new URL('js', home)).sort()) if (f.endsWith('.js') && f !== 'main.js') map[`./js/${f}`] = `./js/${f}?v=${v}`;
let t = fs.readFileSync(at, 'utf8'); const put = (r, n) => { if (!r.test(t)) throw new Error('not found: ' + r); t = t.replace(r, n); };
// all files are asked for at once, not one after the other as they mention each other
put(/<script type="importmap">.*?<\/script>(\n<link rel="modulepreload"[^\n]*)*/s, `<script type="importmap">${JSON.stringify({ imports: map })}</script>\n` + [...Object.values(map), `./js/main.js?v=${v}`].map((f) => `<link rel="modulepreload" href="${f}">`).join('\n')); put(/href="style\.css[^"]*"/, `href="style.css?v=${v}"`); put(/src="js\/main\.js[^"]*"/, `src="js/main.js?v=${v}"`); put(/<div id="version">[^<]*</, `<div id="version">v${v}<`);
fs.writeFileSync(at, t);
