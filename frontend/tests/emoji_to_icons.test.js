import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EMOJI_TO_ICON, ICON_BODIES, get_icon_svg } from '../src/utilidades_utils/nucleo_core/ui_icon_library.js';
import { strip_emoji } from '../src/utilidades_utils/nucleo_core/emoji_to_icons.js';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
const EMOJI = /\p{Extended_Pictographic}\uFE0F?/gu;

function collect(dir, found = new Set()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(full, found);
    else if (/\.(js|vue)$/.test(entry.name)) {
      (fs.readFileSync(full, 'utf8').match(EMOJI) || []).forEach((e) => found.add(e.replace(/\uFE0F/g, '')));
    }
  }
  return found;
}

test('Íconos SVG: todo emoticón del código tiene ícono o punto de semáforo asignado', () => {
  const sin_mapa = [...collect(SRC)].filter((e) => !['©', '®', '™'].includes(e) && !EMOJI_TO_ICON[e]);
  assert.deepEqual(sin_mapa, [], `Emoticones sin ícono: ${sin_mapa.join(' ')}`);
});

test('Íconos SVG: cada ícono referenciado existe en la biblioteca y genera un <svg>', () => {
  Object.values(EMOJI_TO_ICON).filter((v) => !v.startsWith('dot:')).forEach((name) => {
    assert.ok(ICON_BODIES[name], `Falta el ícono ${name}`);
    assert.ok(get_icon_svg(name).startsWith('<svg'), `El ícono ${name} no genera SVG`);
  });
});

test('Íconos SVG: strip_emoji limpia emoticones y conserva © y el texto', () => {
  assert.equal(strip_emoji('⚡ Reglas Nelson').trim(), 'Reglas Nelson');
  assert.equal(strip_emoji('QUAS © 2026'), 'QUAS © 2026');
});
