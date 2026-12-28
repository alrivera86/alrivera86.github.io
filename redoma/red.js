// Mesa a distancia sin servidor propio ni cuentas.
// El código de la mesa va en el link (después del #) y nunca se envía: de él salen el canal y la llave.
// La partida viaja cifrada (AES-GCM) por dos servidores MQTT públicos a la vez; si uno falla, sigue el otro.
const Red = (() => {
  const SERVIDORES = self.REDOMA_SERVIDORES || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const ABC = 'abcdefghijkmnpqrstuvwxyz23456789';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const sha = t => crypto.subtle.digest('SHA-256', enc.encode(t));
  const nuevoCodigo = () => [...crypto.getRandomValues(new Uint8Array(20))].map(n => ABC[n % 32]).join('');
  const valido = c => /^[a-km-np-z2-9]{20}$/.test(c);

  // Orden total entre estados: partida más nueva, luego jugada más nueva. Así los dos celulares siempre coinciden.
  function masNuevo(a, b) {
    if (!a) return false; if (!b) return true;
    if (a.t0 !== b.t0) return a.t0 > b.t0;
    if (a.gid !== b.gid) return a.gid > b.gid;
    if (a.v !== b.v) return a.v > b.v;
    const x = JSON.stringify(a), y = JSON.stringify(b);
    return x > y;
  }
  const esEstado = s => s && typeof s.t0 === 'number' && typeof s.v === 'number' && typeof s.gid === 'string' && typeof s.fase === 'string' && Array.isArray(s.jugadores) && Array.isArray(s.log);

  async function abrir(codigo, { alRecibir, alCambiar }) {
    const tema = 'redoma/1/' + [...new Uint8Array(await sha('tema:' + codigo))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
    const llave = await crypto.subtle.importKey('raw', await sha('llave:' + codigo), 'AES-GCM', false, ['encrypt', 'decrypt']);
    let actual = null, lineas = [];
    const conectados = () => lineas.filter(l => l.ok).length;

    async function cifrar(o) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, enc.encode(JSON.stringify(o))));
      const r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r;
    }
    async function descifrar(b) {
      const u = new Uint8Array(b);
      return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, llave, u.slice(12))));
    }
    async function mandar(l) {
      const s = actual; if (!s) return;
      const m = await cifrar({ s });
      if (s === actual && l.ok) l.c.publish(tema, m, { qos: 1, retain: true });
    }
    function linea(url) {
      const l = { ok: false, visto: null };
      l.c = mqtt.connect(url, { clientId: 'redoma_' + nuevoCodigo(), clean: true, keepalive: 30, reconnectPeriod: 2500, connectTimeout: 10000 });
      l.c.on('connect', () => l.c.subscribe([tema, tema + '/hola'], { qos: 1 }, async err => {
        if (err) return;
        l.ok = true; l.visto = null; alCambiar(conectados());
        l.c.publish(tema + '/hola', await cifrar({ hola: 1 }), { qos: 0 });
        // Primero se escucha lo guardado; solo después se sube lo propio, si es más nuevo.
        setTimeout(() => { if (l.ok && masNuevo(actual, l.visto)) mandar(l); }, 1500);
      }));
      l.c.on('close', () => { if (l.ok) { l.ok = false; alCambiar(conectados()); } });
      l.c.on('error', () => {});
      l.c.on('message', async (t, b) => {
        let m; try { m = await descifrar(b); } catch (e) { return; } // no es de esta mesa
        if (m.hola) { mandar(l); return; }
        if (!esEstado(m.s)) return;
        if (masNuevo(m.s, l.visto)) l.visto = m.s;
        if (masNuevo(m.s, actual)) { actual = m.s; alRecibir(m.s); }
        else if (masNuevo(actual, m.s)) { clearTimeout(l.rep); l.rep = setTimeout(() => { if (masNuevo(actual, l.visto)) mandar(l); }, 300 + Math.random() * 500); }
      });
      return l;
    }
    const conectar = () => { lineas = SERVIDORES.map(linea); };
    conectar();
    // Al bloquear el celular la conexión muere en silencio: al volver se rehace.
    let oculto = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { oculto = Date.now(); return; }
      if (oculto && Date.now() - oculto > 5000) { const v = lineas; lineas = []; v.forEach(l => { l.ok = false; l.c.end(true); }); alCambiar(0); conectar(); }
    });
    return { subir(s) { actual = s; lineas.forEach(mandar); } };
  }
  return { abrir, nuevoCodigo, valido, masNuevo, esEstado };
})();
