// La Guaca: explica los términos, orienta sobre la jugada, avisa peligros y lee en voz alta. También el sonido y la vibración.
// Aquí nada cambia las reglas. Los consejos son solo para la partida.
const Guia = (() => {
  const J = typeof Juego !== 'undefined' ? Juego : require('./logic.js'), f = J.fmt;
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  // ---------- términos ----------
  const TERMINOS = {
    caja: { n: 'Caja', q: 'La plata que tienes en la mano ahora mismo. Con ella pagas la inicial de un negocio, los imprevistos y las deudas.', y: p => `Hoy tienes ${f(p.caja)}.` },
    flujo: { n: 'Flujo', q: 'Lo que te queda cada mes después de pagar todo. Es lo que entra a tu caja cada vez que pasas por Fin de mes.', y: p => `Sueldo ${f(p.sueldo)} + pasivo ${f(J.pasivo(p))} − gastos ${f(J.gastos(p))} = ${f(J.flujo(p))} al mes.` },
    gana: { n: 'Gana al mes', q: 'Todo lo que te entra en un mes: tu sueldo más tu ingreso pasivo.', y: p => `Sueldo ${f(p.sueldo)} + pasivo ${f(J.pasivo(p))} = ${f(p.sueldo + J.pasivo(p))}.` },
    pasivo: { n: 'Ingreso pasivo', q: 'Lo que te pagan tus negocios y propiedades sin que tú trabajes. Es la clave para ganar.', y: p => J.pasivo(p) ? `Hoy te llegan ${f(J.pasivo(p))} al mes sin trabajar.` : 'Todavía no tienes. Se consigue comprando en las casillas de Oportunidad.' },
    gastos: { n: 'Gasta al mes', q: 'Lo que pagas todos los meses: alquiler, comida, transporte y las cuotas de tus deudas. Si pagas una deuda completa, baja para siempre.', y: p => `Gastos fijos ${f(Object.values(p.fijos).reduce((a, b) => a + b, 0))} + cuotas ${f(p.deudas.reduce((a, d) => a + d.pay, 0))} = ${f(J.gastos(p))}.` },
    libertad: { n: 'Libertad', q: 'Qué parte de tus gastos ya paga tu ingreso pasivo. Al llegar a 100% sales de la redoma y ganas.', y: p => `Vas en ${Math.round(J.libertad(p) * 100)}%. Te faltan ${f(Math.max(0, J.gastos(p) - J.pasivo(p)))} de pasivo al mes.` },
    inicial: { n: 'Inicial y crédito', q: 'La inicial es lo que pones tú de tu caja. El resto lo pone el banco como crédito, y esa cuota ya está descontada de lo que te deja al mes.' }
  };

  // ---------- consejos ----------
  const MAYOR_SUSTO = Math.max(...J.IMP_CARTAS.map(c => c.monto));
  function peligro(p) { // lo más urgente del jugador, o null
    const fl = J.flujo(p), pr = p.deudas.find(d => d.id === 'prestamo');
    if (fl < 0) return { t: 'peligro', x: `¡Peligro! Gastas más de lo que ganas: pierdes ${f(-fl)} cada mes.` };
    if (pr && pr.bal >= 3000) return { t: 'peligro', x: `¡Peligro! Le debes ${f(pr.bal)} al banco y te cuesta ${f(pr.pay)} cada mes.` };
    if (p.caja < 300) return { t: 'ojo', x: `Ojo: te quedan ${f(p.caja)} en la caja. Un imprevisto te manda al banco.` };
    if (pr) return { t: 'ojo', x: `Ojo: tu préstamo del banco te cuesta ${f(pr.pay)} al mes.` };
    return null;
  }
  function consejo(S) {
    const p = S.jugadores[S.turno], c = J.carta(S.carta), k = S.carta, bien = x => ({ t: 'bien', x }), ojo = x => ({ t: 'ojo', x }), mal = x => ({ t: 'peligro', x });
    if (S.fase === 'tirar') {
      const a = peligro(p); if (a?.t === 'peligro') return a;
      const pr = p.deudas.find(d => d.id === 'prestamo');
      if (pr && p.caja >= 1000 + MAYOR_SUSTO) return bien('Tienes para devolverle $1.000 al banco. Ese préstamo cobra 10% al mes: es la deuda más cara.');
      const d = p.deudas.filter(d => d.id !== 'prestamo' && p.caja - d.bal >= MAYOR_SUSTO).sort((x, y) => y.pay / y.bal - x.pay / x.bal)[0];
      if (d) return bien(`Te alcanza para pagar completa esta deuda, ${d.nombre.toLowerCase()}: bajas tus gastos ${f(d.pay)} al mes. Compáralo con guardar esa plata para un negocio.`);
      return a || bien('Lanza el dado. Si pasas por Fin de mes, cobras tu flujo.');
    }
    if (S.fase === 'elegir') return p.caja >= 4000 ? bien(`Con ${f(p.caja)} ya puedes mirar una grande: suelen dejar más al mes.`) : bien(`Tienes ${f(p.caja)}. Las grandes piden desde $3.200 de inicial, así que te conviene más una pequeña.`);
    if (!k) return null;
    if (k.deck === 'imp') return ojo('Los imprevistos llegan siempre. Trata de no quedarte nunca con la caja en cero.');
    if (k.deck === 'fla') return ojo('Este mes no hubo sueldo. Mientras más ingreso pasivo tengas, menos te duele.');
    if (k.deck === 'cur') {
      const alza = Math.round(p.sueldo * J.CURSO.alza / 50) * 50, q = p.caja - J.CURSO.costo;
      if (q < 0) return ojo(`No te alcanza: te faltan ${f(-q)}.`);
      return q < MAYOR_SUSTO ? ojo(`Sube tu sueldo ${f(alza)}, pero te deja solo ${f(q)} en la caja.`) : bien(`Lo recuperas en ${Math.ceil(J.CURSO.costo / alza)} meses, pero no suma a tu libertad: el sueldo no es ingreso pasivo.`);
    }
    if (k.deck === 'cha' || !c) return null;
    if (k.deck === 'mer') {
      if (c.tipo === 'compra') {
        const a = p.activos.find(a => a.kind === c.kind); if (!a) return bien('No tienes nada de esto para vender. Puedes seguir.');
        const n = c.oferta - a.deuda, m = a.pasivo ? Math.round(n / a.pasivo) : 0;
        return a.pasivo ? (m >= 30 ? bien : ojo)(`Si vendes te quedan ${f(n)}, pero pierdes ${f(a.pasivo)} al mes. Es como cobrar ${m} meses juntos.`) : bien(`Esto no te dejaba nada al mes. Si vendes te quedan ${f(n)}.`);
      }
      if (c.tipo === 'precio') return p.acciones[c.tk] ? precio(c, p) : bien('No tienes de estas acciones. Puedes seguir.');
      return c.kinds && p.activos.some(a => c.kinds.includes(a.kind)) ? ojo('Tus negocios y propiedades también tienen gastos. Guarda un colchón.') : bien('Esta vez no te tocó pagar.');
    }
    if (c.tipo === 'accion') return precio(c, p);
    const q = p.caja - c.pie, m = c.pasivo ? Math.ceil(c.pie / c.pasivo) : 0;
    if (q < 0) return -q > 2000 ? ojo(`Te faltan ${f(-q)}. Pedir tanto al banco al 10% te puede ahogar: mejor pasa.`) : (c.pasivo > Math.ceil(-q / 1000) * 100 * 2 ? bien : ojo)(`Te faltan ${f(-q)}. Un préstamo te sube los gastos ${f(Math.ceil(-q / 1000) * 100)} al mes y esto te deja ${f(c.pasivo)}.`);
    if (!c.pasivo) return ojo('No te deja nada al mes: solo ganas si después alguien te lo compra caro.');
    if (q < 300) return mal(`¡Cuidado! Si lo compras te quedas con ${f(q)} en la caja, y un imprevisto puede costar hasta ${f(MAYOR_SUSTO)}.`);
    if (m > 20) return ojo(`Se demora ${m} meses en devolverte la plata. Es seguro, pero lento.`);
    return q < MAYOR_SUSTO ? ojo(`Es buen negocio: lo recuperas en ${m} meses. Pero quedas justo, con ${f(q)} en la caja.`) : bien(`Buen negocio: lo recuperas en ${m} meses y todavía te quedan ${f(q)} en la caja.`);
  }
  function precio(c, p) {
    const t = J.TICKERS[c.tk], k = (c.precio - t.min) / (t.max - t.min), tiene = p.acciones[c.tk];
    if (k <= .3) return { t: 'bien', x: `Está barata: se mueve entre ${f(t.min)} y ${f(t.max)}. Puede subir, pero no pongas todo ahí, porque no te paga nada al mes.` };
    if (k >= .7) return tiene ? { t: 'bien', x: `Está cara, cerca de su techo de ${f(t.max)}. Es buen momento para vender las tuyas.` } : { t: 'ojo', x: `Está cara, cerca de su techo de ${f(t.max)}. Tiene más espacio para bajar que para subir.` };
    return { t: 'ojo', x: `Está a mitad de camino entre ${f(t.min)} y ${f(t.max)}. Puede ir para cualquier lado.` };
  }

  // ---------- mejor y peor decisión, medidas a 12 meses: lo que deja menos lo que cuesta ----------
  function anotar(a, s, m) {
    const j = a.turno, p = a.jugadores[j], c = J.carta(a.carta), d = (x, v) => {
      s.dec = s.dec || a.jugadores.map(() => ({})); const r = s.dec[j]; v = Math.round(v);
      if (v > 0 && !(r.mejor?.v >= v)) r.mejor = { x, v };
      if (v < 0 && !(r.peor?.v <= v)) r.peor = { x, v };
    };
    if (m.t === 'comprar') d(`Comprar: ${c.nombre}`, c.pasivo * 12 - c.pie);
    if (m.t === 'pasar' && c?.tipo === 'activo' && p.caja >= c.pie) d(c.pasivo * 12 >= c.pie ? `Dejar pasar: ${c.nombre}` : `Decirle que no a: ${c.nombre}`, c.pie - c.pasivo * 12);
    if (m.t === 'curso') { const v = Math.round(p.sueldo * J.CURSO.alza / 50) * 50 * 12 - J.CURSO.costo; if (m.tomar) d('Pagar un curso para subir el sueldo', v); else if (p.caja >= J.CURSO.costo) d('No tomar el curso', -v); }
    if (m.t === 'venderActivo') { const x = p.activos.find(x => x.id === m.aid); d(`Vender: ${x.nombre}`, c.oferta - x.deuda - x.pasivo * 12); }
    if (m.t === 'prestamo') d('Pedirle $1.000 al banco', -200);
    if (m.t === 'comprarAcc' || m.t === 'venderAcc') {
      s.costo = s.costo || a.jugadores.map(() => ({})); const k = m.t === 'comprarAcc' ? c.tk : m.tk, q0 = p.acciones[k], q1 = s.jugadores[j].acciones[k], prom = s.costo[j][k], n = Math.abs(s.jugadores[j].caja - p.caja);
      if (q1 > q0) s.costo[j][k] = ((prom || 0) * q0 + n) / q1;
      else if (prom != null) d(`Vender ${q0 - q1} acciones de ${J.TICKERS[k].nombre}`, n - prom * (q0 - q1));
    }
    return s;
  }

  // ---------- sonido y vibración ----------
  let ac = null, sonido = leer('redoma-sonido') !== 'no';
  const despertar = () => { if (!sonido) return; try { ac = ac || new (self.AudioContext || self.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) {} };
  if (typeof document !== 'undefined') ['pointerup', 'touchend', 'click', 'keydown'].forEach(e => document.addEventListener(e, despertar, { capture: true, passive: true }));
  function nota(hz, en, dur, vol = .16, tipo = 'triangle', fin) {
    if (!sonido || !ac || ac.state !== 'running') return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + en;
    o.type = tipo; o.frequency.setValueAtTime(hz, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  }
  const vibrar = v => { if (sonido) try { navigator.vibrate?.(v); } catch (e) {} };
  const suena = {
    turno() { nota(587, 0, .18); nota(784, .14, .18); nota(1047, .28, .4); vibrar([140, 70, 140, 70, 220]); },
    dado(ms) { const g = [.16, .3, .42, .5, .57, .64, .7]; g.forEach((x, i) => { nota(230 - i * 12, x * ms / 1000, .07, .3 - i * .03, 'square', 80); nota(1500, x * ms / 1000, .02, .06, 'square'); }); const v = []; let u = 0; g.forEach((x, i) => { const t = Math.round(x * ms), d = 50 - i * 5; v.push(i ? Math.max(10, t - u) : 0, d); if (!i) { v[0] = 40; v.splice(1, 1, Math.max(10, t - 40), d); } u = t + d; }); vibrar(v); },
    cayo() { nota(196, 0, .16, .3, 'sine', 90); nota(988, .1, .25, .12); vibrar(90); },
    paso() { nota(420, 0, .05, .07, 'square', 300); vibrar(12); },
    plata() { [1319, 1568, 2093].forEach((h, i) => nota(h, i * .07, .16, .09)); vibrar([30, 40, 30]); },
    carta() { nota(520, 0, .1, .09, 'sine', 880); },
    peligro() { nota(196, 0, .24, .2, 'sawtooth'); nota(156, .24, .4, .2, 'sawtooth'); vibrar([260, 90, 260]); },
    gano() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((h, i) => nota(h, i * .14, .32, .18)); vibrar([100, 60, 100, 60, 100, 60, 500]); }
  };

  // ---------- voz ----------
  const hayVoz = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  let vozAuto = hayVoz && leer('redoma-voz') === 'si', actual = null;
  function voz() {
    const v = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)), o = ['VE', 'CL', 'CO', 'MX', 'US', '419', 'AR'];
    for (const p of o) { const x = v.find(v => v.lang.replace('_', '-').toUpperCase().endsWith('-' + p)); if (x) return x; }
    return v[0] || null;
  }
  const hablado = t => t.replace(/-?\$([\d.]+)/g, (m, n) => (m[0] === '-' ? 'menos ' : '') + n.replace(/\./g, '') + (n === '1' ? ' dólar' : ' dólares')).replace(/−/g, 'menos').replace(/(\d)%/g, '$1 por ciento').replace(/\s+/g, ' ').trim();
  function decir(t, alTerminar) {
    if (!hayVoz || !t) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(hablado(t)), v = voz(); actual = u; // la referencia evita que el navegador corte la frase
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-MX';
    u.rate = 1; u.pitch = 1.08;
    u.onend = u.onerror = () => { if (actual === u) { actual = null; alTerminar?.(); } };
    speechSynthesis.speak(u); return true;
  }
  const callar = () => { if (hayVoz) { actual = null; speechSynthesis.cancel(); } };
  if (hayVoz) speechSynthesis.getVoices();

  return { TERMINOS, consejo, peligro, anotar, suena, decir, callar, hablado, hayVoz,
    get hablando() { return !!actual; },
    get voz() { return vozAuto; }, set voz(v) { vozAuto = v; guardar('redoma-voz', v ? 'si' : 'no'); if (!v) callar(); },
    get sonido() { return sonido; }, set sonido(v) { sonido = v; guardar('redoma-sonido', v ? 'si' : 'no'); if (v) despertar(); else try { navigator.vibrate?.(0); } catch (e) {} } };
})();
if (typeof module !== 'undefined') module.exports = Guia;
