// Conquista el Conocimiento
// Autor: Ajiacooo · Licencia MIT
// Juego de trivia por equipos sobre un mapamundi. Sin dependencias: abre index.html y juega.
(() => {
  'use strict';

  const M = window.MAPA;
  const BANCOS = window.BANCOS;

  const PALETA = [
    { nombre: 'Rojo', color: '#ef3b4f' }, { nombre: 'Azul', color: '#2f6fed' }, { nombre: 'Verde', color: '#1fb866' },
    { nombre: 'Naranja', color: '#ff8a1f' }, { nombre: 'Morado', color: '#8b5cf6' }, { nombre: 'Rosa', color: '#ec4899' },
    { nombre: 'Turquesa', color: '#14b8a6' }, { nombre: 'Café', color: '#a16207' },
  ];
  const ACCESORIOS = [
    { id: 'ninguno', nombre: 'Ninguno' }, { id: 'corona', nombre: 'Corona' }, { id: 'vikingo', nombre: 'Casco vikingo' },
    { id: 'vueltiao', nombre: 'Sombrero vueltiao' }, { id: 'explorador', nombre: 'Explorador' }, { id: 'bicornio', nombre: 'Bicornio' },
    { id: 'laurel', nombre: 'Laurel' }, { id: 'gafas', nombre: 'Gafas' },
  ];
  // Perfiles por defecto: también colorean el mapa de fondo de los menús.
  const EQUIPOS = [0, 1, 2].map(i => ({ nombre: 'Equipo ' + PALETA[i].nombre, color: PALETA[i].color, accesorio: 'ninguno' }));
  const AYUDAS = [
    { id: 'pista', nombre: 'Pista', que: 'Una frase que orienta, pero no te da la respuesta.' },
    { id: 'mitad', nombre: '50/50', que: 'Quita dos respuestas incorrectas.' },
    { id: 'voto', nombre: 'Votación', que: 'Muestra qué votó el público. Ojo: el público también se equivoca.' },
    { id: 'tiempo', nombre: '+15 s', que: 'Suma 15 segundos al reloj de la pregunta.' },
  ];
  const icono = id => `<svg class="ico" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const DEF = { minutos: 3, segundos: 25, acierto: 100, costoAyuda: 30, fallo: 25, falloAyuda: 50, ayudas: 3, bancos: BANCOS.map(b => b.id), sonido: true, narrador: true, leerPreguntas: false };
  const INTERRUPTORES = [['sonido', 'Efectos de sonido'], ['narrador', 'Voz del narrador'], ['leerPreguntas', 'El narrador lee cada pregunta']];
  const CAMPOS = [
    ['minutos', 'Minutos de partida', 1, 30], ['segundos', 'Segundos por pregunta', 5, 120],
    ['acierto', 'Puntos por acierto', 10, 1000], ['costoAyuda', 'Puntos que resta cada ayuda', 0, 1000],
    ['fallo', 'Puntos que quita un fallo', 0, 1000], ['falloAyuda', 'Puntos que quita un fallo con ayuda', 0, 1000],
    ['ayudas', 'Usos de cada ayuda', 0, 20],
  ];
  const TERR = Object.fromEntries(M.territorios.map(t => [t.id, t]));

  // ---------- utilidades ----------
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const leer = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  const barajar = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plural = (n, s, p) => (n === 1 ? s : p);
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const pts = v => (v < 0 ? '−' + Math.abs(v) : String(v));
  const nombreLimpio = t => t.nombre.replace(/-?\n/g, m => (m.startsWith('-') ? '' : ' '));

  let cfg = Object.assign({}, DEF, leer('cec-ajustes', {}));
  // Perfiles guardados: si falta algo o un color se repite, se completa con los valores por defecto.
  function normalizarPerfiles(lista) {
    const usados = new Set();
    return EQUIPOS.map((d, i) => {
      const p = Object.assign({}, d, (Array.isArray(lista) && lista[i]) || {});
      if (!PALETA.some(c => c.color === p.color) || usados.has(p.color)) p.color = PALETA.find(c => !usados.has(c.color)).color;
      if (!ACCESORIOS.some(a => a.id === p.accesorio)) p.accesorio = 'ninguno';
      p.nombre = String(p.nombre || '').trim().slice(0, 20) || d.nombre;
      usados.add(p.color);
      return p;
    });
  }
  let perfiles = normalizarPerfiles(leer('cec-perfiles', null));
  let S = null;            // estado de la partida
  let nElegido = 3;        // número de conquistadores
  let ticker = null;
  let ctxAudio = null;

  // ---------- sonido ----------
  function sonar(tipo) {
    if (!cfg.sonido) return;
    try {
      ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
      const notas = { bien: [523, 659, 784], mal: [233, 175], tic: [880], fin: [523, 659, 784, 1047], ayuda: [660, 520] }[tipo];
      notas.forEach((f, i) => {
        const o = ctxAudio.createOscillator(), g = ctxAudio.createGain(), t = ctxAudio.currentTime + i * 0.12;
        o.type = tipo === 'mal' ? 'sawtooth' : 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g).connect(ctxAudio.destination);
        o.start(t); o.stop(t + 0.22);
      });
    } catch (e) { /* el navegador no permite audio */ }
  }

  // ---------- narrador (voz del navegador, sin internet ni instalación) ----------
  const voz = { elegida: null };
  function elegirVoz() {
    try {
      const vs = window.speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang));
      const orden = ['es-CO', 'es-MX', 'es-US', 'es-419', 'es-ES'];
      const puntaje = v => (/natural|online|google/i.test(v.name) ? 10 : 0) + (5 - Math.max(0, orden.indexOf(v.lang) === -1 ? 5 : orden.indexOf(v.lang)));
      voz.elegida = vs.sort((a, b) => puntaje(b) - puntaje(a))[0] || null;
    } catch (e) { voz.elegida = null; }
  }
  if ('speechSynthesis' in window) { elegirVoz(); window.speechSynthesis.onvoiceschanged = elegirVoz; }
  const alAzar = lista => lista[Math.floor(Math.random() * lista.length)];
  function narrar(texto, { cola = false } = {}) {
    if (!cfg.narrador || !('speechSynthesis' in window) || !texto) return;
    try {
      if (!cola) window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = voz.elegida ? voz.elegida.lang : 'es-ES';
      if (voz.elegida) u.voice = voz.elegida;
      u.rate = 0.95; u.pitch = 0.8;
      window.speechSynthesis.speak(u);
    } catch (e) { /* el navegador no tiene voces */ }
  }
  const callar = () => { try { window.speechSynthesis.cancel(); } catch (e) { /* nada */ } };

  // ---------- caritas (como en el boceto) ----------
  const ACC_SVG = {
    ninguno: '',
    corona: '<path d="M13 9 L15 -9 L23 1 L30 -13 L37 1 L45 -9 L47 9 Z" fill="#ffd21f"/><circle cx="30" cy="2" r="2.6" fill="#ef3b4f" stroke="none"/><circle cx="20" cy="4" r="2" fill="#2f6fed" stroke="none"/><circle cx="40" cy="4" r="2" fill="#1fb866" stroke="none"/>',
    vikingo: '<path d="M10 9 Q11 -11 15 -14 Q13 -3 18 2 Z" fill="#f4ecd8"/><path d="M50 9 Q49 -11 45 -14 Q47 -3 42 2 Z" fill="#f4ecd8"/><path d="M8 14 Q30 -18 52 14 Z" fill="#a9b4c9"/><rect x="6" y="10" width="48" height="7" rx="3.5" fill="#6b7896"/>',
    vueltiao: '<ellipse cx="30" cy="9" rx="31" ry="6.5" fill="#f4ecd8"/><ellipse cx="30" cy="9" rx="23" ry="4.4" fill="none" stroke-width="1.6"/><path d="M17 9 Q17 -11 30 -12 Q43 -11 43 9 Z" fill="#f4ecd8"/><path d="M17.5 3 H42.5 M18 -3 H42 M20 -8 H40" stroke-width="1.6" fill="none"/>',
    explorador: '<ellipse cx="30" cy="10" rx="30" ry="5.5" fill="#d6b97a"/><path d="M10 10 Q11 -14 30 -14 Q49 -14 50 10 Z" fill="#e8cf96"/><path d="M11 4 H49" stroke-width="3" fill="none" stroke="#8a6a2e"/>',
    bicornio: '<path d="M0 11 Q30 -30 60 11 Q30 1 0 11 Z" fill="#1f2937"/><circle cx="30" cy="-3" r="4.5" fill="#ffd21f"/>',
    laurel: [-160, -140, -120, -100, -80, -60, -40, -20].map(a => { const r = a * Math.PI / 180, x = 30 + 29 * Math.cos(r), y = 30 + 29 * Math.sin(r); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.5" ry="3" fill="#3f9e4d" stroke-width="1.5" transform="rotate(${(a + 90 + (a < -90 ? -25 : 25)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join(''),
    gafas: '<circle cx="22.5" cy="22" r="7.5" fill="rgba(255,255,255,.35)"/><circle cx="37.5" cy="22" r="7.5" fill="rgba(255,255,255,.35)"/>',
  };
  function carita(color, animo = 'feliz', acc = 'ninguno') {
    const boca = {
      feliz: '<path d="M18 37 Q30 47 42 37" fill="none"/>',
      muyfeliz: '<path d="M16 34 Q30 54 44 34 Z" fill="#0b1f4d"/>',
      triste: '<path d="M19 45 Q30 35 41 45" fill="none"/>',
      pensando: '<path d="M21 41 L39 39" fill="none"/>',
    }[animo] || '';
    return `<svg viewBox="-4 -16 68 78" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="${color}" stroke="#0b1f4d" stroke-width="3"/>`
      + `<rect x="20" y="16" width="5" height="11" rx="2.5" fill="#0b1f4d"/><rect x="35" y="16" width="5" height="11" rx="2.5" fill="#0b1f4d"/>`
      + `<g stroke="#0b1f4d" stroke-width="3.5" stroke-linecap="round">${boca}</g>`
      + `<g stroke="#0b1f4d" stroke-width="2.4" stroke-linejoin="round">${ACC_SVG[acc] || ''}</g></svg>`;
  }

  // ---------- mapa ----------
  function curva(p, q) {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1];
    const k = 0.22;
    return `M${p[0]},${p[1]} Q${(mx - dy * k).toFixed(1)},${(my + dx * k).toFixed(1)} ${q[0]},${q[1]}`;
  }
  function dibujarMapa() {
    const svg = $('mapa');
    svg.setAttribute('viewBox', `0 0 ${M.ancho} ${M.alto}`);
    const cx = M.ancho / 2, cy = M.alto / 2;
    const anillos = [0.3, 0.6, 0.9].map(r => `<circle cx="${cx}" cy="${cy}" r="${(r * M.ancho / 2).toFixed(0)}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1.5"/>`).join('')
      + `<line x1="${cx}" y1="0" x2="${cx}" y2="${M.alto}" stroke="rgba(255,255,255,.05)"/><line x1="0" y1="${cy}" x2="${M.ancho}" y2="${cy}" stroke="rgba(255,255,255,.05)"/>`;
    const puentes = M.puentes.map(b => b.borde
      ? `<path class="puente" d="M${b.p[0]},${b.p[1]} L0,${b.p[1] - 6}"/><path class="puente" d="M${b.q[0]},${b.q[1]} L${M.ancho},${b.q[1] - 6}"/>`
      : `<path class="puente" d="${curva(b.p, b.q)}"/>`).join('');
    const terrs = M.territorios.map(t => `<g class="terr" id="t-${t.id}" data-id="${t.id}" aria-label="${esc(nombreLimpio(t))}"><path d="${t.d}"/></g>`).join('');
    const etiquetas = M.territorios.map(t => {
      const lineas = t.nombre.split('\n'), [x, y] = t.etiqueta, y0 = y - (lineas.length - 1) * 5.5 + 3.5;
      const guia = t.guia ? `<line class="guia" x1="${t.ancla[0]}" y1="${t.ancla[1]}" x2="${x}" y2="${y}"/>` : '';
      const txt = lineas.map((l, i) => `<text class="etq" x="${x}" y="${(y0 + i * 11).toFixed(1)}">${esc(l)}</text>`).join('');
      const doble = t.valor > 1 ? `<g class="doble"><circle cx="${x}" cy="${(y0 - 15).toFixed(1)}" r="8"/><text x="${x}" y="${(y0 - 12).toFixed(1)}">×${t.valor}</text></g>` : '';
      return guia + txt + doble;
    }).join('');
    svg.innerHTML = anillos + `<path d="${M.decorativa}" fill="#3a4f87"/>` + puentes + terrs + etiquetas;
    const ro = new ResizeObserver(() => svg.classList.toggle('sin-etq', svg.clientWidth < 600));
    ro.observe(svg);

    const fondo = $('fondo');
    fondo.setAttribute('viewBox', `0 0 ${M.ancho} ${M.alto}`);
    // En el fondo de los menús, una partida a medio jugar.
    const pose = { colombia: 0, venezuela: 0, andes: 0, brasil: 0, europaoccidental: 1, europacentral: 1, nortedeafrica: 1, africaoccidental: 1, china: 2, india: 2, sudeste: 2, japon: 2 };
    fondo.innerHTML = M.territorios.map(t => `<path d="${t.d}" fill="${pose[t.id] != null ? EQUIPOS[pose[t.id]].color : '#e9eef8'}" stroke="#0b1f4d" stroke-width=".8"/>`).join('');
  }

  // ---------- reglas ----------
  function objetivos(e) {
    const ids = M.territorios.map(t => t.id);
    const propios = ids.filter(id => S.duenos[id] === e);
    const libres = ids.filter(id => S.duenos[id] == null);
    const ajenos = ids.filter(id => S.duenos[id] !== e);
    if (!propios.length) return new Set(libres.length ? libres : ajenos);
    const set = new Set();
    propios.forEach(id => TERR[id].vecinos.forEach(v => { if (S.duenos[v] !== e) set.add(v); }));
    if (set.size) return set;
    return new Set(libres.length ? libres : ajenos);
  }
  const cuenta = e => Object.values(S.duenos).filter(d => d === e).length;
  const totalAyudas = eq => AYUDAS.reduce((s, a) => s + eq.usadas[a.id], 0);
  const ganancia = (n, valor) => Math.max(10, cfg.acierto - cfg.costoAyuda * n) * valor;
  const perdida = n => (n ? cfg.falloAyuda : cfg.fallo);

  // Preguntas ya vistas: se recuerdan entre partidas en este navegador, para no repetir
  // ninguna hasta que salgan todas las de los bancos elegidos.
  let vistas = new Set(leer('cec-vistas', []));
  const poolActual = () => {
    const pool = BANCOS.filter(b => cfg.bancos.includes(b.id)).flatMap(b => b.preguntas);
    return pool.length ? pool : BANCOS.flatMap(b => b.preguntas);
  };
  function mazoNuevo() {
    const pool = poolActual();
    const nuevas = pool.filter(q => !vistas.has(q.p));
    if (nuevas.length >= 15) return barajar(nuevas);
    // Quedan pocas sin salir: se juegan primero (pop toma del final) y después vuelve a empezar el ciclo.
    vistas.clear();
    guardar('cec-vistas', []);
    return barajar(pool.filter(q => !nuevas.includes(q))).concat(barajar(nuevas.slice()));
  }
  function marcarVista(q) {
    vistas.add(q.p);
    guardar('cec-vistas', [...vistas]);
  }

  function nuevaPartida(n) {
    S = {
      n,
      equipos: perfiles.slice(0, n).map(e => ({ ...e, puntos: 0, animo: 'feliz', ayudas: Object.fromEntries(AYUDAS.map(a => [a.id, cfg.ayudas])), usadas: Object.fromEntries(AYUDAS.map(a => [a.id, 0])) })),
      duenos: {}, turno: 0, resta: cfg.minutos * 60, pausa: false, fase: 'mapa', mazo: mazoNuevo(), actual: null, finPendiente: false,
    };
    S.equipos[0].animo = 'pensando';
    narrar(`Crónica de la conquista. Corre el año dos mil veintiséis y ${n === 2 ? 'dos' : 'tres'} conquistadores se disputan el mundo: ${S.equipos.map(e => e.nombre).join(', ').replace(/, ([^,]*)$/, ' y $1')}. ¡Que comience la conquista! Abre la partida ${S.equipos[0].nombre}.`);
    mostrar('juego');
    pintar();
    clearInterval(ticker);
    ticker = setInterval(tic, 250);
  }

  function tic() {
    if (!S || S.pausa || S.fase === 'fin') return;
    if (S.fase === 'mapa' || S.fase === 'pregunta') {
      const antes = S.resta;
      S.resta = Math.max(0, S.resta - 0.25);
      if (antes > 30 && S.resta <= 30) narrar('¡Quedan treinta segundos de conquista!', { cola: true });
      if (antes > 0 && S.resta === 0) {
        if (S.fase === 'mapa') { terminar(); return; }
        S.finPendiente = true;
        narrar('¡El tiempo de la conquista se agotó! Esta será la última batalla.', { cola: true });
        $('estado').innerHTML = '<b>¡Se acabó el tiempo!</b> Terminen esta pregunta.';
      }
      pintarReloj();
    }
    if (S.fase === 'pregunta' && !S.actual.res && cfg.segundos) {
      const a = S.actual, antes = Math.ceil(a.t);
      a.t = Math.max(0, a.t - 0.25);
      if (Math.ceil(a.t) < antes && a.t <= 5 && a.t > 0) sonar('tic');
      pintarBarraPregunta();
      if (a.t <= 0) responder(-1);
    }
  }

  function elegir(id) {
    if (!S || S.fase !== 'mapa' || S.pausa) return;
    if (!objetivos(S.turno).has(id)) {
      $('estado').innerHTML = `${esc(nombreLimpio(TERR[id]))} no está a tu alcance. Elige uno de los territorios resaltados.`;
      return;
    }
    if (!S.mazo.length) S.mazo = mazoNuevo();
    const q = S.mazo.pop();
    marcarVista(q);
    const opciones = barajar([{ txt: q.r, ok: true }, ...q.x.map(txt => ({ txt, ok: false }))]);
    S.actual = { terr: id, q, opciones, usadas: [], fuera: [], votos: null, t: cfg.segundos, res: null };
    S.fase = 'pregunta';
    const eq = S.equipos[S.turno], dueno = S.duenos[id], lugar = nombreLimpio(TERR[id]);
    const entrada = dueno != null && dueno !== S.turno
      ? `¡${eq.nombre} declara la guerra a ${S.equipos[dueno].nombre} por ${lugar}!`
      : alAzar([`${eq.nombre} marcha hacia ${lugar}.`, `Las tropas de ${eq.nombre} avanzan sobre ${lugar}.`, `${eq.nombre} pone sus ojos en ${lugar}.`]);
    narrar(entrada + (cfg.leerPreguntas ? ' ' + q.p : ''));
    pintar();
  }

  function usarAyuda(id) {
    const a = S && S.actual, eq = S && S.equipos[S.turno];
    if (!a || a.res || S.pausa || eq.ayudas[id] < 1 || a.usadas.includes(id)) return;
    const visibles = a.opciones.map((o, i) => i).filter(i => !a.fuera.includes(i));
    if (id === 'pista' && !a.q.pista) return;
    if (id === 'mitad') {
      const malas = barajar(visibles.filter(i => !a.opciones[i].ok));
      if (malas.length < 2) return;
      a.fuera = a.fuera.concat(malas.slice(0, Math.min(2, malas.length - 1)));
      if (a.votos) a.votos = votar(a);
    }
    if (id === 'voto') a.votos = votar(a);
    if (id === 'tiempo') { if (!cfg.segundos) return; a.t += 15; }
    eq.ayudas[id]--; eq.usadas[id]++; a.usadas.push(id);
    sonar('ayuda');
    narrar(alAzar([`${eq.nombre} pide ayuda. Los cronistas toman nota.`, 'Ayuda solicitada. La historia lo recordará.', `${eq.nombre} consulta a sus consejeros.`]));
    pintarCarta();
  }

  // Votación simulada: el público suele acertar, pero no siempre (igual que la IA).
  function votar(a) {
    const vis = a.opciones.map((o, i) => i).filter(i => !a.fuera.includes(i));
    const peso = {};
    vis.forEach(i => { peso[i] = a.opciones[i].ok ? 35 + Math.random() * 40 : Math.random() * 25; });
    if (Math.random() < 0.25) { const malas = vis.filter(i => !a.opciones[i].ok); if (malas.length) peso[malas[Math.floor(Math.random() * malas.length)]] += 30 + Math.random() * 30; }
    const tot = vis.reduce((s, i) => s + peso[i], 0), pct = {};
    let suma = 0;
    vis.forEach(i => { pct[i] = Math.round(peso[i] / tot * 100); suma += pct[i]; });
    const mayor = vis.reduce((m, i) => (pct[i] > pct[m] ? i : m), vis[0]);
    pct[mayor] += 100 - suma;
    return pct;
  }

  function responder(i) {
    const a = S && S.actual;
    if (!a || a.res || (S.pausa && i >= 0)) return;
    const eq = S.equipos[S.turno], n = a.usadas.length, valor = TERR[a.terr].valor;
    const ok = i >= 0 && a.opciones[i].ok;
    if (ok) {
      const g = ganancia(n, valor), prev = S.duenos[a.terr];
      eq.puntos += g; S.duenos[a.terr] = S.turno; eq.animo = 'muyfeliz';
      a.res = { i, ok, g, prev: prev == null ? null : prev };
      sonar('bien');
      const lugar = nombreLimpio(TERR[a.terr]);
      narrar(prev != null && prev !== S.turno
        ? `¡${eq.nombre} le arrebata ${lugar} a ${S.equipos[prev].nombre}!`
        : alAzar([`¡Victoria! ${lugar} cae en manos de ${eq.nombre}.`, `¡${lugar} ya ondea la bandera de ${eq.nombre}!`, `¡Conquista lograda! ${eq.nombre} se queda con ${lugar}.`]));
    } else {
      const l = perdida(n);
      eq.puntos -= l; eq.animo = 'triste';
      a.res = { i, ok, l };
      sonar('mal');
      narrar(i < 0 ? `Las tropas de ${eq.nombre} dudaron y el tiempo se les escapó.`
        : alAzar([`Derrota. Las tropas de ${eq.nombre} se retiran.`, `¡Retirada! ${eq.nombre} no logra avanzar.`, `La batalla se pierde para ${eq.nombre}.`]));
    }
    S.fase = 'resultado';
    pintar();
  }

  function continuar() {
    if (!S || S.fase !== 'resultado') return;
    if (S.finPendiente || S.resta <= 0) { terminar(); return; }
    S.turno = (S.turno + 1) % S.n;
    S.equipos[S.turno].animo = 'pensando';
    S.actual = null; S.fase = 'mapa';
    narrar(alAzar([`Turno de ${S.equipos[S.turno].nombre}.`, `${S.equipos[S.turno].nombre}, el mundo espera tu jugada.`, `Es el momento de ${S.equipos[S.turno].nombre}.`]));
    pintar();
  }

  function terminar() {
    clearInterval(ticker);
    S.fase = 'fin'; S.actual = null;
    $('capaPregunta').hidden = true;
    sonar('fin');
    const rk = ranking();
    narrar(`¡Se acabó el tiempo! La conquista ha terminado. En el primer lugar, ${rk[0].e.nombre}, con ${rk[0].e.puntos} puntos.`);
    pintarPodio();
    mostrar('podio');
  }

  // ---------- dibujo del juego ----------
  function pintar() {
    pintarMapa(); pintarEquipos(); pintarBarra(); pintarReloj(); pintarCarta();
  }
  function pintarMapa() {
    const ok = S.fase === 'mapa' ? objetivos(S.turno) : new Set();
    M.territorios.forEach(t => {
      const g = $('t-' + t.id), d = S.duenos[t.id];
      g.classList.toggle('de', d != null);
      g.style.setProperty('--c', d != null ? S.equipos[d].color : '');
      const es = ok.has(t.id);
      g.classList.toggle('ok', es);
      g.classList.toggle('elegido', !!(S.actual && S.actual.terr === t.id));
      if (es) { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); } else { g.removeAttribute('tabindex'); g.removeAttribute('role'); }
    });
  }
  function pintarEquipos() {
    const box = $('equipos');
    box.style.setProperty('--n', S.n);
    box.innerHTML = S.equipos.map((e, i) => `<div class="eq${i === S.turno && S.fase !== 'fin' ? ' activo' : ''}" style="--c:${e.color}">
      ${carita(e.color, e.animo, e.accesorio)}<span class="j">J${i + 1} · ${esc(e.nombre)}</span>
      <span class="p">${pts(e.puntos)}<small>puntos</small></span>
      <span class="t">${cuenta(i)} ${plural(cuenta(i), 'territorio', 'territorios')}</span></div>`).join('');
  }
  function pintarBarra() {
    const e = S.equipos[S.turno];
    $('turno').innerHTML = `<i style="--c:${e.color}"></i>Turno de ${esc(e.nombre)}`;
    $('btnPausa').textContent = S.pausa ? 'Seguir' : 'Pausa';
    $('btnSonido').textContent = 'Sonido: ' + (cfg.sonido ? 'sí' : 'no');
    $('btnNarrador').textContent = 'Narrador: ' + (cfg.narrador ? 'sí' : 'no');
    if (S.pausa) $('estado').innerHTML = '<b>Juego en pausa.</b>';
    else if (S.fase === 'mapa') $('estado').innerHTML = cuenta(S.turno)
      ? `<b>${esc(e.nombre)}</b>: expande tu imperio. Elige un territorio resaltado.`
      : `<b>${esc(e.nombre)}</b>: elige dónde empezar tu imperio.`;
  }
  function pintarReloj() {
    const r = $('reloj');
    r.textContent = mmss(S.resta);
    r.classList.toggle('poco', S.resta <= 20 && S.resta > 0);
  }
  function pintarBarraPregunta() {
    const a = S.actual, b = $('barraT');
    if (!b || !cfg.segundos) return;
    b.firstElementChild.style.width = Math.min(100, a.t / cfg.segundos * 100) + '%';
    b.classList.toggle('poco', a.t <= 5);
    $('segs').textContent = Math.ceil(a.t) + ' s';
  }

  function pintarCarta() {
    const capa = $('capaPregunta'), c = $('carta');
    if (!S || !S.actual || S.fase === 'fin') { capa.hidden = true; return; }
    capa.hidden = false;
    const a = S.actual, eq = S.equipos[S.turno], t = TERR[a.terr], r = a.res, n = a.usadas.length;
    const dueno = r ? null : S.duenos[a.terr];
    const ataque = dueno != null && dueno !== S.turno ? ` · atacas a ${esc(S.equipos[dueno].nombre)}` : '';
    const letras = 'abcd';
    const opts = a.opciones.map((o, i) => {
      let cl = 'opt';
      if (a.fuera.includes(i)) cl += ' fuera';
      if (r) { if (o.ok) cl += ' bien'; else if (i === r.i) cl += ' malo'; }
      const voto = a.votos && a.votos[i] != null ? `<span class="voto"><span><b style="width:${a.votos[i]}%"></b></span>${a.votos[i]} %</span>` : '';
      return `<button class="${cl}" data-accion="responder" data-i="${i}" ${r || a.fuera.includes(i) ? 'disabled' : ''}><span class="l">${letras[i]}</span><span>${esc(o.txt)}</span>${voto}</button>`;
    }).join('');
    let html = `<div class="cab"><span class="chip" style="--c:${eq.color}"><i></i>${esc(eq.nombre)}</span>
      <span class="lugar"><svg viewBox="0 0 48 48"><path d="${M.siluetas[t.continente]}"/></svg><span>${esc(M.continentes[t.continente])}<br><small>${esc(nombreLimpio(t))}${t.valor > 1 ? ' · vale ×' + t.valor : ''}${ataque}</small></span></span>
      ${!r && cfg.segundos ? `<span class="seg" id="segs">${Math.ceil(a.t)} s</span>` : '<span></span>'}</div>
      ${!r && cfg.segundos ? `<div class="barra-t" id="barraT"><div style="width:${Math.min(100, a.t / cfg.segundos * 100)}%"></div></div>` : '<div style="height:12px"></div>'}
      <p class="preg">${esc(a.q.p)}</p><div class="opts">${opts}</div>`;
    if (!r) {
      const visibles = a.opciones.length - a.fuera.length;
      const btn = (id, nombre, extraOff) => `<button class="ayuda${a.usadas.includes(id) ? ' usada' : ''}" data-accion="ayuda" data-id="${id}" ${extraOff || a.usadas.includes(id) || eq.ayudas[id] < 1 || S.pausa ? 'disabled' : ''}>${icono(id)}<span>${nombre} <b>(${eq.ayudas[id]})</b><small>cuesta ${cfg.costoAyuda} pts</small></span></button>`;
      html += `<div class="ayudas">${btn('pista', 'Pista', !a.q.pista)}${btn('mitad', '50/50', visibles < 3)}${btn('voto', 'Votación')}${cfg.segundos ? btn('tiempo', '+15 s') : ''}</div>`;
      if (a.usadas.includes('pista')) html += `<div class="pista">${esc(a.q.pista)}</div>`;
      if (a.votos) html += `<p class="trato">El público votó. Ojo: la mayoría también puede equivocarse.</p>`;
      const g = ganancia(n, t.valor), l = perdida(n);
      html += `<p class="trato">Si aciertas ganas <b>+${g} pts</b>${n ? '' : ` (con una ayuda solo +${ganancia(1, t.valor)})`}. Si fallas pierdes <b>${l} pts</b>${n ? ' por usar ayuda' : ` (con ayuda, ${cfg.falloAyuda})`}.</p>`;
      if (S.pausa) html += `<p class="trato"><b>Juego en pausa.</b></p>`;
      html += `<div class="fila"><button class="btn mini claro" data-accion="pausa">${S.pausa ? 'Seguir' : 'Pausa'}</button></div>`;
    } else {
      const correcta = a.opciones.find(o => o.ok).txt;
      if (r.ok) {
        const robo = r.prev != null && r.prev !== S.turno ? ` Se lo quitaste a ${esc(S.equipos[r.prev].nombre)}.` : '';
        html += `<p class="veredicto si">¡Territorio conquistado!</p><p><span class="cifra">+${r.g} pts</span> ${n ? `(usaste ${n} ${plural(n, 'ayuda', 'ayudas')})` : 'sin ayudas'}. ${esc(nombreLimpio(t))} ahora es de ${esc(eq.nombre)}.${robo}</p>`;
      } else {
        html += `<p class="veredicto no">${r.i < 0 ? '¡Se acabó el tiempo!' : 'Respuesta incorrecta'}</p><p><span class="cifra">−${r.l} pts</span> ${n ? 'por fallar usando ayuda' : ''}. La respuesta era: <b>${esc(correcta)}</b>.</p>`;
      }
      if (a.q.dato) html += `<p class="dato">${esc(a.q.dato)}</p>`;
      html += `<div class="fila"><button class="btn" data-accion="continuar">${S.finPendiente || S.resta <= 0 ? 'Ver resultados' : 'Continuar'}</button></div>`;
    }
    c.innerHTML = html;
    const foco = c.querySelector(r ? '[data-accion=continuar]' : '.opt:not(:disabled)');
    if (foco) foco.focus({ preventScroll: true });
  }

  // ---------- final ----------
  function ranking() {
    return S.equipos.map((e, i) => ({ e, i, terr: cuenta(i) })).sort((a, b) => b.e.puntos - a.e.puntos || b.terr - a.terr);
  }
  function pintarPodio() {
    const rk = ranking(), alturas = [170, 120, 85];
    const orden = S.n === 3 ? [1, 0, 2] : [1, 0];
    $('podioCaja').innerHTML = orden.map(p => {
      const x = rk[p];
      return `<div class="escalon" style="--c:${x.e.color}">${carita(x.e.color, p === 0 ? 'muyfeliz' : 'feliz', x.e.accesorio)}
        <span class="n">${esc(x.e.nombre)}</span><span class="pts">${pts(x.e.puntos)} pts · ${x.terr} ${plural(x.terr, 'territorio', 'territorios')}</span>
        <div class="bloque" style="height:${alturas[p]}px">${p + 1}</div></div>`;
    }).join('');
  }
  function pintarApoyos() {
    const lista = S.equipos.map((e, i) => ({ e, i, tot: totalAyudas(e) })).sort((a, b) => b.tot - a.tot);
    $('listaApoyos').innerHTML = lista.map((x, k) => `<li><span class="pos">${k + 1}.</span>${carita(x.e.color, x.tot ? 'pensando' : 'feliz', x.e.accesorio)}
      <span><span class="nom">${esc(x.e.nombre)}</span><span class="det">${AYUDAS.map(a => `${a.nombre} ${x.e.usadas[a.id]}`).join(' · ')}</span></span>
      <span class="cant">${x.tot} ${plural(x.tot, 'ayuda', 'ayudas')}</span></li>`).join('');
  }
  function pintarFelicidades() {
    const tots = S.equipos.map(totalAyudas), min = Math.min(...tots);
    const ganadores = S.equipos.filter((e, i) => tots[i] === min);
    const todos = ganadores.length === S.n;
    $('carasGanador').innerHTML = ganadores.map(e => carita(e.color, 'muyfeliz', e.accesorio)).join('');
    $('felicidadesTxt').textContent = todos ? '¡Felicidades a todos!' : `¡Felicidades ${ganadores.map(e => e.nombre).join(' y ')}!`;
    $('felicidadesSub').textContent = min === 0
      ? (todos ? 'Nadie usó ayudas: todo salió de sus propias cabezas.' : '¡No usaron ni una sola ayuda!')
      : (todos ? 'Usaron la misma cantidad de ayudas. ¿La próxima, con menos?' : '¡Fueron los que menos ayuda usaron!');
    const nombres = ganadores.map(e => e.nombre).join(' y ');
    narrar(todos ? `¡Felicidades a todos! ${min === 0 ? 'Nadie usó ayudas.' : 'Usaron las mismas ayudas.'} Su mente, y no la máquina, conquistó el mundo.`
      : `¡Felicidades, ${nombres}! Fueron quienes menos ayuda usaron. Su mente, y no la máquina, conquistó el mundo.`);
    const colores = S.equipos.map(e => e.color).concat('#ffd21f', '#ffffff');
    $('confeti').innerHTML = Array.from({ length: 70 }, () => {
      const x = (Math.random() * 100).toFixed(1), w = 6 + Math.random() * 8, d = (3 + Math.random() * 4).toFixed(1), r = (-Math.random() * 6).toFixed(1);
      return `<rect x="${x}%" y="0" width="${w.toFixed(0)}" height="${(w * 0.5).toFixed(0)}" fill="${colores[Math.floor(Math.random() * colores.length)]}" style="--d:${d}s;--r:${r}s;transform-box:fill-box;transform-origin:center"/>`;
    }).join('');
    sonar('fin');
  }

  // ---------- perfiles de los conquistadores ----------
  function pintarPerfiles() {
    const n = nElegido, enUso = i => perfiles.slice(0, n).filter((p, k) => k !== i).map(p => p.color);
    $('perfilesCaja').style.setProperty('--n', n);
    $('perfilesCaja').innerHTML = perfiles.slice(0, n).map((p, i) => `<div class="perfil" style="--c:${p.color}">
      <div class="perfil-cara">${carita(p.color, 'muyfeliz', p.accesorio)}<span>J${i + 1}</span></div>
      <label>Nombre<input type="text" id="pf-nombre-${i}" data-i="${i}" maxlength="20" value="${esc(p.nombre)}" autocomplete="off"></label>
      <div class="grupo"><span>Color</span><div class="muestras">${PALETA.map(c => `<button class="muestra${c.color === p.color ? ' sel' : ''}" data-accion="pf-color" data-i="${i}" data-c="${c.color}" style="background:${c.color}" aria-label="${c.nombre}" aria-pressed="${c.color === p.color}" ${enUso(i).includes(c.color) ? 'disabled' : ''}></button>`).join('')}</div></div>
      <div class="grupo"><span>Accesorio</span><div class="accesorios">${ACCESORIOS.map(a => `<button class="acc${a.id === p.accesorio ? ' sel' : ''}" data-accion="pf-acc" data-i="${i}" data-a="${a.id}" aria-pressed="${a.id === p.accesorio}" title="${a.nombre}">${carita(p.color, 'feliz', a.id)}<small>${a.nombre}</small></button>`).join('')}</div></div>
    </div>`).join('');
  }
  function guardarPerfiles() {
    perfiles = normalizarPerfiles(perfiles);
    guardar('cec-perfiles', perfiles);
  }
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.id && t.id.startsWith('pf-nombre-')) perfiles[+t.dataset.i].nombre = t.value;
  });

  // ---------- pantallas y ajustes ----------
  function mostrar(id) {
    document.querySelectorAll('.pantalla').forEach(p => { p.hidden = p.id !== id; });
    document.body.classList.toggle('jugando', id === 'juego');
    const s = document.querySelector('.mar');
    s.style.display = id === 'juego' ? 'none' : '';
    window.scrollTo(0, 0);
  }
  // Lista para marcar: el botón de empezar se habilita cuando todo está marcado.
  function textosInstrucciones() {
    const min = `${cfg.minutos} ${plural(cfg.minutos, 'minuto', 'minutos')}`;
    return {
      reglas: [
        'En cada turno elegimos un territorio resaltado en amarillo. Después del primero, solo podemos avanzar a territorios vecinos.',
        `Si acertamos sin ayuda ganamos ${cfg.acierto} puntos y el territorio. Los marcados ×2 valen el doble.`,
        `Si fallamos, perdemos ${cfg.fallo} puntos.`,
        `Tenemos ${min} para toda la partida${cfg.segundos ? ` y ${cfg.segundos} segundos por pregunta` : ''}.`,
      ],
      precio: `Si aciertan usando ayuda, ganan ${cfg.costoAyuda} puntos menos por cada una: ${ganancia(1, 1)} en vez de ${cfg.acierto}. Si fallan usando ayuda, pierden ${cfg.falloAyuda} en vez de ${cfg.fallo}.`,
      cierre: 'Entendimos que cada ayuda nos cuesta puntos.',
      min,
    };
  }
  function pintarInstrucciones() {
    const t = textosInstrucciones();
    const casilla = (id, txt) => `<label class="check"><input type="checkbox" id="${id}"><span>${esc(txt)}</span></label>`;
    $('minutosTxt').textContent = t.min;
    $('checklist').innerHTML = t.reglas.map((r, i) => casilla('ck-' + i, r)).join('');
    $('precioAyudas').innerHTML = `Si aciertan usando ayuda, ganan <mark>${cfg.costoAyuda} puntos menos</mark> por cada una (${ganancia(1, 1)} en vez de ${cfg.acierto}). Si fallan usando ayuda, pierden <mark>${cfg.falloAyuda} en vez de ${cfg.fallo}</mark>.`;
    $('ayudasGrandes').innerHTML = AYUDAS.filter(a => a.id !== 'tiempo' || cfg.segundos).map(a => `<div class="ag">${icono(a.id)}<b>${a.nombre}</b><p>${a.que}</p><small>${cfg.ayudas} ${plural(cfg.ayudas, 'uso', 'usos')} por equipo</small></div>`).join('');
    $('checkAyudas').innerHTML = casilla('ck-ayudas', t.cierre);
    revisarChecklist();
  }
  function revisarChecklist() {
    const cajas = [...document.querySelectorAll('#instrucciones input[type=checkbox]')];
    const faltan = cajas.filter(c => !c.checked).length;
    $('btnEmpezar').disabled = faltan > 0;
    $('faltan').textContent = faltan ? `Faltan ${faltan} ${plural(faltan, 'casilla', 'casillas')} por marcar.` : '¡Listos para conquistar!';
    $('faltan').classList.toggle('listo', !faltan);
  }
  document.addEventListener('change', ev => { if (ev.target.closest && ev.target.closest('#instrucciones')) revisarChecklist(); });
  function abrirAjustes() {
    $('ajustes').innerHTML = CAMPOS.map(([k, l, mn, mx]) => `<label>${l}<input type="number" id="aj-${k}" min="${mn}" max="${mx}" value="${cfg[k]}"></label>`).join('');
    $('interruptores').innerHTML = INTERRUPTORES.map(([k, l]) => `<label><input type="checkbox" id="aj-${k}" ${cfg[k] ? 'checked' : ''}>${l}</label>`).join('');
    const pool = poolActual(), n = pool.filter(q => vistas.has(q.p)).length;
    $('vistasTxt').textContent = `Ya salieron ${n} de ${pool.length} preguntas de los bancos elegidos. No se repiten hasta que salgan todas.`;
    $('bancos').innerHTML = BANCOS.map(b => `<label><input type="checkbox" id="bk-${b.id}" ${cfg.bancos.includes(b.id) ? 'checked' : ''}>${esc(b.nombre)} (${b.preguntas.length})</label>`).join('');
    $('capaAjustes').hidden = false;
  }
  function guardarAjustes() {
    CAMPOS.forEach(([k, , mn, mx]) => { const v = parseInt($('aj-' + k).value, 10); if (!isNaN(v)) cfg[k] = Math.min(mx, Math.max(mn, v)); });
    INTERRUPTORES.forEach(([k]) => { cfg[k] = $('aj-' + k).checked; });
    if (!cfg.narrador) callar();
    const b = BANCOS.filter(x => $('bk-' + x.id).checked).map(x => x.id);
    cfg.bancos = b.length ? b : BANCOS.map(x => x.id);
    guardar('cec-ajustes', cfg);
    $('capaAjustes').hidden = true;
  }

  let confirmarSalida = 0;
  document.addEventListener('click', ev => {
    const terr = ev.target.closest('.terr.ok');
    if (terr) { elegir(terr.dataset.id); return; }
    const b = ev.target.closest('[data-accion]');
    if (!b) return;
    const acc = b.dataset.accion;
    if (acc !== 'salir' && confirmarSalida) { confirmarSalida = 0; $('btnSalir').textContent = 'Salir'; }
    switch (acc) {
      case 'ir-portada': if (S) { clearInterval(ticker); S = null; } callar(); mostrar('portada'); break;
      case 'ir-jugadores': pintarCarasJugadores(); mostrar('jugadores'); break;
      case 'elegir-jugadores': nElegido = +b.dataset.n; pintarPerfiles(); mostrar('perfiles'); break;
      case 'pf-color': {
        const p = perfiles[+b.dataset.i], antes = PALETA.find(c => c.color === p.color), nuevo = PALETA.find(c => c.color === b.dataset.c);
        if (antes && p.nombre.trim() === 'Equipo ' + antes.nombre) p.nombre = 'Equipo ' + nuevo.nombre;
        p.color = nuevo.color; pintarPerfiles(); break;
      }
      case 'pf-acc': perfiles[+b.dataset.i].accesorio = b.dataset.a; pintarPerfiles(); break;
      case 'ir-perfiles': pintarPerfiles(); mostrar('perfiles'); break;
      case 'ir-instrucciones': guardarPerfiles(); pintarInstrucciones(); mostrar('instrucciones'); break;
      case 'narrador': cfg.narrador = !cfg.narrador; guardar('cec-ajustes', cfg); if (!cfg.narrador) callar(); else narrar('El cronista vuelve a su puesto.'); if (S) pintarBarra(); break;
      case 'empezar': if (!$('btnEmpezar').disabled) nuevaPartida(nElegido); break;
      case 'escuchar-instrucciones': {
        const t = textosInstrucciones();
        const antes = cfg.narrador; cfg.narrador = true;
        narrar(`Instrucciones. ${t.reglas.join(' ')} Las ayudas tienen precio. ${t.precio} Pista: ${AYUDAS[0].que} Cincuenta cincuenta: ${AYUDAS[1].que} Votación: ${AYUDAS[2].que}${cfg.segundos ? ' Más quince segundos: ' + AYUDAS[3].que : ''} Marquen cada casilla para empezar.`);
        cfg.narrador = antes;
        break;
      }
      case 'responder': responder(+b.dataset.i); break;
      case 'ayuda': usarAyuda(b.dataset.id); break;
      case 'continuar': continuar(); break;
      case 'pausa': if (S && S.fase !== 'fin') { S.pausa = !S.pausa; if (S.pausa) callar(); pintarBarra(); pintarCarta(); } break;
      case 'sonido': cfg.sonido = !cfg.sonido; guardar('cec-ajustes', cfg); if (S) pintarBarra(); break;
      case 'salir':
        if (confirmarSalida) { confirmarSalida = 0; b.textContent = 'Salir'; clearInterval(ticker); S = null; callar(); $('capaPregunta').hidden = true; mostrar('portada'); }
        else { confirmarSalida = 1; b.textContent = '¿Salir? Toca otra vez'; }
        break;
      case 'ir-ojo': narrar('Pero... ¡ojo!'); mostrar('ojo'); break;
      case 'ir-apoyos': {
        pintarApoyos(); mostrar('apoyos');
        const mas = S.equipos.slice().sort((x, y) => totalAyudas(y) - totalAyudas(x))[0], tm = totalAyudas(mas);
        narrar(tm ? `Veamos quién se apoyó más en las ayudas. ${mas.nombre} usó ${tm} ${plural(tm, 'ayuda', 'ayudas')}. En un estudio del MIT, quienes escribieron con ChatGPT mostraron hasta un cincuenta y cinco por ciento menos de conectividad cerebral.` : 'Nadie usó ayudas. Así se piensa con la cabeza propia.');
        break;
      }
      case 'ir-felicidades': pintarFelicidades(); mostrar('felicidades'); break;
      case 'otra-vez': nuevaPartida(S ? S.n : nElegido); break;
      case 'abrir-ajustes': abrirAjustes(); break;
      case 'guardar-ajustes': guardarAjustes(); break;
      case 'reiniciar-vistas': vistas.clear(); guardar('cec-vistas', []); abrirAjustes(); break;
      case 'restaurar-ajustes': cfg = Object.assign({}, DEF); guardar('cec-ajustes', cfg); abrirAjustes(); break;
      default: break;
    }
  });
  document.addEventListener('keydown', ev => {
    if (!S) return;
    if (S.fase === 'mapa' && (ev.key === 'Enter' || ev.key === ' ')) {
      const t = ev.target.closest && ev.target.closest('.terr.ok');
      if (t) { ev.preventDefault(); elegir(t.dataset.id); }
    }
    if (S.fase === 'pregunta') {
      const k = 'abcd1234'.indexOf(ev.key.toLowerCase());
      if (k >= 0) { const btns = $('carta').querySelectorAll('.opt'); const btn = btns[k % 4]; if (btn && !btn.disabled) btn.click(); }
    }
  });
  $('capaAjustes').addEventListener('click', ev => { if (ev.target.id === 'capaAjustes') $('capaAjustes').hidden = true; });

  // ---------- inicio ----------
  dibujarMapa();
  function pintarCarasJugadores() {
    document.querySelectorAll('[data-caras]').forEach(el => { el.innerHTML = perfiles.slice(0, +el.dataset.caras).map(e => carita(e.color, 'feliz', e.accesorio)).join(''); });
  }
  pintarCarasJugadores();
  mostrar('portada');
})();
