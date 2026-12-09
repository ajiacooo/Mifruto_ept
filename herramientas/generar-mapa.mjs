// Genera js/datos/mapa.js a partir de Natural Earth (paquete world-atlas, 1:110m).
// Uso: npm install && npm run mapa
// Autor: Ajiacooo · Licencia MIT
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as topojson from 'topojson-client';
import { geoNaturalEarth1, geoEquirectangular, geoPath, geoArea } from 'd3-geo';
import pc from 'polygon-clipping';

const require = createRequire(import.meta.url);
const world = require('world-atlas/countries-110m.json');
const ANCHO = 1000;

// Cada territorio: id, nombre en el mapa (\n = salto de línea), continente, valor (1 normal, 2 = doble puntaje),
// países de Natural Earth que lo forman, el punto [lon, lat] del centro y, si hace falta, otro punto para la etiqueta
// (con una línea guía) cuando el territorio es muy pequeño o está apretado.
const TERRITORIOS = [
  ['alaska', 'Alaska', 'na', 1, ['@alaska'], [-152, 64]],
  ['canada', 'Canadá', 'na', 1, ['Canada'], [-102, 58]],
  ['groenlandia', 'Groenlandia', 'na', 1, ['Greenland'], [-41, 74]],
  ['eeuu', 'Estados\nUnidos', 'na', 1, ['@eeuu'], [-99, 39]],
  ['mexico', 'México', 'na', 1, ['Mexico'], [-103, 24.5]],
  ['centroamerica', 'Centro-\namérica', 'na', 2, ['Guatemala', 'Belize', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panama'], [-86.5, 14], [-99, 10.5]],
  ['caribe', 'Caribe', 'na', 2, ['Cuba', 'Haiti', 'Dominican Rep.', 'Jamaica', 'Puerto Rico', 'Bahamas', 'Trinidad and Tobago'], [-76, 21], [-66, 24.5]],
  ['colombia', 'Colombia', 'sa', 1, ['Colombia'], [-73.5, 4]],
  ['venezuela', 'Venezuela y\nGuayanas', 'sa', 1, ['Venezuela', 'Guyana', 'Suriname', '@guayana'], [-62, 6.5], [-50, 11]],
  ['andes', 'Andes\nCentrales', 'sa', 1, ['Ecuador', 'Peru', 'Bolivia'], [-74, -10]],
  ['brasil', 'Brasil', 'sa', 1, ['Brazil'], [-51, -10]],
  ['conosur', 'Cono Sur', 'sa', 1, ['Argentina', 'Chile', 'Uruguay', 'Paraguay', 'Falkland Is.'], [-65, -36]],
  ['escandinavia', 'Escandinavia', 'eu', 1, ['Norway', 'Sweden', 'Finland', 'Denmark', 'Iceland'], [17, 64]],
  ['europaoccidental', 'Europa\nOccidental', 'eu', 1, ['United Kingdom', 'Ireland', '@francia', 'Spain', 'Portugal', 'Belgium', 'Netherlands', 'Luxembourg', 'Switzerland'], [0, 45.5], [-25, 47]],
  ['europacentral', 'Europa\nCentral', 'eu', 1, ['Germany', 'Poland', 'Czechia', 'Austria', 'Slovakia', 'Hungary', 'Slovenia', 'Croatia', 'Italy', 'Bosnia and Herz.', 'Serbia', 'Montenegro', 'Kosovo', 'Albania', 'Macedonia', 'Greece'], [14, 50]],
  ['europaoriental', 'Europa\nOriental', 'eu', 1, ['Estonia', 'Latvia', 'Lithuania', 'Belarus', 'Ukraine', 'Moldova', 'Romania', 'Bulgaria'], [28, 49.5], [37, 43.5]],
  ['nortedeafrica', 'Norte de\nÁfrica', 'af', 1, ['Morocco', 'W. Sahara', 'Algeria', 'Tunisia', 'Libya', 'Egypt'], [12, 26]],
  ['africaoccidental', 'África\nOccidental', 'af', 1, ['Mauritania', 'Mali', 'Niger', 'Senegal', 'Gambia', 'Guinea-Bissau', 'Guinea', 'Sierra Leone', 'Liberia', "Côte d'Ivoire", 'Ghana', 'Togo', 'Benin', 'Burkina Faso', 'Nigeria'], [-3, 14]],
  ['africacentral', 'África\nCentral', 'af', 1, ['Chad', 'Central African Rep.', 'Cameroon', 'Gabon', 'Eq. Guinea', 'Congo', 'Dem. Rep. Congo', 'Angola'], [20, 1]],
  ['africaoriental', 'África\nOriental', 'af', 1, ['Sudan', 'S. Sudan', 'Eritrea', 'Ethiopia', 'Djibouti', 'Somalia', 'Somaliland', 'Kenya', 'Uganda', 'Rwanda', 'Burundi', 'Tanzania'], [37, 5]],
  ['africaaustral', 'África\nAustral', 'af', 1, ['Zambia', 'Malawi', 'Mozambique', 'Zimbabwe', 'Botswana', 'Namibia', 'South Africa', 'Lesotho', 'eSwatini', 'Madagascar'], [25, -21]],
  ['rusia', 'Rusia', 'as', 1, ['@rusia'], [44, 58]],
  ['siberia', 'Siberia', 'as', 1, ['@siberia'], [105, 64]],
  ['mediooriente', 'Medio\nOriente', 'as', 1, ['Turkey', 'Cyprus', 'N. Cyprus', 'Syria', 'Lebanon', 'Israel', 'Palestine', 'Jordan', 'Iraq', 'Iran', 'Saudi Arabia', 'Yemen', 'Oman', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Georgia', 'Armenia', 'Azerbaijan'], [47, 28]],
  ['asiacentral', 'Asia\nCentral', 'as', 1, ['Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan', 'Afghanistan'], [66, 45]],
  ['china', 'China y\nCorea', 'as', 1, ['China', 'Mongolia', 'Taiwan', 'North Korea', 'South Korea'], [103, 35]],
  ['india', 'India', 'as', 1, ['India', 'Pakistan', 'Bangladesh', 'Nepal', 'Bhutan', 'Sri Lanka'], [78, 22]],
  ['sudeste', 'Sudeste\nAsiático', 'as', 1, ['Myanmar', 'Thailand', 'Laos', 'Cambodia', 'Vietnam', 'Malaysia', 'Brunei'], [101, 16]],
  ['japon', 'Japón', 'as', 2, ['Japan'], [138.5, 36.5], [150, 38]],
  ['indonesia', 'Indonesia y\nFilipinas', 'oc', 1, ['Indonesia', 'Timor-Leste', 'Philippines', 'Papua New Guinea', 'Solomon Is.'], [118, -1], [111, -13]],
  ['australia', 'Australia', 'oc', 1, ['Australia'], [134, -25]],
  ['nuevazelanda', 'Nueva\nZelanda', 'oc', 2, ['New Zealand'], [172, -41]],
];

// Vecinos por tierra y por puentes marítimos (los puentes también se dibujan).
const VECINOS = {
  alaska: ['canada', 'siberia'], canada: ['alaska', 'eeuu', 'groenlandia'], groenlandia: ['canada', 'escandinavia'],
  eeuu: ['canada', 'mexico', 'caribe'], mexico: ['eeuu', 'centroamerica', 'caribe'], centroamerica: ['mexico', 'colombia'],
  caribe: ['eeuu', 'mexico', 'venezuela'], colombia: ['centroamerica', 'venezuela', 'andes', 'brasil'],
  venezuela: ['colombia', 'brasil', 'caribe'], andes: ['colombia', 'brasil', 'conosur'],
  brasil: ['colombia', 'venezuela', 'andes', 'conosur', 'africaoccidental'], conosur: ['andes', 'brasil'],
  escandinavia: ['groenlandia', 'rusia', 'europacentral'], europaoccidental: ['europacentral', 'nortedeafrica'],
  europacentral: ['europaoccidental', 'escandinavia', 'europaoriental', 'rusia', 'mediooriente'],
  europaoriental: ['europacentral', 'rusia', 'mediooriente'],
  rusia: ['escandinavia', 'europaoriental', 'europacentral', 'mediooriente', 'asiacentral', 'siberia'],
  siberia: ['rusia', 'asiacentral', 'china', 'japon', 'alaska'],
  mediooriente: ['europacentral', 'europaoriental', 'rusia', 'asiacentral', 'india', 'nortedeafrica', 'africaoriental'],
  asiacentral: ['rusia', 'siberia', 'mediooriente', 'china', 'india'],
  china: ['siberia', 'asiacentral', 'india', 'sudeste', 'japon'], india: ['mediooriente', 'asiacentral', 'china', 'sudeste'],
  sudeste: ['india', 'china', 'indonesia'], japon: ['china', 'siberia'],
  indonesia: ['sudeste', 'australia'], australia: ['indonesia', 'nuevazelanda'], nuevazelanda: ['australia'],
  nortedeafrica: ['europaoccidental', 'mediooriente', 'africaoccidental', 'africacentral', 'africaoriental'],
  africaoccidental: ['nortedeafrica', 'africacentral', 'brasil'],
  africacentral: ['nortedeafrica', 'africaoccidental', 'africaoriental', 'africaaustral'],
  africaoriental: ['nortedeafrica', 'africacentral', 'africaaustral', 'mediooriente'],
  africaaustral: ['africacentral', 'africaoriental'],
};

// Puentes marítimos: [territorio A, territorio B, punto en A, punto en B]
const PUENTES = [
  ['canada', 'groenlandia', [-68, 70], [-52, 68]],
  ['groenlandia', 'escandinavia', [-24, 68], [-18, 65]],
  ['eeuu', 'caribe', [-81, 27], [-79.5, 22.5]],
  ['mexico', 'caribe', [-87.5, 21], [-84, 22]],
  ['caribe', 'venezuela', [-64, 18], [-64, 10.5]],
  ['brasil', 'africaoccidental', [-36, -6], [-16, 13]],
  ['europaoccidental', 'nortedeafrica', [-5.5, 37.5], [-5.5, 34]],
  ['mediooriente', 'africaoriental', [44, 13.5], [42.5, 11.8]],
  ['china', 'japon', [128.8, 35.5], [131.5, 33.8]],
  ['siberia', 'japon', [142.5, 47.5], [142.5, 44]],
  ['indonesia', 'australia', [127, -9], [131, -12.5]],
  ['australia', 'nuevazelanda', [153, -28], [172.5, -35]],
];

const CONTINENTES = { na: 'Norteamérica', sa: 'Sudamérica', eu: 'Europa', af: 'África', as: 'Asia', oc: 'Oceanía' };

// ---------- geometría ----------
const paises = topojson.feature(world, world.objects.countries).features;
const porNombre = Object.fromEntries(paises.map(f => [f.properties.name, f]));
const poligonos = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
const centroLon = poly => { const r = poly[0]; return r.reduce((s, p) => s + p[0], 0) / r.length; };
const centroLat = poly => { const r = poly[0]; return r.reduce((s, p) => s + p[1], 0) / r.length; };
const esAlaska = p => centroLat(p) > 50 && (centroLon(p) < -130 || centroLon(p) > 150);
const rect = (a, b, c, d) => [[[a, b], [c, b], [c, d], [a, d], [a, b]]];

function piezas(nombre) {
  if (nombre === '@alaska') return poligonos(porNombre['United States of America']).filter(esAlaska);
  if (nombre === '@eeuu') return poligonos(porNombre['United States of America']).filter(p => !esAlaska(p)); // incluye Hawái
  if (nombre === '@guayana') return poligonos(porNombre.France).filter(p => centroLon(p) < -40);
  if (nombre === '@francia') return poligonos(porNombre.France).filter(p => centroLon(p) > -10);
  if (nombre === '@rusia') return pc.intersection(poligonos(porNombre.Russia), rect(0, -90, 60, 90));
  if (nombre === '@siberia') return pc.union(pc.intersection(poligonos(porNombre.Russia), rect(60, -90, 180, 90)), pc.intersection(poligonos(porNombre.Russia), rect(-180, -90, -160, 90)));
  const f = porNombre[nombre];
  if (!f) throw new Error('País no encontrado: ' + nombre);
  return poligonos(f);
}
// d3-geo trabaja en la esfera: un polígono con el sentido de giro al revés cubre todo el planeta menos su forma.
// Se corrige cada polígono comparando su área esférica.
const aD3 = mp => mp.map(poly => geoArea({ type: 'Polygon', coordinates: poly }) > 2 * Math.PI ? poly.map(ring => ring.slice().reverse()) : poly);
const feature = mp => ({ type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: mp } });

const usados = new Set();
const terr = TERRITORIOS.map(([id, nombre, k, valor, lista, ancla, etiqueta]) => {
  lista.forEach(n => usados.add(n.startsWith('@') ? (n === '@alaska' || n === '@eeuu' ? 'United States of America' : n === '@rusia' || n === '@siberia' ? 'Russia' : 'France') : n));
  const unido = pc.union(...lista.map(piezas));
  return { id, nombre, k, valor, ancla, etiqueta: etiqueta || ancla, guia: !!etiqueta, geo: feature(aD3(unido)) };
});

const sobrantes = paises.filter(f => !usados.has(f.properties.name) && !['Antarctica', 'Fr. S. Antarctic Lands'].includes(f.properties.name));
console.log('Tierra sin territorio (solo decorativa):', sobrantes.map(f => f.properties.name).join(', '));

const proy = geoNaturalEarth1().rotate([-11, 0]);
const todo = { type: 'FeatureCollection', features: terr.map(t => t.geo) };
proy.fitWidth(ANCHO - 20, todo);
const ruta = geoPath(proy).digits(1);
const [[x0, y0], [x1, y1]] = ruta.bounds(todo);
proy.translate([proy.translate()[0] - x0 + 10, proy.translate()[1] - y0 + 10]);
const ALTO = Math.ceil(y1 - y0 + 20);
const r1 = n => Math.round(n * 10) / 10;
const P = ll => proy(ll).map(r1);

const decorativa = ruta({ type: 'FeatureCollection', features: sobrantes });
const territorios = terr.map(t => ({ id: t.id, nombre: t.nombre, continente: t.k, valor: t.valor, vecinos: VECINOS[t.id], d: ruta(t.geo), ancla: P(t.ancla), etiqueta: P(t.etiqueta), guia: t.guia }));

// Comprobaciones: vecindades simétricas y mapa conectado.
for (const [a, vs] of Object.entries(VECINOS)) for (const b of vs) if (!VECINOS[b]?.includes(a)) throw new Error(`Vecindad no simétrica: ${a} → ${b}`);
const visto = new Set(['colombia']); const cola = ['colombia'];
while (cola.length) for (const v of VECINOS[cola.shift()]) if (!visto.has(v)) { visto.add(v); cola.push(v); }
if (visto.size !== territorios.length) throw new Error('El mapa no está conectado');

const puentes = PUENTES.map(([a, b, p, q]) => ({ a, b, p: P(p), q: P(q) }));
// Alaska–Siberia cruza el borde del mapa: se dibuja como dos tramos hacia los bordes.
puentes.push({ a: 'alaska', b: 'siberia', borde: true, p: P([-168.5, 65.5]), q: P([-171, 66]) });

// Siluetas de continente para el ícono de la tarjeta de pregunta (48×48).
const siluetas = {};
for (const k of Object.keys(CONTINENTES)) {
  const mp = aD3(pc.union(...TERRITORIOS.filter(t => t[2] === k).flatMap(t => t[4].map(piezas))));
  const f = feature(mp);
  const pr = geoEquirectangular().rotate([k === 'as' || k === 'oc' ? -120 : 0, 0]).fitSize([48, 48], f);
  siluetas[k] = geoPath(pr).digits(1)(f);
}

const salida = `// Generado por herramientas/generar-mapa.mjs a partir de Natural Earth (dominio público). No editar a mano.
// Autor: Ajiacooo
window.MAPA = ${JSON.stringify({ ancho: ANCHO, alto: ALTO, continentes: CONTINENTES, territorios, puentes, decorativa, siluetas })};
`;
writeFileSync(new URL('../js/datos/mapa.js', import.meta.url), salida);
console.log(`mapa.js: ${territorios.length} territorios, ${ANCHO}×${ALTO}, ${(salida.length / 1024).toFixed(0)} KB`);
