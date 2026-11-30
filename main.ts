// Tide of Treasure: the hand-in program for make.fun's best pirate game bounty
// (Node 22, standard library only). The game is this directory's game/ folder: plain static
// files a desktop browser loads offline (game/index.html and its ES modules, no library and no
// network request). This program copies game/ and screenshots/ from beside this file to /output
// and writes /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/
// or 48 MiB of game files, in all, or a path under game/ over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listRefusals(out));
  process.exitCode = 1;
}

/** A short list of what buildDossier would refuse, for a local run to read before submitting. */
function listRefusals(dir) {
  const found = [];
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > 4) found.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`screenshots/${name}: bad name`);
    }
  } catch {
    found.push('screenshots/ cannot be read');
  }
  try {
    const gameDir = join(dir, 'game');
    let entries = 0;
    let bytes = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop();
      for (const e of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true })) {
        entries += 1;
        const p = rel === '' ? e.name : `${rel}/${e.name}`;
        if (e.isDirectory()) stack.push(p);
        else if (e.isFile()) bytes += lstatSync(join(gameDir, p)).size;
        else found.push(`game/${p} is not a plain file`);
        if (Buffer.byteLength(p) > 1000) found.push(`game/${p}: path over 1000 bytes`);
      }
    }
    if (entries > 993) found.push(`game/ has ${entries} entries (max 993)`);
    if (bytes > 50331648) found.push(`game/ is ${bytes} bytes (max 50331648)`);
    if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');
  } catch {
    found.push('game/ cannot be read');
  }
  return found.length > 0 ? found.map((f) => `  ${f}`).join('\n') : '  (no local refusal found; see buildDossier’s own message above)';
}
