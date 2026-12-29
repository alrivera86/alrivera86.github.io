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
    if (fl < 0) return { a: 'c-negativo', t: 'peligro', x: `¡Peligro! Gastas más de lo que ganas: pierdes ${f(-fl)} cada mes.` };
    if (pr && pr.bal >= 3000) return { a: 'c-debes', t: 'peligro', x: `¡Peligro! Le debes ${f(pr.bal)} al banco y te cuesta ${f(pr.pay)} cada mes.` };
    if (p.caja < 300) return { a: 'c-cajabaja', t: 'ojo', x: `Ojo: te quedan ${f(p.caja)} en la caja. Un imprevisto te manda al banco.` };
    if (pr) return { a: 'c-prestamo', t: 'ojo', x: `Ojo: tu préstamo del banco te cuesta ${f(pr.pay)} al mes.` };
    return null;
  }
  function consejo(S) {
    const p = S.jugadores[S.turno], c = J.carta(S.carta), k = S.carta, bien = (a, x) => ({ a, t: 'bien', x }), ojo = (a, x) => ({ a, t: 'ojo', x }), mal = (a, x) => ({ a, t: 'peligro', x });
    if (S.fase === 'tirar') {
      const a = peligro(p); if (a?.t === 'peligro') return a;
      const pr = p.deudas.find(d => d.id === 'prestamo');
      if (pr && p.caja >= 1000 + MAYOR_SUSTO) return bien('c-devolver', 'Tienes para devolverle $1.000 al banco. Ese préstamo cobra 10% al mes: es la deuda más cara.');
      const d = p.deudas.filter(d => d.id !== 'prestamo' && p.caja - d.bal >= MAYOR_SUSTO).sort((x, y) => y.pay / y.bal - x.pay / x.bal)[0];
      if (d) return bien('c-pagardeuda', `Te alcanza para pagar completa esta deuda, ${d.nombre.toLowerCase()}: bajas tus gastos ${f(d.pay)} al mes. Compáralo con guardar esa plata para un negocio.`);
      return a || bien('c-lanza', 'Lanza el dado. Si pasas por Fin de mes, cobras tu flujo.');
    }
    if (S.fase === 'elegir') return p.caja >= 4000 ? bien('c-grande', `Con ${f(p.caja)} ya puedes mirar una grande: suelen dejar más al mes.`) : bien('c-pequena', `Tienes ${f(p.caja)}. Las grandes piden desde $3.200 de inicial, así que te conviene más una pequeña.`);
    if (!k) return null;
    if (k.deck === 'imp' && k.libre) return bien('c-libre', 'Como antes diste una mano, esta vez te ayudaron a ti. No pagas nada.');
    if (k.deck === 'fam') {
      if (c.tipo === 'hijo') return k.monto ? ojo('c-hijo', `Los hijos traen alegrías y también gastos: ahora gastas ${f(k.monto)} más al mes, así que necesitas más pasivo para salir.`) : bien('c-sobrino', 'Un regalo que no esperabas. Guárdalo o ponlo a trabajar.');
      if (p.escudo) return ojo('c-yacubierto', 'Tu próximo imprevisto ya está cubierto. Si ayudas otra vez, es puro cariño.');
      return p.caja - c.monto < 300 ? ojo('c-ayudano', 'Tienes poca caja. Ayudar está bien, pero primero cuida no quedarte en cero.') : bien('c-ayudar', `Das ${f(c.monto)} hoy y tu próximo imprevisto no lo pagas. Algunos cuestan hasta ${f(MAYOR_SUSTO)}.`);
    }
    if (k.deck === 'imp') return ojo('c-imprevisto', 'Los imprevistos llegan siempre. Trata de no quedarte nunca con la caja en cero.');
    if (k.deck === 'fla') return ojo('c-flaco', 'Este mes no hubo sueldo. Mientras más ingreso pasivo tengas, menos te duele.');
    if (k.deck === 'cur') {
      const alza = Math.round(p.sueldo * J.CURSO.alza / 50) * 50, q = p.caja - J.CURSO.costo;
      if (q < 0) return ojo('c-curnoalcanza', `No te alcanza: te faltan ${f(-q)}.`);
      return q < MAYOR_SUSTO ? ojo('c-curjusto', `Sube tu sueldo ${f(alza)}, pero te deja solo ${f(q)} en la caja.`) : bien('c-curbien', `Lo recuperas en ${Math.ceil(J.CURSO.costo / alza)} meses, pero no suma a tu libertad: el sueldo no es ingreso pasivo.`);
    }
    if (k.deck === 'cha' || !c) return null;
    if (k.deck === 'mer') {
      if (c.tipo === 'compra') {
        const a = p.activos.find(a => a.kind === c.kind); if (!a) return bien('c-notienes', 'No tienes nada de esto para vender. Puedes seguir.');
        const n = c.oferta - a.deuda, m = a.pasivo ? Math.round(n / a.pasivo) : 0;
        return a.pasivo ? (m >= 30 ? bien : ojo)(m >= 30 ? 'c-venderbien' : 'c-venderojo', `Si vendes te quedan ${f(n)}, pero pierdes ${f(a.pasivo)} al mes. Es como cobrar ${m} meses juntos.`) : bien('c-vendersinflujo', `Esto no te dejaba nada al mes. Si vendes te quedan ${f(n)}.`);
      }
      if (c.tipo === 'precio') return p.acciones[c.tk] ? precio(c, p) : bien('c-noacciones', 'No tienes de estas acciones. Puedes seguir.');
      return c.kinds && p.activos.some(a => c.kinds.includes(a.kind)) ? ojo('c-gastoprop', 'Tus negocios y propiedades también tienen gastos. Guarda un colchón.') : bien('c-nogasto', 'Esta vez no te tocó pagar.');
    }
    if (c.tipo === 'accion') return precio(c, p);
    const q = p.caja - c.pie, m = c.pasivo ? Math.ceil(c.pie / c.pasivo) : 0;
    if (q < 0) return -q > 2000 ? ojo('c-faltamucho', `Te faltan ${f(-q)}. Pedir tanto al banco al 10% te puede ahogar: mejor pasa.`) : (c.pasivo > Math.ceil(-q / 1000) * 100 * 2 ? bien : ojo)(c.pasivo > Math.ceil(-q / 1000) * 200 ? 'c-faltabien' : 'c-faltaojo', `Te faltan ${f(-q)}. Un préstamo te sube los gastos ${f(Math.ceil(-q / 1000) * 100)} al mes y esto te deja ${f(c.pasivo)}.`);
    if (!c.pasivo) return ojo('c-especular', 'No te deja nada al mes: solo ganas si después alguien te lo compra caro.');
    if (q < 300) return mal('c-cuidado', `¡Cuidado! Si lo compras te quedas con ${f(q)} en la caja, y un imprevisto puede costar hasta ${f(MAYOR_SUSTO)}.`);
    if (m > 20) return ojo('c-lento', `Se demora ${m} meses en devolverte la plata. Es seguro, pero lento.`);
    return q < MAYOR_SUSTO ? ojo('c-justo', `Es buen negocio: lo recuperas en ${m} meses. Pero quedas justo, con ${f(q)} en la caja.`) : bien('c-bueno', `Buen negocio: lo recuperas en ${m} meses y todavía te quedan ${f(q)} en la caja.`);
  }
  function precio(c, p) {
    const t = J.TICKERS[c.tk], k = (c.precio - t.min) / (t.max - t.min), tiene = p.acciones[c.tk];
    if (k <= .3) return { a: 'c-barata', t: 'bien', x: `Está barata: se mueve entre ${f(t.min)} y ${f(t.max)}. Puede subir, pero no pongas todo ahí, porque no te paga nada al mes.` };
    if (k >= .7) return tiene ? { a: 'c-caravende', t: 'bien', x: `Está cara, cerca de su techo de ${f(t.max)}. Es buen momento para vender las tuyas.` } : { a: 'c-cara', t: 'ojo', x: `Está cara, cerca de su techo de ${f(t.max)}. Tiene más espacio para bajar que para subir.` };
    return { a: 'c-medio', t: 'ojo', x: `Está a mitad de camino entre ${f(t.min)} y ${f(t.max)}. Puede ir para cualquier lado.` };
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
  const despertar = () => { if (!sonido) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; /* suena aunque el iPhone esté en silencio */ ac = ac || new (self.AudioContext || self.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) {} };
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

  // ---------- voz: audios grabados; si alguno no carga, la voz del propio celular ----------
  const PASOS = [
    ['elegir', 'llano', 'Todos parten dando vueltas', 'Tienes un sueldo, pero casi todo se va en gastos. Por eso das vueltas en la redoma sin salir.'],
    ['deposito', 'andes', 'La caja y el flujo', 'La caja es la plata que tienes hoy. El flujo es lo que te queda cada mes: lo que ganas menos lo que gastas. Al pasar por Fin de mes, el flujo entra a tu caja.'],
    ['empanadas', 'playa', 'El ingreso pasivo', 'Con tu caja compras negocios y propiedades. Cada uno te paga todos los meses sin que trabajes.'],
    ['gano', 'desierto', 'La libertad', 'Cuando tu ingreso pasivo alcanza para pagar todos tus gastos, llegas a 100% de libertad, sales a la Carretera Libre y ganas.']
  ];
  const FRASES = {
    hola: 'Listo. Yo soy la Guaca. Te leo las cartas y te aviso los peligros.', turno: '¡Te toca!', elegir: 'Oportunidad. ¿Pequeña o grande?', gano: '¡Tenemos ganador! Felicitaciones.',
    cur: 'Curso. Cuesta $1.000 y sube tu sueldo para siempre.', fla: 'Mes flaco. Este mes no entró sueldo, y pagaste los gastos con tu caja.',
    'c-lanza': 'Lanza el dado. Si pasas por Fin de mes, cobras tu flujo.', 'c-negativo': '¡Peligro! Gastas más de lo que ganas. Cada mes pierdes plata.', 'c-debes': '¡Peligro! Le debes mucho al banco, y te cuesta caro cada mes.',
    'c-cajabaja': 'Ojo. Te queda muy poca plata en la caja. Un imprevisto te manda al banco.', 'c-prestamo': 'Ojo. Tu préstamo del banco te cuesta plata todos los meses.',
    'c-devolver': 'Ya puedes devolverle una parte al banco. Ese préstamo es tu deuda más cara.', 'c-pagardeuda': 'Te alcanza para pagar completa una deuda, y así bajas tus gastos para siempre. Compáralo con guardar esa plata para un negocio.',
    'c-grande': 'Con lo que tienes en la caja, ya puedes mirar una grande. Suelen dejar más al mes.', 'c-pequena': 'Para una grande todavía te falta caja. Te conviene más una pequeña.',
    'c-imprevisto': 'Los imprevistos llegan siempre. Trata de no quedarte nunca con la caja en cero.', 'c-flaco': 'Mientras más ingreso pasivo tengas, menos te duele un mes así.',
    'c-libre': 'Llegó un imprevisto. Pero como antes diste una mano, esta vez te ayudaron a ti. No pagas nada.', sobrino: 'Noticias de la familia. Nació un sobrino, y todos celebran. Te regalan $300.', 'c-sobrino': 'No esperabas este regalo. Puedes guardarlo, o invertirlo en un negocio.',
    'c-hijo': 'Los hijos traen alegrías, y también gastos. Ahora gastas más cada mes, así que necesitas más ingreso pasivo para salir.', 'c-yacubierto': 'Tu próximo imprevisto ya está cubierto. Si ayudas otra vez, es puro cariño.',
    'c-ayudano': 'Tienes poca caja. Ayudar está bien, pero primero cuida no quedarte en cero.', 'c-ayudar': 'Si hoy ayudas, no vas a pagar el próximo imprevisto que te toque.',
    'c-curnoalcanza': 'Esta vez no te alcanza.', 'c-curjusto': 'Sube tu sueldo, pero te deja con muy poca plata en la caja.', 'c-curbien': 'Lo recuperas en pocos meses, pero no suma a tu libertad. El sueldo no es ingreso pasivo.',
    'c-notienes': 'No tienes nada de esto para vender. Puedes seguir.', 'c-venderbien': 'Es una buena oferta. Pero acuérdate: si vendes, pierdes lo que te deja cada mes.', 'c-venderojo': 'Piénsalo bien. Si vendes, pierdes lo que te deja cada mes, y no es tanta la ganancia.', 'c-vendersinflujo': 'Esto no te dejaba nada al mes. Es buen momento para venderlo.',
    'c-noacciones': 'No tienes de estas acciones. Puedes seguir.', 'c-gastoprop': 'Tus negocios y propiedades también tienen gastos. Guarda un colchón.', 'c-nogasto': 'Esta vez no te tocó pagar.',
    'c-faltamucho': 'Te falta mucha plata. Pedirle tanto al banco te puede ahogar. Mejor pasa.', 'c-faltabien': 'Te falta un poco. Un préstamo te sube los gastos, pero esto te deja bastante más al mes.', 'c-faltaojo': 'Te falta plata, y el préstamo te costaría casi lo mismo que esto te deja. Piénsalo bien.',
    'c-especular': 'Cuidado. Esto no te paga nada cada mes. Ganas solamente si después alguien lo compra más caro.', 'c-cuidado': '¡Cuidado! Si lo compras, te quedas casi sin caja, y puede llegar un imprevisto.', 'c-lento': 'Es seguro, pero lento. Se demora mucho en devolverte la plata.',
    'c-justo': 'Es buen negocio, pero vas a quedar justo de caja.', 'c-bueno': 'Buen negocio. Lo recuperas rápido, y todavía te queda plata en la caja.',
    'c-barata': 'Está barata. Puede subir, pero no pongas todo ahí, porque no te paga nada al mes.', 'c-caravende': 'Está cara, cerca de su techo. Es buen momento para vender las tuyas.', 'c-cara': 'Está cara, cerca de su techo. Tiene más espacio para bajar que para subir.', 'c-medio': 'Está a mitad de camino. Puede ir para cualquier lado.'
  };
  for (const [k, x] of Object.entries(TERMINOS)) FRASES['t-' + k] = x.n + '. ' + x.q;
  PASOS.forEach((x, i) => { FRASES['p-' + i] = x[2] + '. ' + x[3]; });
  J.PEQ.concat(J.GRA).forEach((x, i) => { const g = i >= J.PEQ.length; FRASES[(g ? 'gra' : 'peq') + (g ? i - J.PEQ.length : i)] = x.tipo === 'accion' ? x.titulo + '.' : `${x.nombre}. Pones ${f(x.pie)} de inicial, y ${x.pasivo ? `te deja ${f(x.pasivo)}` : 'no te deja nada'} al mes.`; });
  J.MER_CARTAS.forEach((x, i) => { FRASES['mer' + i] = `Mercado. ${x.titulo}.`; });
  J.IMP_CARTAS.forEach((x, i) => { FRASES['imp' + i] = `Imprevisto. ${x.titulo}. Pagaste ${f(x.monto)}.`; });
  J.FAM_CARTAS.forEach((x, i) => { FRASES['fam' + i] = `Noticias de la familia. ${x.titulo}. ${x.tipo === 'hijo' ? `Entre todos te regalan ${f(J.HIJO.regalo)}` : `Puedes ayudar con ${f(x.monto)}`}.`; });
  J.CHA_CARTAS.forEach((x, i) => { FRASES['cha' + i] = `Charla. ${x}`; });

  const hayVoz = true, enWeb = typeof Audio !== 'undefined', au = enWeb ? new Audio() : null;
  let vozAuto = leer('redoma-voz') === 'si', actual = null, bendito = false, alAviso = null;
  const MUDO = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  if (enWeb) {
    au.preload = 'auto'; au.setAttribute('playsinline', '');
    // El iPhone solo deja sonar solo a un reproductor que ya sonó con un toque.
    const bendecir = () => { if (!bendito && vozAuto && !actual) { au.src = MUDO; au.play().then(() => { bendito = true; }).catch(() => {}); } };
    document.addEventListener('click', bendecir);
  }
  const hablado = t => t.replace(/-?\$([\d.]+)/g, (m, n) => (m[0] === '-' ? 'menos ' : '') + n.replace(/\.(?=\d)/g, '').replace(/\.$/, '') + (n.replace(/\.$/, '') === '1' ? ' dólar' : ' dólares') + (/\.$/.test(n) ? '.' : '')).replace(/−/g, 'menos').replace(/(\d)%/g, '$1 por ciento').replace(/\s+/g, ' ').trim();
  function voz() {
    const v = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)), o = ['VE', 'CL', 'CO', 'MX', 'US', '419', 'AR'];
    for (const p of o) { const x = v.find(v => v.lang.replace('_', '-').toUpperCase().endsWith('-' + p)); if (x) return x; }
    return v[0] || null;
  }
  // ids: frases a decir en orden. alTerminar se llama siempre: al acabar, al callar o al fallar.
  function decir(ids, alTerminar) {
    callar(); if (!enWeb) return;
    const yo = actual = { fin: alTerminar, reloj: 0 }, sigue = () => actual === yo;
    const acabar = () => { if (!sigue()) return; clearTimeout(yo.reloj); actual = null; alAviso?.(''); yo.fin?.(); };
    const falla = m => { if (!sigue()) return; acabar(); alAviso?.(m); };
    const NO = 'No pude sonar en este celular. Sube el volumen y toca otra vez. Si sigue sin sonar, abre el juego en Safari o Chrome.';
    function delCelular(desde) {
      if (!sigue() || yo.u) return; clearTimeout(yo.reloj); au.pause();
      if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') { falla(NO); return; }
      const u = yo.u = new SpeechSynthesisUtterance(hablado(ids.slice(desde).map(k => FRASES[k]).join(' '))), v = voz();
      if (v) u.voice = v; u.lang = v ? v.lang : 'es-MX';
      yo.reloj = setTimeout(() => { speechSynthesis.cancel(); falla(NO); }, 3500);
      u.onstart = () => clearTimeout(yo.reloj); u.onend = acabar; u.onerror = () => falla(NO);
      speechSynthesis.speak(u);
    }
    function suenaUno(i) {
      if (!sigue()) return; if (i >= ids.length) { acabar(); return; }
      clearTimeout(yo.reloj); yo.reloj = setTimeout(() => delCelular(i), 6000);
      au.onplaying = () => { if (!sigue()) return; clearTimeout(yo.reloj); bendito = true; alAviso?.('Sonando. ¿No oyes nada? Sube el volumen.'); };
      au.onended = () => { if (sigue()) suenaUno(i + 1); };
      au.onerror = () => { if (sigue()) delCelular(i); };
      au.src = `voz/${ids[i]}.mp3`;
      au.play().catch(e => { if (!sigue()) return; if (e.name === 'NotAllowedError') falla('Toca el botón de play para oír a la Guaca.'); else if (e.name !== 'AbortError') delCelular(i); });
    }
    suenaUno(0);
  }
  function callar() {
    if (!actual) return; const a = actual; actual = null; clearTimeout(a.reloj); alAviso?.('');
    au.pause(); if (a.u) speechSynthesis.cancel(); // cancelar sin nada sonando deja muda la voz del iPhone
    a.fin?.();
  }

  return { TERMINOS, consejo, peligro, anotar, suena, PASOS, FRASES, decir, callar, hablado, hayVoz, set alAvisar(g) { alAviso = g; },
    get hablando() { return !!actual; },
    get voz() { return vozAuto; }, set voz(v) { vozAuto = v; guardar('redoma-voz', v ? 'si' : 'no'); if (!v) callar(); },
    get sonido() { return sonido; }, set sonido(v) { sonido = v; guardar('redoma-sonido', v ? 'si' : 'no'); if (v) despertar(); else try { navigator.vibrate?.(0); } catch (e) {} } };
})();
if (typeof module !== 'undefined') module.exports = Guia;
