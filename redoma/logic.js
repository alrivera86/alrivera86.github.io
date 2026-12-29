// Sal de la Redoma: reglas, cartas y motor del juego.
// Todo el estado de una partida es JSON plano; act() recibe un estado y devuelve el siguiente.
const Juego = (() => {
  const PAGO = 'pago', OPO = 'opo', IMP = 'imp', MER = 'mer', CHA = 'cha', CUR = 'cur', FLA = 'fla', FAM = 'fam';

  // 24 casillas alrededor de la redoma: Oportunidad va una por medio.
  const TABLERO = [PAGO, OPO, IMP, OPO, CHA, OPO, MER, OPO, PAGO, OPO, CUR, OPO,
                   IMP, OPO, FAM, OPO, PAGO, OPO, MER, OPO, CHA, OPO, FLA, OPO];
  // Las partidas que empezaron con la redoma de 20 casillas terminan en ella.
  const TABLERO_20 = [PAGO, OPO, IMP, OPO, CHA, PAGO, OPO, MER, OPO, CUR,
                      PAGO, OPO, IMP, OPO, CHA, PAGO, OPO, MER, OPO, FLA];
  const tablero = s => !s || s.tab === 24 ? TABLERO : TABLERO_20;

  const CASILLAS = {
    pago: { nombre: 'Fin de mes', corto: 'Fin de mes', texto: 'Cobras tu flujo del mes cada vez que pasas por aquí.' },
    opo:  { nombre: 'Oportunidad', corto: 'Oportunidad', texto: 'Eliges una oportunidad pequeña o grande.' },
    imp:  { nombre: 'Imprevisto', corto: 'Imprevisto', texto: 'Un gasto que no estaba en el plan.' },
    mer:  { nombre: 'Mercado', corto: 'Mercado', texto: 'Noticias que cambian precios y traen compradores.' },
    cha:  { nombre: 'Charla', corto: 'Charla', texto: 'Una pregunta para conversar entre los dos.' },
    cur:  { nombre: 'Curso', corto: 'Curso', texto: 'Puedes pagar un curso para subir tu sueldo.' },
    fla:  { nombre: 'Mes flaco', corto: 'Mes flaco', texto: 'Este mes no entra sueldo: pagas tus gastos con lo que tengas.' },
    fam:  { nombre: 'Familia', corto: 'Familia', texto: 'Puede llegar un hijo, y suben tus gastos, o alguien que necesita una mano. Si ayudas, tu próximo imprevisto no lo pagas.' }
  };

  // Profesiones originales. Gastos fijos + deudas con su cuota mensual.
  const PROFESIONES = [
    { id: 'barista', nombre: 'Barista', sueldo: 1800, caja: 2700,
      fijos: { Alquiler: 450, Comida: 300, Transporte: 120, 'Plan de celular': 60, Otros: 170 },
      deudas: [{ id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 1500, pay: 75 }] },
    { id: 'conductora', nombre: 'Conductora de app', sueldo: 2450, caja: 2500,
      fijos: { Alquiler: 500, Comida: 350, Gasolina: 200, Otros: 200 },
      deudas: [{ id: 'auto', nombre: 'Crédito del carro', bal: 9000, pay: 300 },
               { id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 1200, pay: 60 }] },
    { id: 'profe', nombre: 'Profe de liceo', sueldo: 2400, caja: 2800,
      fijos: { Alquiler: 550, Comida: 380, Transporte: 120, Otros: 250 },
      deudas: [{ id: 'estudios', nombre: 'Crédito de estudios', bal: 8000, pay: 120 },
               { id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 1000, pay: 50 }] },
    { id: 'tecnico', nombre: 'Técnico de ascensores', sueldo: 2750, caja: 2900,
      fijos: { Alquiler: 600, Comida: 400, Transporte: 150, Otros: 250 },
      deudas: [{ id: 'consumo', nombre: 'Préstamo personal', bal: 4000, pay: 150 },
               { id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 2000, pay: 100 }] },
    { id: 'enfermero', nombre: 'Enfermero', sueldo: 3200, caja: 3000,
      fijos: { Alquiler: 700, Comida: 450, Transporte: 180, Otros: 300 },
      deudas: [{ id: 'estudios', nombre: 'Crédito de estudios', bal: 12000, pay: 180 },
               { id: 'auto', nombre: 'Crédito del carro', bal: 8000, pay: 250 },
               { id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 2000, pay: 100 }] },
    { id: 'disenadora', nombre: 'Diseñadora freelance', sueldo: 2900, caja: 3100,
      fijos: { Alquiler: 650, Comida: 420, Transporte: 130, Software: 90, Otros: 260 },
      deudas: [{ id: 'notebook', nombre: 'Cuotas de la laptop', bal: 1800, pay: 150 },
               { id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 2500, pay: 125 }] },
    { id: 'programadora', nombre: 'Programadora', sueldo: 4200, caja: 3200,
      fijos: { Alquiler: 900, Comida: 500, Transporte: 200, Otros: 450 },
      deudas: [{ id: 'estudios', nombre: 'Crédito de estudios', bal: 15000, pay: 200 },
               { id: 'auto', nombre: 'Crédito del carro', bal: 12000, pay: 350 },
               { id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 3000, pay: 150 }] },
    { id: 'ciber', nombre: 'Analista de ciberseguridad', sueldo: 4600, caja: 3000,
      fijos: { Alquiler: 1000, Comida: 550, Transporte: 200, Otros: 500 },
      deudas: [{ id: 'estudios', nombre: 'Crédito de estudios', bal: 14000, pay: 190 },
               { id: 'auto', nombre: 'Crédito del carro', bal: 14000, pay: 400 },
               { id: 'tarjeta', nombre: 'Tarjeta de crédito', bal: 4000, pay: 200 }] }
  ];

  const TICKERS = {
    CHIP: { nombre: 'Chipnova', rubro: 'tecnología', min: 5, max: 40, ini: 20 },
    ZAPA: { nombre: 'Zapatería Andes', rubro: 'calzado', min: 4, max: 30, ini: 15 },
    CAFE: { nombre: 'Café Cordillera', rubro: 'cafeterías', min: 2, max: 25, ini: 10 }
  };

  // Oportunidades pequeñas: negocios pequeños o noticias de acciones.
  const PEQ = [
    { tipo: 'activo', kind: 'cafe-maquina', lugar: 'avila', nombre: 'Máquina de café en una oficina de Chacao', costo: 1200, pie: 1200, pasivo: 220, dato: 'Un negocio pequeño que trabaja solo también es un activo.' },
    { tipo: 'activo', kind: 'stickers', lugar: 'avila', nombre: 'Tienda online de stickers de guacamayas', costo: 600, pie: 600, pasivo: 130, dato: 'Lo que haces una vez y se vende muchas veces es oro.' },
    { tipo: 'activo', kind: 'estacionamiento', lugar: 'andes', nombre: 'Puesto de estacionamiento en Providencia', costo: 6000, pie: 800, pasivo: 180, dato: 'Con poca inicial y una deuda que paga el inquilino, igual te queda flujo.' },
    { tipo: 'activo', kind: 'lavadora', lugar: 'andes', nombre: 'Lavadora industrial en una lavandería de Ñuñoa', costo: 1600, pie: 1600, pasivo: 290, dato: 'Fíjate cuántos meses demora en devolverte lo que pusiste.' },
    { tipo: 'activo', kind: 'empanadas', lugar: 'playa', nombre: 'Carrito de empanadas de pino y de cazón (con socio)', costo: 3000, pie: 800, pasivo: 330, dato: 'Un buen socio que opera el negocio vale mucho.' },
    { tipo: 'activo', kind: 'bicis', lugar: 'valpo', nombre: 'Dos bicis eléctricas para alquilar en Viña del Mar', costo: 2000, pie: 2000, pasivo: 310, dato: 'Los equipos se gastan: considera que algún día hay que reemplazarlos.' },
    { tipo: 'activo', kind: 'expendedora', lugar: 'lago', nombre: 'Máquina expendedora en un gimnasio de Maracaibo', costo: 1400, pie: 1400, pasivo: 240, dato: 'La ubicación hace el negocio.' },
    { tipo: 'activo', kind: 'curso-online', lugar: 'tepui', nombre: 'Curso online de cuatro venezolano que grabas una vez', costo: 800, pie: 800, pasivo: 180, dato: 'Tu conocimiento también puede volverse un activo.' },
    { tipo: 'activo', kind: 'deposito', lugar: 'andes', nombre: 'Depósito a plazo fijo en el banco', costo: 1600, pie: 1600, pasivo: 30, dato: 'Seguro, pero rinde poquito. Seguro no siempre es lo mejor.' },
    { tipo: 'activo', kind: 'celulares', lugar: 'avila', nombre: 'Parte de un taller de celulares en Sabana Grande', costo: 4000, pie: 1200, pasivo: 400, dato: 'Entrar como socio minoritario es una forma de arrancar con poco.' },
    { tipo: 'activo', kind: 'sillas', lugar: 'llano', nombre: 'Alquiler de sillas y mesas para fiestas en Barquisimeto', costo: 1800, pie: 1800, pasivo: 260, dato: 'Hay negocios que la gente olvida y que siempre tienen clientes.' },
    { tipo: 'activo', kind: 'plantas', lugar: 'sur', nombre: 'Venta de plantas por Instagram desde Temuco', costo: 500, pie: 500, pasivo: 90, dato: 'Pequeño, pero se puede hacer crecer.' },
    { tipo: 'accion', tk: 'CHIP', precio: 5, titulo: 'Chipnova cae a $5 tras un mal trimestre', dato: 'Comprar barato cuando todos venden puede ser una oportunidad... o una trampa.' },
    { tipo: 'accion', tk: 'CHIP', precio: 10, titulo: 'Chipnova se cotiza a $10', dato: 'Sin noticias, el precio da para pensar con calma.' },
    { tipo: 'accion', tk: 'CHIP', precio: 30, titulo: 'Chipnova sube a $30 por un nuevo chip', dato: 'Si compraste barato, este puede ser el momento de vender.' },
    { tipo: 'accion', tk: 'CHIP', precio: 40, titulo: 'Chipnova toca su máximo: $40', dato: 'Nadie toca la campana cuando un precio llega a su techo.' },
    { tipo: 'accion', tk: 'ZAPA', precio: 4, titulo: 'Zapatería Andes cae a $4 por una huelga', dato: 'Las malas noticias pasan. ¿O no?' },
    { tipo: 'accion', tk: 'ZAPA', precio: 8, titulo: 'Zapatería Andes se cotiza a $8', dato: 'Mira el rango de precios antes de decidir.' },
    { tipo: 'accion', tk: 'ZAPA', precio: 22, titulo: 'Zapatería Andes sube a $22 con su colección nueva', dato: 'Vender con ganancia también es invertir bien.' },
    { tipo: 'accion', tk: 'ZAPA', precio: 30, titulo: 'Zapatería Andes llega a $30', dato: 'Cuando todos hablan de una acción, a veces ya es tarde.' },
    { tipo: 'accion', tk: 'CAFE', precio: 2, titulo: 'Café Cordillera cae a $2 por una plaga en los cultivos', dato: 'Precio de remate: ¿confías en que se recupere?' },
    { tipo: 'accion', tk: 'CAFE', precio: 5, titulo: 'Café Cordillera se cotiza a $5', dato: 'Compra lo que entiendes.' },
    { tipo: 'accion', tk: 'CAFE', precio: 18, titulo: 'Café Cordillera sube a $18 tras abrir 20 locales', dato: 'Las ganancias no son reales hasta que vendes.' },
    { tipo: 'accion', tk: 'CAFE', precio: 25, titulo: 'Café Cordillera toca $25', dato: 'Un precio alto es bueno para quien ya tiene.' }
  ];

  // Oportunidades grandes: propiedades y negocios con inicial y deuda.
  const GRA = [
    { tipo: 'activo', kind: 'depto1', lugar: 'valpo', nombre: 'Apartamento de 1 habitación en Valparaíso', costo: 55000, pie: 4800, pasivo: 660, dato: 'El alquiler paga la cuota del crédito y te sobra algo: eso es flujo.' },
    { tipo: 'activo', kind: 'depto1', lugar: 'avila', nombre: 'Apartamento de 1 habitación cerca del metro Chacaíto', costo: 60000, pie: 5600, pasivo: 790, dato: 'Cerca del metro siempre hay alguien que quiere alquilar.' },
    { tipo: 'activo', kind: 'depto2', lugar: 'andes', nombre: 'Apartamento de 2 habitaciones en Ñuñoa', costo: 80000, pie: 7200, pasivo: 990, dato: 'Más grande no siempre es mejor: mira cuánto te deja por cada dólar de inicial.' },
    { tipo: 'activo', kind: 'casa', lugar: 'llano', nombre: 'Casa pareada con patio en Maracay', costo: 70000, pie: 6400, pasivo: 840, dato: 'Las familias pagan por un patio.' },
    { tipo: 'activo', kind: 'local', lugar: 'andes', nombre: 'Local comercial pequeño en el barrio Lastarria', costo: 90000, pie: 9600, pasivo: 1540, dato: 'Los locales rinden más, pero pueden quedar vacíos.' },
    { tipo: 'activo', kind: 'edificio', lugar: 'valpo', nombre: 'Edificio de 4 apartamentos en Viña del Mar', costo: 220000, pie: 20000, pasivo: 3080, dato: 'Varios inquilinos: si uno se va, los otros siguen pagando.' },
    { tipo: 'activo', kind: 'lavado', lugar: 'llano', nombre: 'Franquicia de autolavado en Valencia', costo: 60000, pie: 12000, pasivo: 1980, dato: 'Una franquicia trae su sistema hecho.' },
    { tipo: 'activo', kind: 'cafeteria', lugar: 'avila', nombre: 'Cafetería en Altamira con administrador', costo: 45000, pie: 8000, pasivo: 1430, dato: 'Si tú tienes que estar detrás del mostrador, es un trabajo, no un activo.' },
    { tipo: 'activo', kind: 'bodegas', lugar: 'desierto', nombre: 'Minidepósitos para alquilar en Antofagasta', costo: 120000, pie: 14400, pasivo: 2420, dato: 'La gente guarda cosas que no usa y paga por eso todos los meses.' },
    { tipo: 'activo', kind: 'solar', lugar: 'desierto', nombre: 'Paneles solares en un galpón de Atacama', costo: 40000, pie: 6400, pasivo: 990, dato: 'Energía que se vende sola mientras haya sol.' },
    { tipo: 'activo', kind: 'foodtruck', lugar: 'playa', nombre: 'Food truck de arepas y completos, con cocinero contratado', costo: 35000, pie: 5600, pasivo: 1060, dato: 'Un negocio móvil puede ir donde está la gente.' },
    { tipo: 'activo', kind: 'terreno', lugar: 'sur', nombre: 'Terreno sin construir en las afueras de Puerto Varas', costo: 20000, pie: 3200, pasivo: 0, dato: 'No da flujo: solo ganas si alguien te lo compra caro. Eso es especular.' },
    { tipo: 'activo', kind: 'repuestos', lugar: 'lago', nombre: 'Distribuidora de repuestos en Maracaibo', costo: 75000, pie: 11200, pasivo: 2090, dato: 'Vender lo que otros necesitan para trabajar es un negocio firme.' },
    { tipo: 'activo', kind: 'depto1', lugar: 'playa', nombre: 'Apartamento en La Guaira que necesita arreglos', costo: 40000, pie: 4000, pasivo: 480, dato: 'Comprar barato y arreglar puede subir mucho su valor.' },
    { tipo: 'activo', kind: 'casa', lugar: 'sur', nombre: 'Casa en Concepción, ciudad universitaria', costo: 65000, pie: 7200, pasivo: 1140, dato: 'Alquilar por habitación a estudiantes rinde más, pero da más trabajo.' },
    { tipo: 'activo', kind: 'cabanas', lugar: 'sur', nombre: 'Dos cabañas para turistas en Chiloé', costo: 50000, pie: 8000, pasivo: 1320, dato: 'El turismo sube y baja con las temporadas.' }
  ];

  // Mercado: compradores para tus activos y movimientos de precios.
  const MER_CARTAS = [
    { tipo: 'compra', lugar: 'avila', kind: 'depto1', oferta: 75000, titulo: 'Un inversionista compra apartamentos de 1 habitación a $75.000', dato: 'Vender caro libera plata para comprar algo que rinda más.' },
    { tipo: 'compra', lugar: 'andes', kind: 'depto2', oferta: 110000, titulo: 'Una familia busca apartamento de 2 habitaciones: paga $110.000', dato: 'Si vendes, pierdes el flujo. Saca la cuenta.' },
    { tipo: 'compra', lugar: 'llano', kind: 'casa', oferta: 95000, titulo: 'Una inmobiliaria compra casas a $95.000', dato: 'La ganancia es lo que te ofrecen menos lo que debes.' },
    { tipo: 'compra', lugar: 'valpo', kind: 'local', oferta: 130000, titulo: 'Una cadena de farmacias quiere tu local: $130.000', dato: '¿Vale más el flujo o la plata ahora?' },
    { tipo: 'compra', lugar: 'sur', kind: 'terreno', oferta: 70000, titulo: 'Llega la autopista: compran terrenos a $70.000', dato: 'Esta vez la especulación salió bien. No siempre pasa.' },
    { tipo: 'compra', lugar: 'avila', kind: 'cafeteria', oferta: 80000, titulo: 'Una cadena compra cafeterías de barrio a $80.000', dato: 'Construir un negocio y venderlo es otra forma de ganar.' },
    { tipo: 'compra', lugar: 'valpo', kind: 'edificio', oferta: 300000, titulo: 'Un fondo compra edificios pequeños a $300.000', dato: 'Las grandes ganancias suelen venir de vender bien.' },
    { tipo: 'precio', tk: 'CHIP', precio: 35, titulo: 'Chipnova firma con una marca de carros: sube a $35', dato: 'Las acciones no dan flujo aquí: ganas solo al vender más caro.' },
    { tipo: 'precio', tk: 'CHIP', precio: 6, titulo: 'Chipnova pierde un juicio: baja a $6', dato: 'No pongas todos los huevos en la misma canasta.' },
    { tipo: 'precio', tk: 'ZAPA', precio: 26, titulo: 'Zapatería Andes abre en el extranjero: sube a $26', dato: 'Paciencia: a veces la recompensa llega.' },
    { tipo: 'precio', tk: 'CAFE', precio: 20, titulo: 'Café Cordillera gana un premio: sube a $20', dato: 'El que compró en $2 hoy sonríe.' },
    { tipo: 'precio', tk: 'CAFE', precio: 3, titulo: 'Café Cordillera cierra locales: baja a $3', dato: 'Una baja no es pérdida si no vendes, pero tampoco es ganancia.' },
    { tipo: 'gasto', lugar: 'valpo', arte: 'calentador', kinds: ['depto1', 'depto2', 'casa', 'edificio', 'cabanas'], monto: 1000, titulo: 'Se dañó el calentador de un inquilino: si tienes propiedades, pagas $1.000', dato: 'Los activos también tienen gastos. Guarda un colchón.' },
    { tipo: 'gasto', lugar: 'avila', arte: 'inspeccion', kinds: ['cafeteria', 'foodtruck', 'lavado', 'repuestos', 'celulares', 'empanadas'], monto: 800, titulo: 'Inspección sanitaria y municipal: si tienes negocios, pagas $800', dato: 'Tener un negocio también trae trámites.' }
  ];

  const IMP_CARTAS = [
    { lugar: 'avila', arte: 'pantalla', titulo: 'Se te quebró la pantalla del celular', monto: 300 },
    { lugar: 'andes', arte: 'diente', titulo: 'Dentista: un empaste que no esperabas', monto: 400 },
    { lugar: 'llano', arte: 'torta', titulo: 'Cumpleaños de tu mejor amigo: torta y regalo', monto: 200 },
    { lugar: 'andes', arte: 'multa', titulo: 'Multa de tránsito en la Costanera', monto: 150 },
    { lugar: 'valpo', arte: 'zapatos', titulo: 'Zapatos deportivos nuevos porque "los otros ya no daban más"', monto: 180 },
    { lugar: 'avila', arte: 'entradas', titulo: 'Entradas para un Caracas contra Magallanes', monto: 250 },
    { lugar: 'tepui', arte: 'regalos', titulo: 'Regalos de Navidad y hallacas para todos', monto: 350 },
    { lugar: 'sur', arte: 'lavadora', titulo: 'Se dañó la lavadora', monto: 280 },
    { lugar: 'playa', arte: 'playaViaje', titulo: 'Viaje de fin de semana a Choroní', monto: 500 },
    { lugar: 'valpo', arte: 'bolsas', titulo: 'Compras online que no necesitabas', monto: 220 },
    { lugar: 'lago', arte: 'tele', titulo: 'Suscripciones que se te olvidó cancelar', monto: 120 },
    { lugar: 'andes', arte: 'parrilla', titulo: 'Asado del 18 de septiembre con los amigos', monto: 160 },
    { lugar: 'desierto', arte: 'laptopRota', titulo: 'Se dañó la laptop', monto: 700 },
    { lugar: 'llano', arte: 'perro', titulo: 'Tu mascota al veterinario', monto: 300 },
    { lugar: 'playa', arte: 'anillos', titulo: 'Matrimonio de un primo en Margarita: regalo y traje', monto: 400 },
    { lugar: 'valpo', arte: 'cuenta', titulo: 'Te cobraron intereses por pagar tarde una cuenta', monto: 90 }
  ];

  const CHA_CARTAS = [
    '¿Qué compraste alguna vez creyendo que era un activo y resultó ser un gasto?',
    'Si hoy tuvieras $1.000 de sobra, ¿en qué los pondrías y por qué?',
    '¿En qué te gustaría trabajar y cuánto crees que gana esa persona al mes?',
    '¿Qué negocio pequeño de tu zona crees que gana más plata? ¿Por qué?',
    '¿Cuál es tu gasto hormiga favorito? Confiesa.',
    'Cuenta un error de plata que hayas cometido y qué aprendiste.',
    '¿Prefieres ganar mucho y tener poco tiempo, o ganar menos y tener tiempo libre?',
    '¿Qué harías el primer día que ya no tengas que trabajar por plata?',
    '¿Qué habilidad te gustaría aprender este año que te pueda dar plata?',
    'Para ti, ¿cuál es la diferencia entre ahorrar e invertir?',
    'Si armáramos un negocio juntos, ¿cuál sería?',
    '¿Qué deuda crees que vale la pena y cuál no?',
    '¿Conoces a alguien que viva de sus negocios o propiedades? ¿Qué hace?',
    '¿Cuánto crees que cuesta vivir un mes solo? Saquen la cuenta juntos.',
    '¿Qué le enseñarías de plata a alguien de 12 años?',
    '¿Qué es lo que más te da miedo de invertir?'
  ];

  // Familia: un hijo sube los gastos del mes; dar una mano cuesta hoy y cubre el próximo imprevisto.
  const FAM_CARTAS = [
    { tipo: 'hijo', lugar: 'avila', arte: 'cuna', titulo: 'Llega un bebé a la casa' },
    { tipo: 'hijo', lugar: 'valpo', arte: 'cuna', titulo: 'Nace tu hija en Valparaíso' },
    { tipo: 'hijo', lugar: 'llano', arte: 'cuna', titulo: 'Nace tu hijo en Barinas' },
    { tipo: 'ayuda', lugar: 'lago', arte: 'mano', monto: 300, titulo: 'Tu abuela necesita ayuda con sus medicinas' },
    { tipo: 'ayuda', lugar: 'playa', arte: 'mano', monto: 300, titulo: 'Los vecinos hacen un sancocho para arreglar la cancha' },
    { tipo: 'ayuda', lugar: 'andes', arte: 'mano', monto: 300, titulo: 'Tu prima se muda a Santiago y necesita una mano' },
    { tipo: 'ayuda', lugar: 'sur', arte: 'mano', monto: 300, titulo: 'Colecta para los libros de una escuela en Temuco' }
  ];
  const HIJO = { max: 3, gasto: p => Math.max(50, Math.round(p.sueldo * 0.05 / 50) * 50), regalo: 300 };

  const CURSO = { costo: 1000, alza: 0.1 };

  // ---------- utilidades ----------
  const clone = o => JSON.parse(JSON.stringify(o));
  const fmt = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CL');
  function shuffle(n, rng) {
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const DECKS = { peq: PEQ, gra: GRA, mer: MER_CARTAS, imp: IMP_CARTAS, cha: CHA_CARTAS, fam: FAM_CARTAS };
  function draw(s, deck, rng) {
    if (!s.decks[deck] || !s.decks[deck].length) s.decks[deck] = shuffle(DECKS[deck].length, rng);
    return s.decks[deck].shift();
  }
  function carta(c) { return c && DECKS[c.deck] ? DECKS[c.deck][c.idx] : null; }

  function gastos(p) {
    return Object.values(p.fijos).reduce((a, b) => a + b, 0) + p.deudas.reduce((a, d) => a + d.pay, 0);
  }
  function pasivo(p) { return p.activos.reduce((a, x) => a + x.pasivo, 0); }
  function flujo(p) { return p.sueldo + pasivo(p) - gastos(p); }
  function libertad(p) { const g = gastos(p); return g ? Math.min(1, pasivo(p) / g) : 1; }
  function valorAcciones(s, p) { return Object.entries(p.acciones).reduce((a, [tk, q]) => a + q * s.precios[tk], 0); }

  function log(s, txt) { s.log.unshift({ t: s.reloj, txt }); s.log = s.log.slice(0, 30); }

  // Si la caja queda negativa, el banco presta de a $1.000 al 10% mensual.
  function cubrir(s, p) {
    let n = 0;
    while (p.caja < 0) { prestar(p); n++; }
    if (n) log(s, `${p.nombre} no tenía plata y pidió ${fmt(n * 1000)} prestados al banco.`);
  }
  function prestar(p) {
    let d = p.deudas.find(x => x.id === 'prestamo');
    if (!d) { d = { id: 'prestamo', nombre: 'Préstamo del banco', bal: 0, pay: 0 }; p.deudas.push(d); }
    d.bal += 1000; d.pay = Math.round(d.bal * 0.1); p.caja += 1000;
  }

  function nuevoJugador(nombre, profId, uid) {
    const pr = PROFESIONES.find(x => x.id === profId) || PROFESIONES[0];
    return { uid: uid || null, nombre, prof: pr.id, profNombre: pr.nombre, sueldo: pr.sueldo, caja: pr.caja,
      fijos: clone(pr.fijos), deudas: clone(pr.deudas), activos: [], acciones: { CHIP: 0, ZAPA: 0, CAFE: 0 },
      pos: 0, vueltas: 0, cursos: 0 };
  }

  function nuevaPartida(modo) {
    return { v: 0, tab: 24, modo, fase: 'lobby', jugadores: [], turno: 0, ronda: 1, reloj: 0, inicio: null,
      precios: Object.fromEntries(Object.entries(TICKERS).map(([k, t]) => [k, t.ini])),
      decks: {}, carta: null, dado: null, log: [], ganador: null, sigId: 1 };
  }

  function sentar(s, nombre, profId, uid, rng) {
    if (s.fase !== 'lobby' || s.jugadores.length >= 2) return s;
    if (uid && s.jugadores.some(j => j.uid === uid)) return s;
    const usadas = s.jugadores.map(j => j.prof);
    let pid = profId;
    if (!pid || pid === 'azar' || usadas.includes(pid)) {
      const libres = PROFESIONES.filter(x => !usadas.includes(x.id));
      pid = libres[Math.floor(rng() * libres.length)].id;
    }
    s.jugadores.push(nuevoJugador(nombre.trim().slice(0, 20) || `Jugador ${s.jugadores.length + 1}`, pid, uid));
    return s;
  }

  function arrancar(s, rng, ahora) {
    if (s.fase !== 'lobby' || s.jugadores.length < 1) return s;
    s.fase = 'tirar'; s.turno = Math.floor(rng() * s.jugadores.length); s.inicio = ahora || null;
    for (const d of Object.keys(DECKS)) s.decks[d] = shuffle(DECKS[d].length, rng);
    log(s, `Arranca la partida. Empieza ${s.jugadores[s.turno].nombre}.`);
    return s;
  }

  function chequearGanador(s) {
    if (s.ganador != null) return;
    s.jugadores.forEach((p, i) => {
      if (s.ganador == null && pasivo(p) >= gastos(p)) {
        s.ganador = i; s.fase = 'fin';
        log(s, `¡${p.nombre} salió de la Redoma! Su ingreso pasivo (${fmt(pasivo(p))}) ya cubre sus gastos (${fmt(gastos(p))}).`);
      }
    });
  }

  function siguienteTurno(s) {
    chequearGanador(s);
    if (s.fase === 'fin') return;
    s.carta = null; s.fase = 'tirar';
    s.turno = (s.turno + 1) % s.jugadores.length;
    if (s.turno === 0) s.ronda++;
  }

  function aterrizar(s, p, rng) {
    const tipo = tablero(s)[p.pos];
    if (tipo === PAGO) { s.fase = 'tirar'; siguienteTurno(s); return; }
    if (tipo === OPO) { s.fase = 'elegir'; return; }
    if (tipo === CUR) { s.carta = { deck: 'cur', idx: 0 }; s.fase = 'carta'; return; }
    if (tipo === FLA) {
      const monto = Math.max(0, gastos(p) - pasivo(p));
      p.caja -= monto; s.carta = { deck: 'fla', idx: 0, monto };
      log(s, `${p.nombre} tuvo un mes flaco: sin sueldo, pagó ${fmt(monto)} de gastos.`);
      cubrir(s, p); s.fase = 'aviso'; return;
    }
    if (tipo === IMP) {
      const idx = draw(s, 'imp', rng), c = IMP_CARTAS[idx];
      s.carta = { deck: 'imp', idx };
      if (p.escudo) { p.escudo = 0; s.carta.libre = true; log(s, `${p.nombre}: ${c.titulo}. Como antes dio una mano, esta vez recibió ayuda y no pagó.`); }
      else { p.caja -= c.monto; log(s, `${p.nombre}: ${c.titulo} (${fmt(c.monto)}).`); }
      cubrir(s, p); s.fase = 'aviso'; return;
    }
    if (tipo === FAM) {
      const idx = draw(s, 'fam', rng), c = FAM_CARTAS[idx]; s.carta = { deck: 'fam', idx }; s.fase = 'carta';
      if (c.tipo === 'hijo') {
        s.fase = 'aviso'; p.caja += HIJO.regalo; s.carta.regalo = HIJO.regalo;
        if ((p.hijos || 0) < HIJO.max) {
          const g = HIJO.gasto(p); p.hijos = (p.hijos || 0) + 1; p.fijos.Hijos = (p.fijos.Hijos || 0) + g; s.carta.monto = g;
          log(s, `${p.nombre}: ${c.titulo}. La familia regaló ${fmt(HIJO.regalo)} y los gastos suben ${fmt(g)} al mes.`);
        } else log(s, `${p.nombre} celebra que nació un sobrino: la familia le regala ${fmt(HIJO.regalo)}.`);
      }
      return;
    }
    if (tipo === CHA) { s.carta = { deck: 'cha', idx: draw(s, 'cha', rng) }; s.fase = 'carta'; return; }
    if (tipo === MER) {
      const idx = draw(s, 'mer', rng), c = MER_CARTAS[idx];
      s.carta = { deck: 'mer', idx };
      if (c.tipo === 'precio') { s.precios[c.tk] = c.precio; log(s, `Mercado: ${c.titulo}.`); }
      if (c.tipo === 'gasto') {
        s.jugadores.forEach(j => {
          if (j.activos.some(a => c.kinds.includes(a.kind))) { j.caja -= c.monto; log(s, `${j.nombre} pagó ${fmt(c.monto)}: ${c.titulo.split(':')[0]}.`); cubrir(s, j); }
        });
      }
      if (c.tipo === 'compra') log(s, `Mercado: ${c.titulo}.`);
      s.fase = 'carta'; return;
    }
  }

  // ---------- acciones ----------
  // a.t: tirar, elegir(size), comprar, pasar, comprarAcc(qty), venderAcc(tk, qty), venderActivo(aid),
  //      charla, curso(tomar), pagarDeuda(did), prestamo, devolver, seguir
  function act(s0, quien, a, rng, ahora) {
    const s = clone(s0); rng = rng || Math.random;
    if (s.fase === 'fin' && a.t !== 'cerrar') return s0;
    if (a.t === 'cerrar') { // cierre por tiempo: gana el de mayor % de libertad
      if (s.ganador == null && s.jugadores.length) {
        let best = 0; s.jugadores.forEach((p, i) => { if (libertad(p) > libertad(s.jugadores[best])) best = i; });
        s.ganador = best; s.fase = 'fin'; s.porTiempo = true;
        log(s, `Se acabó el tiempo. Gana ${s.jugadores[best].nombre} con ${Math.round(libertad(s.jugadores[best]) * 100)}% de libertad.`);
        s.v++;
      }
      return s;
    }
    if (quien !== s.turno) return s0;
    const p = s.jugadores[quien];
    const c = s.carta && ['peq', 'gra', 'mer', 'imp', 'cha', 'fam'].includes(s.carta.deck) ? carta(s.carta) : null;
    s.reloj++;

    switch (a.t) {
      case 'tirar': {
        if (s.fase !== 'tirar') return s0;
        const d = 1 + Math.floor(rng() * 6), T = tablero(s); s.dado = d;
        let pagos = 0;
        for (let k = 1; k <= d; k++) { if (T[(p.pos + k) % T.length] === PAGO) pagos++; }
        p.pos = (p.pos + d) % T.length;
        if (pagos) {
          const f = flujo(p) * pagos; p.caja += f;
          log(s, `${p.nombre} sacó ${d} y cobró su fin de mes${pagos > 1 ? ' dos veces' : ''}: ${fmt(f)}.`);
          cubrir(s, p);
        } else log(s, `${p.nombre} sacó ${d} y cayó en ${CASILLAS[T[p.pos]].nombre}.`);
        aterrizar(s, p, rng);
        break;
      }
      case 'elegir': {
        if (s.fase !== 'elegir') return s0;
        const deck = a.size === 'gra' ? 'gra' : 'peq';
        s.carta = { deck, idx: draw(s, deck, rng) }; s.fase = 'carta';
        break;
      }
      case 'comprar': {
        if (s.fase !== 'carta' || !c || c.tipo !== 'activo') return s0;
        if (p.caja < c.pie) return s0;
        p.caja -= c.pie;
        p.activos.push({ id: s.sigId++, kind: c.kind, nombre: c.nombre, pasivo: c.pasivo, deuda: c.costo - c.pie, costo: c.costo });
        log(s, `${p.nombre} compró ${c.nombre} (inicial ${fmt(c.pie)}, +${fmt(c.pasivo)} al mes).`);
        siguienteTurno(s); break;
      }
      case 'comprarAcc': {
        if (s.fase !== 'carta' || !c || c.tipo !== 'accion') return s0;
        const q = Math.max(0, Math.floor(a.qty || 0)), costo = q * c.precio;
        if (!q || costo > p.caja) return s0;
        p.caja -= costo; p.acciones[c.tk] += q; s.precios[c.tk] = c.precio;
        log(s, `${p.nombre} compró ${q} acciones de ${TICKERS[c.tk].nombre} a ${fmt(c.precio)} (${fmt(costo)}).`);
        break; // sigue en la carta: puede pasar o vender
      }
      case 'venderAcc': {
        const tk = a.tk, q = Math.min(p.acciones[tk] || 0, Math.max(0, Math.floor(a.qty || 0)));
        if (!q) return s0;
        const precio = c && (c.tipo === 'accion' || c.tipo === 'precio') && c.tk === tk ? c.precio : s.precios[tk];
        p.caja += q * precio; p.acciones[tk] -= q;
        log(s, `${p.nombre} vendió ${q} acciones de ${TICKERS[tk].nombre} a ${fmt(precio)} (${fmt(q * precio)}).`);
        break;
      }
      case 'venderActivo': {
        if (s.fase !== 'carta' || !c || c.tipo !== 'compra') return s0;
        const i = p.activos.findIndex(x => x.id === a.aid && x.kind === c.kind);
        if (i < 0) return s0;
        const x = p.activos[i], neto = c.oferta - x.deuda;
        p.caja += neto; p.activos.splice(i, 1);
        log(s, `${p.nombre} vendió ${x.nombre} en ${fmt(c.oferta)}: pagó la deuda y le quedaron ${fmt(neto)}.`);
        break;
      }
      case 'charla': {
        if (s.fase !== 'carta' || s.carta.deck !== 'cha') return s0;
        if (a.ok) { s.jugadores.forEach(j => j.caja += 100); log(s, 'Conversaron la pregunta: los dos ganan $100.'); }
        siguienteTurno(s); break;
      }
      case 'ayudar': {
        if (s.fase !== 'carta' || !c || c.tipo !== 'ayuda' || p.caja < c.monto) return s0;
        p.caja -= c.monto; p.escudo = 1;
        log(s, `${p.nombre} dio una mano con ${fmt(c.monto)}: su próximo imprevisto no lo paga.`);
        siguienteTurno(s); break;
      }
      case 'curso': {
        if (s.fase !== 'carta' || s.carta.deck !== 'cur') return s0;
        if (a.tomar) {
          if (p.caja < CURSO.costo) return s0;
          const alza = Math.round(p.sueldo * CURSO.alza / 50) * 50;
          p.caja -= CURSO.costo; p.sueldo += alza; p.cursos++;
          log(s, `${p.nombre} pagó un curso (${fmt(CURSO.costo)}) y su sueldo sube ${fmt(alza)}.`);
        }
        siguienteTurno(s); break;
      }
      case 'pagarDeuda': {
        const d = p.deudas.find(x => x.id === a.did);
        if (!d || p.caja < d.bal) return s0;
        p.caja -= d.bal; p.deudas = p.deudas.filter(x => x !== d);
        log(s, `${p.nombre} pagó completa su ${d.nombre.toLowerCase()} (${fmt(d.bal)}): sus gastos bajan ${fmt(d.pay)} al mes.`);
        chequearGanador(s); break;
      }
      case 'prestamo': {
        prestar(p); log(s, `${p.nombre} pidió $1.000 al banco (paga 10% al mes).`); break;
      }
      case 'devolver': {
        const d = p.deudas.find(x => x.id === 'prestamo');
        if (!d || p.caja < 1000) return s0;
        p.caja -= 1000; d.bal -= 1000; d.pay = Math.round(d.bal * 0.1);
        if (d.bal <= 0) p.deudas = p.deudas.filter(x => x !== d);
        log(s, `${p.nombre} devolvió $1.000 al banco.`);
        chequearGanador(s); break;
      }
      case 'pasar': case 'seguir': {
        if (!['carta', 'aviso'].includes(s.fase)) return s0;
        siguienteTurno(s); break;
      }
      default: return s0;
    }
    if (s.fase !== 'fin') chequearGanador(s);
    s.v++;
    return s;
  }

  return { TABLERO, TABLERO_20, tablero, FAM_CARTAS, HIJO, CASILLAS, PROFESIONES, TICKERS, PEQ, GRA, MER_CARTAS, IMP_CARTAS, CHA_CARTAS, CURSO,
    nuevaPartida, sentar, arrancar, act, carta, gastos, pasivo, flujo, libertad, valorAcciones, fmt, clone };
})();
if (typeof module !== 'undefined') module.exports = Juego;
