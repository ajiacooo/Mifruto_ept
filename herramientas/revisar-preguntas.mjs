// Revisa que la respuesta correcta no sea sistemáticamente la más larga ni la más corta.
// Uso: npm run revisar
// Autor: Ajiacooo · Licencia MIT
import { readFileSync } from 'node:fs';

const window = {};
new Function('window', readFileSync(new URL('../js/datos/preguntas.js', import.meta.url), 'utf8'))(window);

// Con 4 opciones, al azar la correcta sería la más larga cerca de 1 de cada 4 veces.
// Si casi nunca lo es, también se vuelve pista («la más larga nunca es»), por eso hay mínimo.
const LIMITE = 0.25, MINIMO = 0.1;
let problemas = 0;
for (const banco of window.BANCOS) {
  const larga = [], corta = [];
  for (const q of banco.preguntas) {
    const L = q.r.length, otras = q.x.map(x => x.length);
    if (L > Math.max(...otras)) larga.push(q);
    if (L < Math.min(...otras)) corta.push(q);
  }
  const n = banco.preguntas.length, pl = larga.length / n, pc = corta.length / n;
  const ok = pl <= LIMITE && pc <= LIMITE && pl >= MINIMO;
  if (!ok) problemas++;
  console.log(`${ok ? '✔' : '✘'} ${banco.nombre}: ${n} preguntas · correcta más larga ${Math.round(pl * 100)} % · más corta ${Math.round(pc * 100)} %`);
  if (pl < MINIMO) console.log(`    · la correcta casi nunca es la más larga: alarga algunas (mínimo ${MINIMO * 100} %)`);
  if (!ok) [...(pl > LIMITE ? larga : []), ...(pc > LIMITE ? corta : [])].forEach(q => console.log('    · ' + q.p));
}
process.exitCode = problemas ? 1 : 0;
