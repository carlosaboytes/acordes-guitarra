// Prueba del motor: node prueba.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const m = { exports: {} };
new Function('module', html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1])(m);
const C = m.exports, TUN = [40, 45, 50, 55, 59, 64];

// Búsqueda
const casos = { C: 'C', cm: 'Cm', CM7: 'Cmaj7', cm7: 'Cm7', 'do menor': 'Cm', 'Do#m7': 'C#m7', solm: 'Gm', la7: 'A7', sib: 'Bb', bb: 'Bb', 'fa sostenido menor': 'F#m',
  'mi bemol 7': 'Eb7', 'Do mayor': 'C', 'Do séptima mayor': 'Cmaj7', 'do mayor 7': 'Cmaj7', 'la menor séptima': 'Am7', Fadd9: 'Fadd9', 'D/F#': 'D/F#', 're/fa#': 'D/F#', 'C6/9': 'C6/9', 'C△7': 'Cmaj7',
  'B°': 'Bdim', 'Bø': 'Bm7b5', 'C-7': 'Cm7', 'E7#9': 'E7#9', 'C+': 'Caug', Gsus: 'Gsus4', 'Cm(maj7)': 'Cm(maj7)', CmM7: 'Cm(maj7)', 'Am(add9)': 'Am(add9)', Dmin7: 'Dm7', 'si disminuido': 'Bdim',
  'si semidisminuido': 'Bm7b5', Simaj7: 'Bmaj7', 'F♯m': 'F#m', Dosus4: 'Csus4', 'C6/9/E': 'C6/9/E', re: 'D', mi: 'E', Ddim7: 'Ddim7' };
let mal = 0;
for (const [q, e] of Object.entries(casos)) { const h = C.parse(q).hit, r = h && C.plain(h); if (r !== e) { mal++; console.log('BÚSQUEDA', q, '->', r, 'esperado', e); } }
if (C.parse('xyz').hit || C.parse('hola').hit) { mal++; console.log('xyz/hola no debería dar resultado'); }

// Cada posición de cada acorde: notas correctas, bajo correcto, tocable
let total = 0, min = [1e9], max = [0], lento = 0;
for (const r of ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) for (const q of C.Q) {
  const c = { root: C.parse(r).hit.root, q, bass: null }, t0 = performance.now(), v = C.voicings(c);
  lento = Math.max(lento, performance.now() - t0); total += v.length;
  if (v.length < min[0]) min = [v.length, C.plain(c)]; if (v.length > max[0]) max = [v.length, C.plain(c)];
  const rt = C.parse(C.plain(c)).hit; if (C.plain(rt) !== C.plain(c)) { mal++; console.log('No se reencuentra', C.plain(c), C.plain(rt)); }
  const ok = new Set(q.tones.map(t => (c.root.pc + t.iv) % 12)), req = q.tones.filter(t => !t.opt).map(t => (c.root.pc + t.iv) % 12);
  for (const x of v) {
    const p = x.f.flatMap((f, i) => f < 0 ? [] : [(TUN[i] + f) % 12]), fr = x.f.filter(f => f > 0);
    assert(p.every(n => ok.has(n)) && req.every(n => p.includes(n)), C.plain(c) + x.str);
    assert(x.inv === (p[0] !== c.root.pc)); assert(x.n <= 4 && (!fr.length || Math.max(...fr) - Math.min(...fr) <= 3));
    x.tones.forEach((t, i) => t && assert.strictEqual(t.n.pc, (TUN[i] + x.f[i]) % 12));
  }
}
console.log({ acordes: 12 * C.Q.length, total, min, max, msMax: Math.round(lento), mal });
for (const n of ['C', 'G', 'D', 'A', 'E', 'F', 'Am', 'Em', 'Dm', 'Bm', 'B7', 'E7', 'Cm7', 'Bb', 'F#m', 'Gm7', 'Fm7b5', 'C9', 'G13', 'Ab', 'C6', 'E5', 'D/F#', 'C/G', 'C/B', 'Am/G', 'G/B', 'E7#9', 'C11', 'Cdim7']) {
  const v = C.voicings(C.parse(n).hit); console.log(n.padEnd(6), String(v.length).padStart(3), v.slice(0, 7).map(x => x.str + '(' + x.fing.join('') + ')').join(' '));
}
process.exit(mal ? 1 : 0);
