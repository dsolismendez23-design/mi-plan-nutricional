'use strict';
/* =========================================================
   Plan de Alimentación — calculadora, menús, compras, registro
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clon = o => JSON.parse(JSON.stringify(o));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const r1 = n => Math.round(n * 10) / 10;
const fmt = (n, d = 0) => (+n || 0).toLocaleString('es-CR', { minimumFractionDigits: 0, maximumFractionDigits: d });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fechaLarga = iso => { if (!iso) return ''; const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; };

const TIPOS = { D: 'Desayuno', P: 'Plato fuerte', M: 'Merienda' };
const CATS = {
  proteina: 'Proteínas', lacteo: 'Lácteos', carbohidrato: 'Carbohidratos y leguminosas',
  fruta: 'Frutas', verdura: 'Verduras', grasa: 'Grasas', otro: 'Otros',
};
const ACTIVIDAD = [
  [1.2, 'Sedentaria (poco o nada de ejercicio)'],
  [1.375, 'Ligera (1–3 días/semana)'],
  [1.55, 'Moderada (3–5 días/semana)'],
  [1.725, 'Alta (6–7 días/semana)'],
  [1.9, 'Muy alta (trabajo físico + entreno)'],
];
const OBJETIVOS = {
  moderado: { nombre: 'Pérdida moderada', factor: -0.226 },
  leve: { nombre: 'Pérdida leve', factor: -0.12 },
  mantener: { nombre: 'Mantenimiento', factor: 0 },
  ganar: { nombre: 'Ganancia', factor: 0.1 },
};
// Estructura de cada tiempo según su tipo: cada espacio acepta estas categorías
const ESPACIOS = {
  D: [['proteina', 'lacteo'], ['carbohidrato'], ['fruta'], ['grasa']],
  P: [['proteina'], ['carbohidrato'], ['verdura'], ['grasa']],
  M: [['lacteo', 'proteina'], ['fruta', 'carbohidrato']],
};
const MULTIPLOS = {
  proteina: [0.5, 1, 1.5, 2, 2.5, 3], lacteo: [0.5, 1, 1.5, 2], carbohidrato: [0.5, 1, 1.5, 2, 2.5, 3],
  fruta: [0.5, 1, 1.5], verdura: [1, 1.5, 2], grasa: [0.5, 1, 1.5, 2], otro: [0.5, 1, 1.5, 2],
};

// [id, nombre, categoría, porción, gramos, kcal, proteína, carbohidratos, grasa, tiempos]
const ALIMENTOS_BASE = [
  ['h1', 'Huevo entero', 'proteina', '1 unidad', 50, 72, 6.3, 0.4, 4.8, 'DP'],
  ['h2', 'Claras de huevo', 'proteina', '3 claras', 100, 52, 11, 0.7, 0.2, 'D'],
  ['p1', 'Pechuga de pollo (cocida)', 'proteina', '100 g', 100, 165, 31, 0, 3.6, 'P'],
  ['p2', 'Pescado blanco (cocido)', 'proteina', '100 g', 100, 128, 26, 0, 2.7, 'P'],
  ['p3', 'Atún en agua', 'proteina', '1/2 lata (60 g)', 60, 65, 14.5, 0, 0.5, 'PM'],
  ['p4', 'Carne de res magra (cocida)', 'proteina', '100 g', 100, 180, 27, 0, 8, 'P'],
  ['p5', 'Lomo de cerdo (cocido)', 'proteina', '100 g', 100, 160, 28, 0, 5, 'P'],
  ['p6', 'Jamón de pavo', 'proteina', '2 rebanadas (40 g)', 40, 45, 7, 1, 1.5, 'DM'],
  ['p7', 'Tofu firme', 'proteina', '100 g', 100, 144, 17, 3, 9, 'P'],
  ['l1', 'Yogur griego natural sin azúcar', 'lacteo', '170 g', 170, 100, 17, 6, 0.7, 'DM'],
  ['l2', 'Queso tierno / fresco', 'lacteo', '30 g', 30, 80, 5.5, 1, 6, 'DM'],
  ['l3', 'Queso cottage', 'lacteo', '1/2 taza (110 g)', 110, 90, 12, 4, 2.5, 'DM'],
  ['l4', 'Leche descremada', 'lacteo', '1 taza (240 ml)', 240, 83, 8, 12, 0.2, 'DM'],
  ['l5', 'Proteína en polvo (1 medida)', 'lacteo', '1 medida (30 g)', 30, 120, 24, 3, 1.5, 'DM'],
  ['c1', 'Gallo pinto', 'carbohidrato', '1/2 taza', 100, 150, 5, 25, 3.5, 'D'],
  ['c2', 'Arroz blanco (cocido)', 'carbohidrato', '1/2 taza (80 g)', 80, 103, 2.1, 22, 0.2, 'P'],
  ['c3', 'Arroz integral (cocido)', 'carbohidrato', '1/2 taza (100 g)', 100, 108, 2.5, 22, 0.9, 'P'],
  ['c4', 'Frijoles negros (cocidos)', 'carbohidrato', '1/2 taza (85 g)', 85, 114, 7.6, 20, 0.5, 'P'],
  ['c5', 'Lentejas (cocidas)', 'carbohidrato', '1/2 taza (100 g)', 100, 115, 9, 20, 0.4, 'P'],
  ['c6', 'Tortilla de maíz', 'carbohidrato', '1 unidad (30 g)', 30, 65, 1.7, 13.5, 0.8, 'DPM'],
  ['c7', 'Pan integral', 'carbohidrato', '1 rebanada (30 g)', 30, 75, 3.5, 13, 1, 'DM'],
  ['c8', 'Avena en hojuelas', 'carbohidrato', '1/3 taza (27 g)', 27, 100, 3.5, 18, 1.8, 'D'],
  ['c9', 'Papa (cocida)', 'carbohidrato', '1 mediana (150 g)', 150, 130, 3, 30, 0.2, 'P'],
  ['c10', 'Camote (cocido)', 'carbohidrato', '1/2 taza (100 g)', 100, 90, 2, 21, 0.1, 'P'],
  ['c11', 'Plátano maduro (cocido)', 'carbohidrato', '1/2 unidad (80 g)', 80, 95, 0.8, 25, 0.2, 'DP'],
  ['c12', 'Pasta (cocida)', 'carbohidrato', '1/2 taza (70 g)', 70, 110, 4, 21.5, 0.6, 'P'],
  ['c13', 'Yuca (cocida)', 'carbohidrato', '1/2 taza (70 g)', 70, 80, 0.7, 19, 0.2, 'P'],
  ['c14', 'Galletas de arroz', 'carbohidrato', '2 unidades (18 g)', 18, 70, 1.4, 14.6, 0.5, 'M'],
  ['f1', 'Banano', 'fruta', '1 pequeño (100 g)', 100, 89, 1.1, 23, 0.3, 'DM'],
  ['f2', 'Manzana', 'fruta', '1 mediana (180 g)', 180, 95, 0.5, 25, 0.3, 'DM'],
  ['f3', 'Papaya', 'fruta', '1 taza (145 g)', 145, 62, 0.7, 16, 0.4, 'DM'],
  ['f4', 'Piña', 'fruta', '1 taza (165 g)', 165, 82, 0.9, 22, 0.2, 'DM'],
  ['f5', 'Fresas', 'fruta', '1 taza (150 g)', 150, 48, 1, 11.5, 0.5, 'DM'],
  ['f6', 'Naranja', 'fruta', '1 mediana (130 g)', 130, 62, 1.2, 15.4, 0.2, 'DM'],
  ['f7', 'Melón', 'fruta', '1 taza (160 g)', 160, 54, 1.3, 13, 0.3, 'DM'],
  ['f8', 'Mango', 'fruta', '1/2 taza (80 g)', 80, 49, 0.7, 12, 0.3, 'DM'],
  ['v1', 'Ensalada verde (lechuga, tomate, pepino)', 'verdura', '1 taza', 120, 20, 1, 4, 0.2, 'P'],
  ['v2', 'Brócoli (cocido)', 'verdura', '1 taza (155 g)', 155, 55, 3.7, 11, 0.6, 'P'],
  ['v3', 'Vegetales mixtos al vapor', 'verdura', '1 taza (150 g)', 150, 50, 2, 10, 0.3, 'P'],
  ['v4', 'Picadillo de chayote', 'verdura', '1/2 taza (100 g)', 100, 35, 1, 7, 0.5, 'P'],
  ['v5', 'Vainicas y zanahoria', 'verdura', '1 taza (130 g)', 130, 45, 2, 10, 0.2, 'P'],
  ['v6', 'Espinaca cocida', 'verdura', '1 taza (180 g)', 180, 41, 5.3, 6.8, 0.5, 'P'],
  ['g1', 'Aguacate', 'grasa', '1/4 unidad (50 g)', 50, 80, 1, 4.3, 7.3, 'DP'],
  ['g2', 'Aceite de oliva', 'grasa', '1 cdita (5 ml)', 5, 40, 0, 0, 4.5, 'P'],
  ['g3', 'Almendras', 'grasa', '10 unidades (12 g)', 12, 70, 2.5, 2.6, 6, 'DM'],
  ['g4', 'Mantequilla de maní', 'grasa', '1 cda (16 g)', 16, 95, 3.5, 3.5, 8, 'DM'],
  ['g5', 'Natilla light', 'grasa', '1 cda (15 g)', 15, 30, 0.5, 1, 2.7, 'D'],
  ['g6', 'Semillas de chía', 'grasa', '1 cda (12 g)', 12, 58, 2, 5, 3.7, 'DM'],
];

const alimentoDeFila = f => ({
  id: f[0], nombre: f[1], cat: f[2], porcion: f[3], gramos: f[4],
  kcal: f[5], p: f[6], c: f[7], g: f[8], tiempos: f[9], excluido: false,
});

const TIEMPOS_BASE = [
  { id: 't1', nombre: 'Desayuno', pct: 30, tipo: 'D' },
  { id: 't2', nombre: 'Almuerzo', pct: 35, tipo: 'P' },
  { id: 't3', nombre: 'Merienda', pct: 10, tipo: 'M' },
  { id: 't4', nombre: 'Cena', pct: 25, tipo: 'P' },
];

function estadoInicial() {
  return {
    version: 1,
    perfil: {
      sexo: 'F', edad: 35, peso: 70, estatura: 160, actividad: 1.375,
      gasto: 1680, objetivo: 'moderado', kcal: 1300,
      pctP: 30, pctC: 40, pctG: 30,
      tiempos: clon(TIEMPOS_BASE),
    },
    alimentos: ALIMENTOS_BASE.map(alimentoDeFila),
    borrador: null,
    menus: [],
    comparar: [],
    compras: { items: [], plantillas: [], dias: {} },
    registro: [],
    ajustes: [{
      id: uid(), fecha: hoyISO(),
      descripcion: 'Plan inicial: gasto 1680 kcal → objetivo 1300 kcal · P30 / C40 / G30 · 4 tiempos',
      motivo: 'Punto de partida',
    }],
    noDeseados: [],
    control: { inicio: null, meta: '', pesos: [] },
    ultimoAuto: '',
  };
}

let S = estadoInicial();

/* ---------------- Almacenamiento ---------------- */
const ESC = window.escritorio;
const CLAVE_LS = 'plan-alimentacion-v1';
let temporizador = null;

function guardar() {
  clearTimeout(temporizador);
  temporizador = setTimeout(async () => {
    const json = JSON.stringify(S);
    try {
      if (ESC) await ESC.guardarDatos(json);
      else localStorage.setItem(CLAVE_LS, json);
    } catch (e) { console.warn('No se pudo guardar', e); }
  }, 250);
}

async function cargar() {
  let txt = null;
  try { txt = ESC ? await ESC.leerDatos() : localStorage.getItem(CLAVE_LS); } catch { txt = null; }
  if (txt) {
    try { S = normalizar(JSON.parse(txt)); } catch (e) { console.warn('Datos dañados, se inicia en limpio', e); }
  }
  if (ESC && S.ultimoAuto !== hoyISO()) {
    try { await ESC.respaldoAuto(JSON.stringify(S), hoyISO()); S.ultimoAuto = hoyISO(); guardar(); } catch { /* sin respaldo automático */ }
  }
}

function normalizar(d) {
  const base = estadoInicial();
  const r = Object.assign(base, d);
  r.perfil = Object.assign(estadoInicial().perfil, d.perfil || {});
  if (!Array.isArray(r.perfil.tiempos) || !r.perfil.tiempos.length) r.perfil.tiempos = clon(TIEMPOS_BASE);
  r.compras = Object.assign({ items: [], plantillas: [], dias: {} }, d.compras || {});
  for (const k of ['alimentos', 'menus', 'comparar', 'registro', 'ajustes', 'noDeseados']) if (!Array.isArray(r[k])) r[k] = base[k];
  r.control = Object.assign({ inicio: null, meta: '', pesos: [] }, d.control || {});
  // Los pesos que antes se anotaban en Registro pasan a Control
  if (!r.control.inicio && !r.control.pesos.length) {
    const viejos = r.registro.filter(x => num(x.peso) > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (viejos.length) {
      r.control.inicio = { fecha: viejos[0].fecha, peso: num(viejos[0].peso) };
      r.control.pesos = viejos.slice(1).map(x => ({ id: uid(), fecha: x.fecha, peso: num(x.peso), nota: '' }));
    }
  }
  return r;
}

function aviso(msg) {
  const el = $('#aviso');
  el.textContent = msg; el.classList.add('ver');
  clearTimeout(aviso._t); aviso._t = setTimeout(() => el.classList.remove('ver'), 2300);
}

/* ---------------- Cálculos ---------------- */
function tmb() {
  const p = S.perfil;
  const base = 10 * num(p.peso) + 6.25 * num(p.estatura) - 5 * num(p.edad);
  return base + (p.sexo === 'M' ? 5 : p.sexo === 'O' ? -78 : -161);
}
const gastoEstimado = () => tmb() * num(S.perfil.actividad);

function metas() {
  const p = S.perfil, k = num(p.kcal);
  return { kcal: k, p: k * num(p.pctP) / 400, c: k * num(p.pctC) / 400, g: k * num(p.pctG) / 900 };
}
function metaTiempo(t) {
  const m = metas(), f = num(t.pct) / 100;
  return { kcal: m.kcal * f, p: m.p * f, c: m.c * f, g: m.g * f };
}
const nutItem = it => ({ kcal: it.snap.kcal * it.cant, p: it.snap.p * it.cant, c: it.snap.c * it.cant, g: it.snap.g * it.cant });
function sumar(lista) {
  return lista.reduce((a, b) => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, g: a.g + b.g }), { kcal: 0, p: 0, c: 0, g: 0 });
}
const totComida = cm => sumar(cm.items.map(nutItem));
const totMenu = mn => sumar(mn.comidas.map(totComida));
function pctMacros(t) {
  const kc = t.p * 4 + t.c * 4 + t.g * 9 || 1;
  return { p: t.p * 400 / kc, c: t.c * 400 / kc, g: t.g * 900 / kc };
}
function estadoDif(real, meta, tol = 0.07) {
  if (!meta) return '';
  const d = (real - meta) / meta;
  if (Math.abs(d) <= tol) return 'ok';
  return d > 0 ? 'alto' : 'bajo';
}
const snapDe = a => ({ nombre: a.nombre, cat: a.cat, porcion: a.porcion, gramos: a.gramos, kcal: a.kcal, p: a.p, c: a.c, g: a.g });
const alimento = id => S.alimentos.find(a => a.id === id);

/* ---------------- Generador de menús ---------------- */
function errorAjuste(t, m) {
  const rel = (x, y) => (y > 0 ? (x - y) / y : 0);
  return 6 * rel(t.kcal, m.kcal) ** 2 + 2 * rel(t.p, m.p) ** 2 + rel(t.c, m.c) ** 2 + rel(t.g, m.g) ** 2;
}

function optimizar(alims, meta) {
  const opciones = alims.map(a => MULTIPLOS[a.cat] || MULTIPLOS.otro);
  let mejor = { err: Infinity, mult: [] };
  const mult = [];
  const rec = (i, t) => {
    if (i === alims.length) {
      const e = errorAjuste(t, meta);
      if (e < mejor.err) mejor = { err: e, mult: mult.slice() };
      return;
    }
    const a = alims[i];
    for (const m of opciones[i]) {
      mult[i] = m;
      rec(i + 1, { kcal: t.kcal + a.kcal * m, p: t.p + a.p * m, c: t.c + a.c * m, g: t.g + a.g * m });
    }
  };
  rec(0, { kcal: 0, p: 0, c: 0, g: 0 });
  return mejor;
}

function generarItems(tiempo, evitar = []) {
  const meta = metaTiempo(tiempo);
  if (meta.kcal <= 0) return [];
  const espacios = ESPACIOS[tiempo.tipo] || ESPACIOS.P;
  const disp = S.alimentos.filter(a => !esNoDeseado(a) && (a.tiempos || '').includes(tiempo.tipo));
  let mejor = null;
  for (let intento = 0; intento < 16; intento++) {
    const elegidos = [];
    for (const cats of espacios) {
      let pool = disp.filter(a => cats.includes(a.cat) && !elegidos.includes(a));
      const sinRepetir = pool.filter(a => !evitar.includes(a.id));
      if (sinRepetir.length) pool = sinRepetir;
      if (pool.length) elegidos.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    if (!elegidos.length) break;
    const r = optimizar(elegidos, meta);
    if (!mejor || r.err < mejor.err) mejor = { ...r, alims: elegidos };
    if (mejor.err < 0.02) break;
  }
  if (!mejor) return [];
  return mejor.alims.map((a, i) => ({ id: uid(), aid: a.id, cant: mejor.mult[i], snap: snapDe(a) }));
}

function nuevoMenu(vacio = false) {
  const usados = [];
  const comidas = S.perfil.tiempos.map(t => {
    const items = vacio ? [] : generarItems(t, usados);
    items.forEach(it => usados.push(it.aid));
    return { tid: t.id, nombre: t.nombre, pct: t.pct, tipo: t.tipo, items };
  });
  return { id: null, nombre: '', comidas };
}

/* ---------------- Componentes ---------------- */
function barraMacros(t) {
  const m = pctMacros(t);
  return `<div class="barra-macro" title="Proteínas ${fmt(m.p)}% · Carbohidratos ${fmt(m.c)}% · Grasas ${fmt(m.g)}%">
    <span class="bp" style="flex:${m.p}"></span><span class="bc" style="flex:${m.c}"></span><span class="bg" style="flex:${m.g}"></span></div>`;
}
const leyendaMacros = t => {
  const m = pctMacros(t);
  return `<div class="leyenda"><span><i style="background:var(--prot)"></i>Proteínas ${fmt(m.p)}%</span><span><i style="background:var(--carb)"></i>Carbohidratos ${fmt(m.c)}%</span><span><i style="background:var(--gras)"></i>Grasas ${fmt(m.g)}%</span></div>`;
};
function progreso(etiqueta, real, meta, color, unidad = 'g') {
  const pct = meta > 0 ? Math.min(real / meta * 100, 130) : 0;
  const st = estadoDif(real, meta);
  return `<div class="progreso"><div class="fila"><span>${etiqueta}</span><span>${fmt(real, unidad === 'g' ? 1 : 0)} / ${fmt(meta, unidad === 'g' ? 1 : 0)} ${unidad} <span class="chip ${st}">${fmt(pct)}%</span></span></div>
    <div class="pista"><span style="width:${Math.min(pct, 100)}%;background:${color}"></span></div></div>`;
}
const chipDif = (real, meta) => {
  const d = real - meta;
  return `<span class="chip ${estadoDif(real, meta)}">${d >= 0 ? '+' : ''}${fmt(d)} kcal</span>`;
};

/* ---------------- Cabecera ---------------- */
function renderCabecera() {
  const p = S.perfil, m = metas();
  $('#resumenCabecera').textContent = p.nombre ? `Plan de ${[p.nombre, p.apellido].filter(Boolean).join(' ')}` : 'Planificador personal';
  $('#resumenCabecera').title =
    `Objetivo ${fmt(m.kcal)} kcal/día · Gasto ${fmt(p.gasto)} kcal · P ${fmt(m.p)} g · C ${fmt(m.c)} g · G ${fmt(m.g)} g`;
}

// Anillo del héroe: arcos proporcionales a las kcal de cada macro
function anilloSVG() {
  const m = metas(), pc = pctMacros(m);
  const R = 108, L = 2 * Math.PI * R, hueco = 6;
  const tramos = [[pc.p, '#cfe6b0'], [pc.c, '#e8ad92'], [pc.g, '#c9b8e8']];
  let ini = 0;
  const arcos = tramos.map(([v, col]) => {
    const largo = Math.max(0, v / 100 * L - hueco);
    const s = `<circle cx="160" cy="160" r="${R}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round"
      stroke-dasharray="${largo} ${L}" stroke-dashoffset="${-ini}" transform="rotate(-90 160 160)"/>`;
    ini += v / 100 * L; return s;
  }).join('');
  return `<svg class="anillo" width="320" height="320" viewBox="0 0 320 320" role="img" aria-label="${fmt(m.kcal)} kcal de objetivo">
    <circle cx="160" cy="160" r="158" fill="rgba(255,255,255,.06)"/>
    <circle cx="160" cy="160" r="132" fill="rgba(255,255,255,.07)"/>
    <circle cx="160" cy="160" r="102" fill="#1d4332"/>
    ${arcos}
    <text x="160" y="168" text-anchor="middle" font-size="54" font-weight="800" fill="#fff" letter-spacing="-1">${fmt(m.kcal)}</text>
    <text x="160" y="200" text-anchor="middle" font-size="17" fill="#e3ece5">kcal de objetivo</text>
  </svg>`;
}

/* ================= Calculadora ================= */
function renderCalc() {
  const p = S.perfil;
  const el = $('#tab-calc');
  el.innerHTML = `
  <div class="heroe">
    <div class="texto">
      <div class="antetitulo">Mi alimentación</div>
      <h2>Tu plan nutricional</h2>
      <p>Organiza tus comidas, revisa tus metas y lleva un registro a tu ritmo.</p>
      <div class="acciones">
        <button class="btn claro" id="irMenu">Ver menú del día</button>
        <button class="btn contorno" id="irRegistro">Registrar mi día</button>
      </div>
    </div>
    <div id="anilloHeroe"></div>
  </div>

  <div class="titulo-seccion"><h2>Mis metas diarias</h2><p>Edita tus datos y la distribución de tus macros.</p></div>

  <div class="rejilla r2">
    <div class="tarjeta">
      <h2>Calculadora de calorías y macros</h2>
      <div class="campos" style="grid-template-columns:1fr 1fr">
        <label class="campo"><b>Peso (kg)</b><input type="number" data-p="peso" min="30" max="300" step="0.1"></label>
        <label class="campo"><b>Edad (años)</b><input type="number" data-p="edad" min="10" max="100" step="1"></label>
        <label class="campo"><b>Gasto diario (kcal)</b><input type="number" data-p="gasto" min="800" max="6000" step="10"></label>
        <label class="campo"><b>Objetivo diario (kcal)</b><input type="number" data-p="kcal" min="800" max="6000" step="10"></label>
      </div>
      <div class="campos" style="grid-template-columns:1fr 1fr 1fr;margin-top:14px">
        <label class="campo"><b>Proteínas (%)</b><input type="number" data-p="pctP" min="0" max="100" step="1"></label>
        <label class="campo"><b>Carbohidratos (%)</b><input type="number" data-p="pctC" min="0" max="100" step="1"></label>
        <label class="campo"><b>Grasas (%)</b><input type="number" data-p="pctG" min="0" max="100" step="1"></label>
      </div>
      <div class="campos" style="grid-template-columns:1fr 1fr;margin-top:14px">
        <label class="campo"><b>Objetivo</b><select data-p="objetivo">${Object.entries(OBJETIVOS).map(([k, o]) => `<option value="${k}">${o.nombre}</option>`).join('')}</select></label>
        <label class="campo"><b>Déficit (−) / superávit (+)</b><input type="number" id="campoDif" step="10"></label>
        <label class="campo"><b>Género</b><select data-p="sexo"><option value="F">Femenino</option><option value="M">Masculino</option><option value="O">Prefiero no indicarlo</option></select></label>
        <label class="campo"><b>Estatura (cm)</b><input type="number" data-p="estatura" min="100" max="230" step="0.5"></label>
        <label class="campo" style="grid-column:1/-1"><b>Nivel de actividad</b><select data-p="actividad">${ACTIVIDAD.map(([v, t]) => `<option value="${v}">${t} (×${v})</option>`).join('')}</select></label>
      </div>
      <div id="calcEstimado" class="ayuda"></div>
      <div class="acciones" style="margin-top:12px">
        <button class="btn mini" id="usarEstimado">Usar gasto estimado</button>
        <button class="btn mini" id="aplicarObjetivo">Aplicar sugerencia del objetivo</button>
        <span class="espacio"></span>
        <button class="btn mini" id="registrarAjuste">📝 Registrar este ajuste</button>
      </div>
    </div>
    <div class="tarjeta">
      <h2>Objetivo diario</h2>
      <div id="calcObjetivo"></div>
      <div id="calcMacros"></div>
    </div>
  </div>

  <div class="tarjeta">
    <div class="acciones"><h2 style="margin:0">Tiempos de comida</h2><span class="espacio"></span><button class="btn mini" id="agregarTiempo">+ Tiempo</button><button class="btn mini" id="restablecerTiempos">4 tiempos por defecto</button></div>
    <div class="tabla-scroll" style="margin-top:10px"><table id="tablaTiempos"></table></div>
    <p class="ayuda">El tipo define qué alimentos usa el generador: Desayuno, Plato fuerte (almuerzo/cena) o Merienda.</p>
  </div>`;
  $('#irMenu').onclick = () => irA('menu');
  $('#irRegistro').onclick = () => irA('registro');

  $$('[data-p]', el).forEach(inp => {
    inp.value = p[inp.dataset.p];
    inp.addEventListener('input', () => {
      const k = inp.dataset.p;
      p[k] = inp.tagName === 'SELECT' && k !== 'actividad' ? inp.value : num(inp.value);
      guardar(); actualizarCalc();
    });
  });
  $('#campoDif').addEventListener('input', e => {
    p.kcal = Math.round(num(p.gasto) + num(e.target.value));
    $('[data-p=kcal]').value = p.kcal; guardar(); actualizarCalc(true);
  });
  $('#usarEstimado').onclick = () => {
    p.gasto = Math.round(gastoEstimado() / 10) * 10; $('[data-p=gasto]').value = p.gasto; guardar(); actualizarCalc(); aviso('Gasto actualizado con la estimación');
  };
  $('#aplicarObjetivo').onclick = () => {
    const o = OBJETIVOS[p.objetivo];
    p.kcal = Math.round(num(p.gasto) * (1 + o.factor) / 10) * 10;
    $('[data-p=kcal]').value = p.kcal; guardar(); actualizarCalc(); aviso(`${o.nombre}: ${fmt(p.kcal)} kcal`);
  };
  $('#registrarAjuste').onclick = () => {
    const motivo = prompt('Motivo del ajuste (opcional):', '') ;
    if (motivo === null) return;
    S.ajustes.unshift({ id: uid(), fecha: hoyISO(), descripcion: descripcionPlan(), motivo });
    guardar(); aviso('Ajuste registrado en "Registro y ajustes"');
  };
  $('#agregarTiempo').onclick = () => {
    p.tiempos.push({ id: uid(), nombre: 'Merienda', pct: 0, tipo: 'M' }); guardar(); renderTiempos(); actualizarCalc();
  };
  $('#restablecerTiempos').onclick = () => {
    if (!confirm('¿Volver a Desayuno 30%, Almuerzo 35%, Merienda 10%, Cena 25%?')) return;
    p.tiempos = clon(TIEMPOS_BASE); guardar(); renderTiempos(); actualizarCalc();
  };
  renderTiempos();
  actualizarCalc();
}

function descripcionPlan() {
  const p = S.perfil;
  return `Gasto ${fmt(p.gasto)} kcal → objetivo ${fmt(p.kcal)} kcal · P${fmt(p.pctP)} / C${fmt(p.pctC)} / G${fmt(p.pctG)} · ` +
    p.tiempos.map(t => `${t.nombre} ${fmt(t.pct)}%`).join(', ') + ` · peso ${fmt(p.peso, 1)} kg`;
}

function renderTiempos() {
  const p = S.perfil;
  const tb = $('#tablaTiempos');
  tb.innerHTML = `<thead><tr><th>Nombre</th><th>Tipo</th><th class="n">%</th><th class="n">kcal</th><th class="n p">P (g)</th><th class="n c">C (g)</th><th class="n g">G (g)</th><th></th></tr></thead>
    <tbody>${p.tiempos.map((t, i) => `<tr data-i="${i}">
      <td><input data-t="nombre" value="${esc(t.nombre)}" style="width:120px"></td>
      <td><select data-t="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${t.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td class="n"><input type="number" data-t="pct" value="${t.pct}" step="1" min="0" max="100" style="width:64px"></td>
      <td class="n" data-o="kcal"></td><td class="n" data-o="p"></td><td class="n" data-o="c"></td><td class="n" data-o="g"></td>
      <td><button class="btn mini peligro" data-quitar="${i}" title="Quitar">✕</button></td></tr>`).join('')}
    <tr class="total"><td colspan="2">Total</td><td class="n" id="sumaPct"></td><td class="n" id="sumaKcal"></td><td colspan="4"></td></tr></tbody>`;
  $$('tr[data-i]', tb).forEach(tr => {
    const t = p.tiempos[+tr.dataset.i];
    $$('[data-t]', tr).forEach(inp => inp.addEventListener('input', () => {
      t[inp.dataset.t] = inp.dataset.t === 'pct' ? num(inp.value) : inp.value; guardar(); actualizarCalc();
    }));
  });
  $$('[data-quitar]', tb).forEach(b => b.onclick = () => {
    if (p.tiempos.length <= 1) return aviso('Debe quedar al menos un tiempo de comida');
    p.tiempos.splice(+b.dataset.quitar, 1); guardar(); renderTiempos(); actualizarCalc();
  });
}

function actualizarCalc(desdeDif = false) {
  const p = S.perfil, m = metas();
  const est = gastoEstimado();
  $('#calcEstimado').innerHTML = `Tasa metabólica basal (Mifflin-St Jeor): <b>${fmt(tmb())} kcal</b> · Gasto estimado con tu actividad: <b>${fmt(est)} kcal</b>. ` +
    `Puedes usar este valor o dejar tu gasto propio (${fmt(p.gasto)} kcal).`;
  const dif = num(p.kcal) - num(p.gasto);
  if (!desdeDif) $('#campoDif').value = Math.round(dif);
  const semanal = dif * 7 / 7700;
  const pctDef = p.gasto ? dif / p.gasto * 100 : 0;
  let alertas = '';
  if (num(p.kcal) < 1200) alertas += `<div class="alerta roja">Menos de 1200 kcal/día: conviene hacerlo solo con acompañamiento profesional.</div>`;
  if (pctDef < -25) alertas += `<div class="alerta">El déficit es mayor al 25% del gasto; puede ser difícil de sostener.</div>`;
  $('#calcObjetivo').innerHTML = `
    <div class="cifra">${fmt(p.kcal)} <small>kcal</small></div>
    <p style="font-size:16px;color:var(--suave);margin:4px 0 18px">${fmt(Math.abs(dif))} kcal de ${dif <= 0 ? 'déficit' : 'superávit'} frente a tu gasto diario
      <span class="chip">${fmt(Math.abs(pctDef), 1)}%</span></p>`;
  const sumaPct = num(p.pctP) + num(p.pctC) + num(p.pctG);
  const gkg = num(p.peso) ? m.p / num(p.peso) : 0;
  $('#calcMacros').innerHTML = `
    ${barraMacros(m)}
    <div class="kpis" style="margin-top:16px">
      <div class="kpi prot"><div class="et">Proteínas</div><div class="va">${fmt(m.p, 1)} g</div><div class="de">${fmt(m.p * 4)} kcal · ${fmt(gkg, 2)} g/kg</div></div>
      <div class="kpi carb"><div class="et">Carbohidratos</div><div class="va">${fmt(m.c, 1)} g</div><div class="de">${fmt(m.c * 4)} kcal</div></div>
      <div class="kpi gras"><div class="et">Grasas</div><div class="va">${fmt(m.g, 1)} g</div><div class="de">${fmt(m.g * 9)} kcal</div></div>
    </div>
    <div class="kpis" style="margin-top:12px">
      <div class="kpi"><div class="et">Cambio estimado</div><div class="va">${semanal <= 0 ? '−' : '+'}${fmt(Math.abs(semanal), 2)} kg</div><div class="de">por semana (≈ ${fmt(Math.abs(semanal) * 4.3, 1)} kg/mes)</div></div>
      <div class="kpi"><div class="et">Tiempos de comida</div><div class="va">${p.tiempos.length}</div><div class="de">${p.tiempos.map(t => esc(t.nombre)).join(' · ')}</div></div>
    </div>
    ${alertas}
    ${Math.round(sumaPct) !== 100 ? `<div class="alerta roja">Los porcentajes suman ${fmt(sumaPct)}%; deben sumar 100%.</div>` : ''}`;
  $('#anilloHeroe').innerHTML = anilloSVG();
  // Tabla de tiempos
  let suma = 0, sumaK = 0;
  $$('#tablaTiempos tr[data-i]').forEach(tr => {
    const t = p.tiempos[+tr.dataset.i]; if (!t) return;
    const mt = metaTiempo(t); suma += num(t.pct); sumaK += mt.kcal;
    $('[data-o=kcal]', tr).textContent = fmt(mt.kcal);
    $('[data-o=p]', tr).textContent = fmt(mt.p, 1);
    $('[data-o=c]', tr).textContent = fmt(mt.c, 1);
    $('[data-o=g]', tr).textContent = fmt(mt.g, 1);
  });
  const sp = $('#sumaPct');
  if (sp) { sp.innerHTML = `<span class="chip ${Math.round(suma) === 100 ? 'ok' : 'alto'}">${fmt(suma)}%</span>`; $('#sumaKcal').textContent = fmt(sumaK); }
  renderCabecera();
}

/* ================= Menú del día ================= */
function opcionesAlimentos(sel, snap) {
  let html = '';
  if (sel && !alimento(sel) && snap) html += `<option value="${esc(sel)}" selected>${esc(snap.nombre)} (eliminado del catálogo)</option>`;
  for (const [cat, nombre] of Object.entries(CATS)) {
    const lista = S.alimentos.filter(a => a.cat === cat);
    if (!lista.length) continue;
    html += `<optgroup label="${nombre}">${lista.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.nombre)}</option>`).join('')}</optgroup>`;
  }
  return html;
}

function renderMenu() {
  const el = $('#tab-menu');
  if (!S.borrador) { S.borrador = nuevoMenu(); guardar(); }
  const b = S.borrador, m = metas(), tot = totMenu(b);
  const editando = b.id && S.menus.find(x => x.id === b.id);
  el.innerHTML = `
  <div class="tarjeta no-imprimir">
    <div class="acciones">
      <button class="btn prim" id="genTodo">🎲 Generar menú nuevo</button>
      <button class="btn" id="menuVacio">Menú en blanco</button>
      <span class="espacio"></span>
      <input id="nombreMenu" placeholder="Nombre del menú (ej. Opción A — pollo)" value="${esc(b.nombre)}" style="width:280px">
      <button class="btn prim" id="guardarMenu">💾 ${editando ? 'Guardar cambios' : 'Guardar menú'}</button>
      ${editando ? '<button class="btn" id="guardarComoNuevo">Guardar como nuevo</button>' : ''}
      <button class="btn" id="imprimirMenu">🖨️ Imprimir</button>
    </div>
    ${editando ? `<p class="ayuda">Editando el menú guardado «${esc(editando.nombre)}».</p>` : '<p class="ayuda">El generador arma cada tiempo con alimentos del catálogo y ajusta las porciones para acercarse a las metas. Todo se puede cambiar.</p>'}
  </div>
  <div class="solo-imprimir"><h2>${esc(b.nombre || 'Menú del día')} — ${fmt(tot.kcal)} kcal</h2></div>

  <div class="rejilla" style="grid-template-columns:minmax(0,1fr) 320px">
    <div id="comidas"></div>
    <div>
      <div class="tarjeta" style="position:sticky;top:120px">
        <h3>Total del día</h3>
        <div class="kpi verde" style="margin-bottom:10px"><div class="et">Calorías</div><div class="va">${fmt(tot.kcal)} <span style="font-size:14px;font-weight:400">/ ${fmt(m.kcal)}</span></div><div class="de">${chipDif(tot.kcal, m.kcal)}</div></div>
        ${progreso('<span class="p">Proteínas</span>', tot.p, m.p, 'var(--prot)')}
        ${progreso('<span class="c">Carbohidratos</span>', tot.c, m.c, 'var(--carb)')}
        ${progreso('<span class="g">Grasas</span>', tot.g, m.g, 'var(--gras)')}
        <div style="margin-top:12px">${barraMacros(tot)}${leyendaMacros(tot)}</div>
        <h3 style="margin-top:16px">Por tiempo de comida</h3>
        <table><thead><tr><th>Tiempo</th><th class="n">kcal</th><th class="n">Meta</th></tr></thead><tbody>
        ${b.comidas.map(cm => { const t = totComida(cm), mt = metaTiempo(cm); return `<tr><td>${esc(cm.nombre)}</td><td class="n">${fmt(t.kcal)}</td><td class="n"><span class="chip ${estadoDif(t.kcal, mt.kcal, 0.1)}">${fmt(mt.kcal)}</span></td></tr>`; }).join('')}
        </tbody></table>
      </div>
    </div>
  </div>`;

  const cont = $('#comidas');
  cont.innerHTML = b.comidas.map((cm, ci) => {
    const t = totComida(cm), mt = metaTiempo(cm);
    return `<div class="comida" data-ci="${ci}">
      <div class="comida-cab">
        <h3>${esc(cm.nombre)}</h3>
        <span class="chip">${TIPOS[cm.tipo] || ''} · ${fmt(cm.pct)}%</span>
        <span class="espacio"></span>
        <span><b>${fmt(t.kcal)}</b> / ${fmt(mt.kcal)} kcal ${chipDif(t.kcal, mt.kcal)}</span>
      </div>
      <div class="tabla-scroll"><table>
        <thead><tr><th>Alimento</th><th class="n">Porciones</th><th>Porción</th><th class="n">kcal</th><th class="n p">P</th><th class="n c">C</th><th class="n g">G</th><th class="no-imprimir"></th></tr></thead>
        <tbody>
        ${cm.items.map((it, ii) => { const n = nutItem(it); return `<tr data-ii="${ii}">
          <td><select data-campo="aid">${opcionesAlimentos(it.aid, it.snap)}</select></td>
          <td class="n"><input type="number" data-campo="cant" value="${it.cant}" step="0.25" min="0"></td>
          <td style="color:var(--suave);font-size:12.5px">${motivoNoDeseado(it.snap) ? '<span class="chip alto" title="Está en tu lista de no deseados">no deseado</span> ' : ''}${esc(it.snap.porcion)}${it.snap.gramos ? ` · ≈${fmt(it.snap.gramos * it.cant)} g` : ''}</td>
          <td class="n">${fmt(n.kcal)}</td><td class="n">${fmt(n.p, 1)}</td><td class="n">${fmt(n.c, 1)}</td><td class="n">${fmt(n.g, 1)}</td>
          <td class="no-imprimir"><button class="btn mini peligro" data-borrar title="Quitar">✕</button></td></tr>`; }).join('')}
        ${cm.items.length ? '' : '<tr><td colspan="8" class="vacio">Sin alimentos</td></tr>'}
        <tr class="total"><td colspan="3">Total ${esc(cm.nombre)} <span style="font-weight:400;color:var(--suave)">(meta P ${fmt(mt.p)} · C ${fmt(mt.c)} · G ${fmt(mt.g)} g)</span></td>
          <td class="n">${fmt(t.kcal)}</td><td class="n">${fmt(t.p, 1)}</td><td class="n">${fmt(t.c, 1)}</td><td class="n">${fmt(t.g, 1)}</td><td class="no-imprimir"></td></tr>
        </tbody></table></div>
      <div class="pie no-imprimir">
        <button class="btn mini" data-agregar>+ Alimento</button>
        <button class="btn mini" data-regenerar>🎲 Otra opción para ${esc(cm.nombre.toLowerCase())}</button>
        <button class="btn mini" data-ajustar title="Escala todas las porciones para llegar a la meta de calorías">⚖️ Ajustar a ${fmt(mt.kcal)} kcal</button>
        <span class="espacio"></span>
        <div style="width:200px">${barraMacros(t)}</div>
      </div>
    </div>`;
  }).join('');

  $$('.comida', cont).forEach(div => {
    const cm = b.comidas[+div.dataset.ci];
    $$('tr[data-ii]', div).forEach(tr => {
      const it = cm.items[+tr.dataset.ii];
      $('[data-campo=aid]', tr).onchange = e => { const a = alimento(e.target.value); if (a) { it.aid = a.id; it.snap = snapDe(a); } guardar(); renderMenu(); };
      $('[data-campo=cant]', tr).onchange = e => { it.cant = Math.max(0, num(e.target.value)); guardar(); renderMenu(); };
      $('[data-borrar]', tr).onclick = () => { cm.items.splice(+tr.dataset.ii, 1); guardar(); renderMenu(); };
    });
    $('[data-agregar]', div).onclick = () => {
      const a = S.alimentos.find(x => (x.tiempos || '').includes(cm.tipo)) || S.alimentos[0];
      if (!a) return aviso('El catálogo de alimentos está vacío');
      cm.items.push({ id: uid(), aid: a.id, cant: 1, snap: snapDe(a) }); guardar(); renderMenu();
    };
    $('[data-regenerar]', div).onclick = () => {
      const otros = b.comidas.filter(x => x !== cm).flatMap(x => x.items.map(i => i.aid));
      cm.items = generarItems(cm, [...otros, ...cm.items.map(i => i.aid)]); guardar(); renderMenu();
    };
    $('[data-ajustar]', div).onclick = () => {
      const t = totComida(cm), mt = metaTiempo(cm);
      if (!t.kcal) return;
      const f = mt.kcal / t.kcal;
      cm.items.forEach(it => { it.cant = Math.max(0.25, Math.round(it.cant * f * 4) / 4); });
      guardar(); renderMenu();
    };
  });

  $('#nombreMenu').oninput = e => { b.nombre = e.target.value; guardar(); };
  $('#genTodo').onclick = () => {
    if (b.comidas.some(c => c.items.length) && !b.id && !confirm('¿Reemplazar el menú actual (no guardado) por uno nuevo?')) return;
    S.borrador = nuevoMenu(); guardar(); renderMenu(); aviso('Menú generado');
  };
  $('#menuVacio').onclick = () => {
    if (b.comidas.some(c => c.items.length) && !confirm('¿Empezar un menú en blanco?')) return;
    S.borrador = nuevoMenu(true); guardar(); renderMenu();
  };
  $('#guardarMenu').onclick = () => guardarBorrador(false);
  if (editando) $('#guardarComoNuevo').onclick = () => guardarBorrador(true);
  $('#imprimirMenu').onclick = imprimir;
}

function guardarBorrador(comoNuevo) {
  const b = S.borrador;
  let nombre = (b.nombre || '').trim();
  if (!nombre || (comoNuevo && S.menus.some(m => m.nombre === nombre))) {
    nombre = prompt('Nombre para este menú:', nombre ? nombre + ' (copia)' : `Opción ${String.fromCharCode(65 + S.menus.length % 26)}`);
    if (!nombre) return;
  }
  b.nombre = nombre;
  const ahora = new Date().toISOString();
  const existente = !comoNuevo && b.id && S.menus.find(m => m.id === b.id);
  if (existente) {
    Object.assign(existente, clon(b), { modificado: ahora });
  } else {
    b.id = uid();
    S.menus.push(Object.assign(clon(b), { creado: ahora, modificado: ahora }));
  }
  guardar(); renderMenu(); aviso(`Menú «${nombre}» guardado`);
}

/* ================= Mis menús y comparación ================= */
function renderMenus() {
  const el = $('#tab-menus'), m = metas();
  S.comparar = S.comparar.filter(id => S.menus.some(x => x.id === id));
  if (!S.menus.length) {
    el.innerHTML = `<div class="tarjeta vacio">Aún no hay menús guardados. Genera uno en <b>Menú del día</b> y presiona <b>Guardar menú</b>.</div>`;
    return;
  }
  el.innerHTML = `
  <div class="tarjeta">
    <div class="acciones"><h2 style="margin:0">Menús guardados (${S.menus.length})</h2><span class="espacio"></span>
      <span class="ayuda" style="margin:0">Marca hasta 4 para compararlos.</span></div>
    <div class="lista-menus" style="margin-top:12px">
    ${S.menus.map(mn => {
      const t = totMenu(mn), sel = S.comparar.includes(mn.id);
      return `<div class="menu-card ${sel ? 'sel' : ''}" data-id="${mn.id}">
        <div class="acciones"><input type="checkbox" data-comp ${sel ? 'checked' : ''} title="Comparar"><h4 style="flex:1">${esc(mn.nombre)}</h4></div>
        <div style="font-size:20px;font-weight:700">${fmt(t.kcal)} kcal ${chipDif(t.kcal, m.kcal)}</div>
        <div style="font-size:12.5px;margin:4px 0 6px"><span class="p">P ${fmt(t.p)} g</span> · <span class="c">C ${fmt(t.c)} g</span> · <span class="g">G ${fmt(t.g)} g</span></div>
        ${barraMacros(t)}
        <div class="ayuda">${mn.comidas.map(c => esc(c.nombre)).join(' · ')} — modificado ${fechaLarga((mn.modificado || '').slice(0, 10))}</div>
        <div class="acciones">
          <button class="btn mini prim" data-abrir>Abrir / editar</button>
          <button class="btn mini" data-dup>Duplicar</button>
          <button class="btn mini" data-ren>Renombrar</button>
          <button class="btn mini peligro" data-del>Eliminar</button>
        </div></div>`;
    }).join('')}
    </div>
  </div>
  <div class="tarjeta" id="comparacion"></div>`;

  $$('.menu-card', el).forEach(card => {
    const mn = S.menus.find(x => x.id === card.dataset.id);
    $('[data-comp]', card).onchange = e => {
      if (e.target.checked) {
        if (S.comparar.length >= 4) { e.target.checked = false; return aviso('Máximo 4 menús a la vez'); }
        S.comparar.push(mn.id);
      } else S.comparar = S.comparar.filter(id => id !== mn.id);
      guardar(); renderMenus();
    };
    $('[data-abrir]', card).onclick = () => { S.borrador = clon(mn); guardar(); irA('menu'); };
    $('[data-dup]', card).onclick = () => {
      const copia = Object.assign(clon(mn), { id: uid(), nombre: mn.nombre + ' (copia)', creado: new Date().toISOString(), modificado: new Date().toISOString() });
      S.menus.push(copia); guardar(); renderMenus();
    };
    $('[data-ren]', card).onclick = () => {
      const n = prompt('Nuevo nombre:', mn.nombre); if (!n) return;
      mn.nombre = n.trim(); if (S.borrador && S.borrador.id === mn.id) S.borrador.nombre = mn.nombre; guardar(); renderMenus();
    };
    $('[data-del]', card).onclick = () => {
      if (!confirm(`¿Eliminar el menú «${mn.nombre}»?`)) return;
      S.menus = S.menus.filter(x => x !== mn);
      if (S.borrador && S.borrador.id === mn.id) S.borrador.id = null;
      guardar(); renderMenus();
    };
  });
  renderComparacion();
}

function renderComparacion() {
  const el = $('#comparacion'), m = metas();
  const sel = S.comparar.map(id => S.menus.find(x => x.id === id)).filter(Boolean);
  if (!sel.length) { el.innerHTML = `<h2>Comparación</h2><p class="vacio">Marca dos o más menús arriba para compararlos lado a lado.</p>`; return; }
  const tots = sel.map(totMenu);
  // El mejor = menor error frente a las metas del día
  const errores = tots.map(t => errorAjuste(t, m));
  const iMejor = errores.indexOf(Math.min(...errores));
  const nTiempos = Math.max(...sel.map(x => x.comidas.length));
  let filas = '';
  for (let i = 0; i < nTiempos; i++) {
    const nombre = sel.map(x => x.comidas[i] && x.comidas[i].nombre).find(Boolean) || `Tiempo ${i + 1}`;
    filas += `<tr><td><b>${esc(nombre)}</b></td>${sel.map(x => {
      const cm = x.comidas[i]; if (!cm) return '<td>—</td>';
      const t = totComida(cm);
      return `<td><b>${fmt(t.kcal)} kcal</b><div style="font-size:12px"><span class="p">P ${fmt(t.p)}</span> · <span class="c">C ${fmt(t.c)}</span> · <span class="g">G ${fmt(t.g)}</span></div>
        <div class="ayuda" style="margin-top:2px">${cm.items.map(it => `${esc(it.snap.nombre)} ×${fmt(it.cant, 2)}`).join(', ') || '—'}</div></td>`;
    }).join('')}</tr>`;
  }
  const fila = (et, f) => `<tr class="total"><td>${et}</td>${sel.map((x, j) => `<td class="${j === iMejor && sel.length > 1 ? 'mejor' : ''}">${f(tots[j], j)}</td>`).join('')}</tr>`;
  el.innerHTML = `<h2>Comparación</h2>
  <div class="tabla-scroll"><table>
    <thead><tr><th style="width:140px"></th>${sel.map((x, j) => `<th>${esc(x.nombre)} ${j === iMejor && sel.length > 1 ? '<span class="chip ok">más cercano a la meta</span>' : ''}</th>`).join('')}</tr></thead>
    <tbody>${filas}
    ${fila('Calorías del día', t => `${fmt(t.kcal)} kcal ${chipDif(t.kcal, m.kcal)}`)}
    ${fila('<span class="p">Proteínas</span>', t => `${fmt(t.p)} g <span class="chip ${estadoDif(t.p, m.p, 0.1)}">meta ${fmt(m.p)}</span>`)}
    ${fila('<span class="c">Carbohidratos</span>', t => `${fmt(t.c)} g <span class="chip ${estadoDif(t.c, m.c, 0.1)}">meta ${fmt(m.c)}</span>`)}
    ${fila('<span class="g">Grasas</span>', t => `${fmt(t.g)} g <span class="chip ${estadoDif(t.g, m.g, 0.1)}">meta ${fmt(m.g)}</span>`)}
    ${fila('Distribución', t => barraMacros(t) + leyendaMacros(t))}
    </tbody></table></div>
  <p class="ayuda">Verde = dentro de ±7% (calorías) o ±10% (macros) de la meta; amarillo = por debajo; rojo = por encima.</p>`;
}

/* ================= Lista de compras ================= */
function renderCompras() {
  const el = $('#tab-compras'), C = S.compras;
  const grupos = {};
  C.items.forEach(it => { (grupos[it.cat || 'otro'] ||= []).push(it); });
  const comprados = C.items.filter(i => i.hecho).length;
  el.innerHTML = `
  <div class="rejilla" style="grid-template-columns:340px minmax(0,1fr)">
    <div class="no-imprimir">
      <div class="tarjeta">
        <h3>Generar desde menús</h3>
        ${S.menus.length ? S.menus.map(mn => `<div class="dias-menu"><span>${esc(mn.nombre)}</span><input type="number" min="0" step="1" data-dias="${mn.id}" value="${C.dias[mn.id] || 0}"> <small>días</small></div>`).join('')
          : '<p class="ayuda">Guarda menús primero para generar la lista automáticamente.</p>'}
        <div class="acciones" style="margin-top:10px">
          <button class="btn prim" id="genLista" ${S.menus.length ? '' : 'disabled'}>Reemplazar lista</button>
          <button class="btn" id="sumarLista" ${S.menus.length ? '' : 'disabled'}>Sumar a la lista</button>
        </div>
        <p class="ayuda">Indica cuántos días vas a repetir cada menú en la semana.</p>
      </div>
      <div class="tarjeta">
        <h3>Agregar artículo</h3>
        <div class="campos" style="grid-template-columns:1fr">
          <input id="nuevoNom" placeholder="Artículo (ej. limones, especias)">
          <input id="nuevoCant" placeholder="Cantidad (ej. 6 unidades)">
          <select id="nuevoCat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${k === 'otro' ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <button class="btn" id="agregarArt">+ Agregar</button>
        </div>
      </div>
      <div class="tarjeta">
        <h3>Listas guardadas (reutilizables)</h3>
        ${C.plantillas.length ? C.plantillas.map(pl => `<div class="dias-menu" data-pl="${pl.id}"><span>${esc(pl.nombre)} <small style="color:var(--suave)">(${pl.items.length})</small></span>
          <button class="btn mini" data-cargar>Usar</button><button class="btn mini peligro" data-quitarpl>✕</button></div>`).join('') : '<p class="ayuda">Guarda la lista actual para volver a usarla otra semana.</p>'}
        <button class="btn" id="guardarPlantilla" style="margin-top:10px" ${C.items.length ? '' : 'disabled'}>💾 Guardar lista actual</button>
      </div>
    </div>
    <div class="tarjeta">
      <div class="acciones no-imprimir">
        <h2 style="margin:0">Lista de compras</h2><span class="chip">${comprados} / ${C.items.length} comprados</span>
        <span class="espacio"></span>
        <button class="btn mini" id="desmarcar">Desmarcar todo</button>
        <button class="btn mini" id="quitarComprados">Quitar comprados</button>
        <button class="btn mini" id="copiarLista">Copiar texto</button>
        <button class="btn mini" id="imprimirLista">🖨️ Imprimir</button>
        <button class="btn mini peligro" id="vaciarLista">Vaciar</button>
      </div>
      <div class="solo-imprimir"><h2>Lista de compras — ${fechaLarga(hoyISO())}</h2></div>
      ${C.items.length ? Object.entries(CATS).filter(([k]) => grupos[k]).map(([k, v]) => `<div class="grupo-compra"><h4>${v}</h4>
        ${grupos[k].map(it => `<div class="item-compra ${it.hecho ? 'hecho' : ''}" data-it="${it.id}">
          <input type="checkbox" ${it.hecho ? 'checked' : ''}><span class="nom">${esc(it.nombre)}</span>
          <input class="cant" value="${esc(it.cantidad)}" style="width:230px">
          <button class="btn mini peligro no-imprimir" data-x>✕</button></div>`).join('')}</div>`).join('')
        : '<p class="vacio">La lista está vacía. Genérala desde tus menús o agrega artículos.</p>'}
    </div>
  </div>`;

  $$('[data-dias]', el).forEach(inp => inp.onchange = () => { C.dias[inp.dataset.dias] = Math.max(0, Math.round(num(inp.value))); guardar(); });
  const generar = reemplazar => {
    const acum = new Map();
    for (const mn of S.menus) {
      const d = num(C.dias[mn.id]); if (!d) continue;
      for (const cm of mn.comidas) for (const it of cm.items) {
        const k = it.aid || it.snap.nombre;
        const x = acum.get(k) || { nombre: it.snap.nombre, cat: it.snap.cat, porcion: it.snap.porcion, porciones: 0, gramos: 0 };
        x.porciones += it.cant * d; x.gramos += (it.snap.gramos || 0) * it.cant * d;
        acum.set(k, x);
      }
    }
    if (!acum.size) return aviso('Indica al menos 1 día en algún menú');
    if (reemplazar) {
      if (C.items.length && !confirm('¿Reemplazar la lista actual?')) return;
      C.items = [];
    }
    for (const x of acum.values()) {
      const cantidad = `${fmt(x.porciones, 2)} × ${x.porcion}${x.gramos ? ` (≈ ${fmt(x.gramos)} g)` : ''}`;
      const previo = !reemplazar && C.items.find(i => i.nombre === x.nombre);
      if (previo) previo.cantidad += ` + ${cantidad}`;
      else C.items.push({ id: uid(), nombre: x.nombre, cat: x.cat, cantidad, hecho: false });
    }
    guardar(); renderCompras(); aviso('Lista generada');
  };
  if (S.menus.length) { $('#genLista').onclick = () => generar(true); $('#sumarLista').onclick = () => generar(false); }
  $('#agregarArt').onclick = () => {
    const n = $('#nuevoNom').value.trim(); if (!n) return aviso('Escribe el artículo');
    C.items.push({ id: uid(), nombre: n, cat: $('#nuevoCat').value, cantidad: $('#nuevoCant').value.trim(), hecho: false });
    guardar(); renderCompras();
  };
  $$('.item-compra', el).forEach(row => {
    const it = C.items.find(i => i.id === row.dataset.it);
    $('input[type=checkbox]', row).onchange = e => { it.hecho = e.target.checked; guardar(); renderCompras(); };
    $('.cant', row).onchange = e => { it.cantidad = e.target.value; guardar(); };
    $('[data-x]', row).onclick = () => { C.items = C.items.filter(i => i !== it); guardar(); renderCompras(); };
  });
  $('#desmarcar').onclick = () => { C.items.forEach(i => i.hecho = false); guardar(); renderCompras(); };
  $('#quitarComprados').onclick = () => { C.items = C.items.filter(i => !i.hecho); guardar(); renderCompras(); };
  $('#vaciarLista').onclick = () => { if (C.items.length && confirm('¿Vaciar la lista?')) { C.items = []; guardar(); renderCompras(); } };
  $('#imprimirLista').onclick = imprimir;
  $('#copiarLista').onclick = async () => {
    const txt = Object.entries(CATS).filter(([k]) => grupos[k]).map(([k, v]) => `${v.toUpperCase()}\n` + grupos[k].map(i => `☐ ${i.nombre} — ${i.cantidad}`).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(txt); aviso('Lista copiada'); } catch { prompt('Copia la lista:', txt); }
  };
  $('#guardarPlantilla').onclick = () => {
    const n = prompt('Nombre de la lista:', `Lista semana ${fechaLarga(hoyISO())}`); if (!n) return;
    C.plantillas.push({ id: uid(), nombre: n, items: clon(C.items).map(i => ({ ...i, hecho: false })) });
    guardar(); renderCompras(); aviso('Lista guardada');
  };
  $$('[data-pl]', el).forEach(row => {
    const pl = C.plantillas.find(p => p.id === row.dataset.pl);
    $('[data-cargar]', row).onclick = () => {
      if (C.items.length && !confirm(`¿Reemplazar la lista actual por «${pl.nombre}»?`)) return;
      C.items = clon(pl.items).map(i => ({ ...i, id: uid(), hecho: false })); guardar(); renderCompras();
    };
    $('[data-quitarpl]', row).onclick = () => { if (confirm(`¿Eliminar «${pl.nombre}»?`)) { C.plantillas = C.plantillas.filter(p => p !== pl); guardar(); renderCompras(); } };
  });
}

/* ================= Registro y ajustes ================= */
let registroEditando = null;
const pctCumpl = r => r.comidas && r.comidas.length ? r.comidas.filter(Boolean).length / r.comidas.length * 100 : 0;

function promedioCumpl(dias) {
  const desde = new Date(); desde.setDate(desde.getDate() - dias + 1);
  const lim = desde.toISOString().slice(0, 10);
  const l = S.registro.filter(r => r.fecha >= lim);
  return l.length ? { pct: l.reduce((a, r) => a + pctCumpl(r), 0) / l.length, n: l.length } : null;
}

function graficoPeso(pts, meta) {
  if (pts.length < 2) return '<p class="vacio">Registra tu peso en al menos 2 fechas para ver la tendencia.</p>';
  const W = 560, H = 200, pad = { l: 44, r: 14, t: 12, b: 28 };
  const ps = pts.map(r => num(r.peso));
  if (num(meta) > 0) ps.push(num(meta));
  let min = Math.min(...ps), max = Math.max(...ps);
  if (max - min < 1) { min -= 0.5; max += 0.5; }
  const t0 = new Date(pts[0].fecha).getTime(), t1 = new Date(pts[pts.length - 1].fecha).getTime() || t0 + 1;
  const x = f => pad.l + (new Date(f).getTime() - t0) / ((t1 - t0) || 1) * (W - pad.l - pad.r);
  const y = v => pad.t + (max - v) / (max - min) * (H - pad.t - pad.b);
  const linea = pts.map((r, i) => `${i ? 'L' : 'M'}${x(r.fecha).toFixed(1)},${y(num(r.peso)).toFixed(1)}`).join(' ');
  const marcas = [min, (min + max) / 2, max];
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">
    ${num(meta) > 0 ? `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(num(meta))}" y2="${y(num(meta))}" stroke="#7a55a8" stroke-dasharray="5 4"/><text x="${W - pad.r}" y="${y(num(meta)) - 5}" font-size="11" fill="#7a55a8" text-anchor="end">Meta ${fmt(meta, 1)} kg</text>` : ''}
    ${marcas.map(v => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e6ebe1"/><text x="${pad.l - 6}" y="${y(v) + 4}" font-size="11" fill="#66736b" text-anchor="end">${fmt(v, 1)}</text>`).join('')}
    <path d="${linea}" fill="none" stroke="#1f4535" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map(r => `<circle cx="${x(r.fecha)}" cy="${y(num(r.peso))}" r="3.5" fill="#1f4535"><title>${fechaLarga(r.fecha)}: ${fmt(r.peso, 1)} kg</title></circle>`).join('')}
    <text x="${pad.l}" y="${H - 8}" font-size="11" fill="#66736b">${fechaLarga(pts[0].fecha)}</text>
    <text x="${W - pad.r}" y="${H - 8}" font-size="11" fill="#66736b" text-anchor="end">${fechaLarga(pts[pts.length - 1].fecha)}</text>
  </svg>`;
}

function renderRegistro() {
  const el = $('#tab-registro'), tiempos = S.perfil.tiempos;
  const r = registroEditando || S.registro.find(x => x.fecha === hoyISO()) ||
    { fecha: hoyISO(), menuId: '', comidas: tiempos.map(() => false), peso: '', agua: '', hambre: '', notas: '' };
  const nombresCumpl = r.nombres && r.nombres.length === r.comidas.length ? r.nombres : tiempos.map(t => t.nombre);
  const c7 = promedioCumpl(7), c30 = promedioCumpl(30);
  const pesos = pesosControl();
  const cambio = pesos.length > 1 ? num(pesos[pesos.length - 1].peso) - num(pesos[0].peso) : null;
  const ordenado = [...S.registro].sort((a, b) => b.fecha.localeCompare(a.fecha));

  el.innerHTML = `
  <div class="kpis" style="margin-bottom:16px">
    <div class="kpi verde"><div class="et">Cumplimiento 7 días</div><div class="va">${c7 ? fmt(c7.pct) + '%' : '—'}</div><div class="de">${c7 ? c7.n + ' días registrados' : 'sin registros'}</div></div>
    <div class="kpi"><div class="et">Cumplimiento 30 días</div><div class="va">${c30 ? fmt(c30.pct) + '%' : '—'}</div><div class="de">${c30 ? c30.n + ' días registrados' : 'sin registros'}</div></div>
    <div class="kpi"><div class="et">Peso actual</div><div class="va">${pesos.length ? fmt(pesos[pesos.length - 1].peso, 1) + ' kg' : '—'}</div><div class="de">${pesos.length ? fechaLarga(pesos[pesos.length - 1].fecha) : 'registra tu peso'}</div></div>
    <div class="kpi"><div class="et">Cambio total</div><div class="va">${cambio === null ? '—' : (cambio > 0 ? '+' : '') + fmt(cambio, 1) + ' kg'}</div><div class="de">${pesos.length > 1 ? 'desde ' + fechaLarga(pesos[0].fecha) : ''}</div></div>
  </div>

  <div class="rejilla r2">
    <div class="tarjeta">
      <h2>${registroEditando ? 'Editar registro' : 'Registro del día'}</h2>
      <div class="campos">
        <label class="campo"><b>Fecha</b><input type="date" id="rgFecha" value="${r.fecha}"></label>
        <label class="campo"><b>Menú seguido</b><select id="rgMenu"><option value="">— Ninguno / libre —</option>${S.menus.map(m => `<option value="${m.id}" ${m.id === r.menuId ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
        <label class="campo"><b>Agua (vasos)</b><input type="number" id="rgAgua" step="1" min="0" value="${r.agua ?? ''}"></label>
        <label class="campo"><b>Hambre (1 poca – 5 mucha)</b><select id="rgHambre"><option value="">—</option>${[1, 2, 3, 4, 5].map(n => `<option ${String(r.hambre) === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <p style="margin:14px 0 6px"><b>¿Qué tiempos de comida cumpliste según el plan?</b></p>
      <div class="cumpl">${nombresCumpl.map((n, i) => `<label><input type="checkbox" data-cm="${i}" ${r.comidas[i] ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div>
      <label class="campo" style="margin-top:12px"><b>Notas (qué cambió, antojos, ejercicio…)</b><textarea id="rgNotas">${esc(r.notas)}</textarea></label>
      <div class="acciones" style="margin-top:12px">
        <button class="btn prim" id="rgGuardar">💾 Guardar registro</button>
        ${registroEditando ? '<button class="btn" id="rgCancelar">Cancelar</button>' : ''}
      </div>
    </div>
    <div class="tarjeta">
      <div class="acciones"><h2 style="margin:0">Tendencia de peso</h2><span class="espacio"></span><button class="btn mini" id="irControl">Ir a Control</button></div>
      <div style="margin-top:10px">${graficoPeso(pesos, S.control.meta)}</div>
      <p class="ayuda">El peso se registra en el módulo Control.</p>
    </div>
  </div>

  <div class="tarjeta">
    <h2>Historial</h2>
    ${ordenado.length ? `<div class="tabla-scroll"><table><thead><tr><th>Fecha</th><th>Menú</th><th>Cumplimiento</th><th class="n">Agua</th><th class="n">Hambre</th><th>Notas</th><th></th></tr></thead><tbody>
    ${ordenado.map(x => { const pc = pctCumpl(x); const mn = S.menus.find(m => m.id === x.menuId);
      return `<tr data-f="${x.fecha}"><td>${fechaLarga(x.fecha)}</td><td>${mn ? esc(mn.nombre) : '—'}</td>
      <td><span class="chip ${pc >= 75 ? 'ok' : pc >= 50 ? 'bajo' : 'alto'}">${fmt(pc)}%</span> <small style="color:var(--suave)">${x.comidas.filter(Boolean).length}/${x.comidas.length}</small></td>
      <td class="n">${x.agua || '—'}</td><td class="n">${x.hambre || '—'}</td>
      <td style="max-width:320px">${esc(x.notas)}</td>
      <td style="white-space:nowrap"><button class="btn mini" data-ed>Editar</button> <button class="btn mini peligro" data-del>✕</button></td></tr>`; }).join('')}
    </tbody></table></div>` : '<p class="vacio">Sin registros todavía.</p>'}
  </div>

  <div class="tarjeta">
    <div class="acciones"><h2 style="margin:0">Ajustes del plan</h2><span class="espacio"></span></div>
    <div class="campos" style="margin-top:12px;grid-template-columns:150px 1fr 1fr auto;align-items:end">
      <label class="campo"><b>Fecha</b><input type="date" id="ajFecha" value="${hoyISO()}"></label>
      <label class="campo"><b>Cambio realizado</b><input id="ajDesc" value="${esc(descripcionPlan())}"></label>
      <label class="campo"><b>Motivo</b><input id="ajMotivo" placeholder="ej. estancamiento 2 semanas, mucha hambre en la tarde"></label>
      <button class="btn prim" id="ajGuardar">+ Registrar ajuste</button>
    </div>
    <p class="ayuda">El campo «Cambio realizado» se llena con la configuración actual de la calculadora; puedes editarlo.</p>
    <div class="tabla-scroll" style="margin-top:10px"><table><thead><tr><th style="width:110px">Fecha</th><th>Cambio</th><th>Motivo</th><th></th></tr></thead><tbody>
    ${[...S.ajustes].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(a => `<tr data-aj="${a.id}"><td>${fechaLarga(a.fecha)}</td><td>${esc(a.descripcion)}</td><td>${esc(a.motivo)}</td><td><button class="btn mini peligro" data-delaj>✕</button></td></tr>`).join('') || '<tr><td colspan="4" class="vacio">Sin ajustes.</td></tr>'}
    </tbody></table></div>
  </div>`;

  $('#rgFecha').onchange = e => {
    const existente = S.registro.find(x => x.fecha === e.target.value);
    registroEditando = existente ? clon(existente) : { fecha: e.target.value, menuId: '', comidas: tiempos.map(() => false), peso: '', agua: '', hambre: '', notas: '' };
    renderRegistro();
  };
  $('#rgGuardar').onclick = () => {
    const fecha = $('#rgFecha').value; if (!fecha) return aviso('Indica la fecha');
    const reg = {
      fecha, menuId: $('#rgMenu').value,
      comidas: $$('[data-cm]', el).map(c => c.checked), nombres: nombresCumpl,
      agua: $('#rgAgua').value ? num($('#rgAgua').value) : '',
      hambre: $('#rgHambre').value, notas: $('#rgNotas').value.trim(),
    };
    const i = S.registro.findIndex(x => x.fecha === fecha);
    if (i >= 0) S.registro[i] = reg; else S.registro.push(reg);
    registroEditando = null; guardar(); renderRegistro(); renderCabecera(); aviso('Registro guardado');
  };
  $('#irControl').onclick = () => irA('control');
  if (registroEditando) $('#rgCancelar').onclick = () => { registroEditando = null; renderRegistro(); };
  $$('tr[data-f]', el).forEach(tr => {
    $('[data-ed]', tr).onclick = () => { registroEditando = clon(S.registro.find(x => x.fecha === tr.dataset.f)); renderRegistro(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    $('[data-del]', tr).onclick = () => { if (confirm(`¿Eliminar el registro del ${fechaLarga(tr.dataset.f)}?`)) { S.registro = S.registro.filter(x => x.fecha !== tr.dataset.f); guardar(); renderRegistro(); } };
  });
  $('#ajGuardar').onclick = () => {
    const d = $('#ajDesc').value.trim(); if (!d) return aviso('Describe el cambio');
    S.ajustes.push({ id: uid(), fecha: $('#ajFecha').value || hoyISO(), descripcion: d, motivo: $('#ajMotivo').value.trim() });
    guardar(); renderRegistro(); aviso('Ajuste registrado');
  };
  $$('tr[data-aj]', el).forEach(tr => $('[data-delaj]', tr).onclick = () => {
    if (confirm('¿Eliminar este ajuste?')) { S.ajustes = S.ajustes.filter(a => a.id !== tr.dataset.aj); guardar(); renderRegistro(); }
  });
}

/* ================= Alimentos ================= */
let filtroAlim = '';
function renderAlimentos() {
  const el = $('#tab-alimentos');
  const f = filtroAlim.toLowerCase();
  const lista = S.alimentos.filter(a => !f || a.nombre.toLowerCase().includes(f));
  el.innerHTML = `
  <div class="tarjeta">
    <div class="acciones">
      <h2 style="margin:0">Catálogo de alimentos (${S.alimentos.length})</h2>
      <span class="espacio"></span>
      <input id="buscarAlim" placeholder="Buscar…" value="${esc(filtroAlim)}" style="width:200px">
      <button class="btn prim" id="nuevoAlim">+ Nuevo alimento</button>
      <button class="btn" id="restaurarAlim">Restaurar catálogo base</button>
    </div>
    <p class="ayuda">Valores por porción. «Usar en» indica en qué tipo de tiempo lo considera el generador (D desayuno, P plato fuerte, M merienda). Desmarca «Activo» para que el generador no lo proponga. Los cambios afectan a los menús nuevos; los ya guardados conservan sus valores.</p>
    <div class="tabla-scroll"><table id="tablaAlim"><thead><tr>
      <th>Activo</th><th>Nombre</th><th>Categoría</th><th>Porción</th><th class="n">g</th><th class="n">kcal</th><th class="n p">P</th><th class="n c">C</th><th class="n g">G</th><th>Usar en</th><th></th>
    </tr></thead><tbody>
    ${lista.map(a => `<tr data-id="${a.id}">
      <td><input type="checkbox" data-a="activo" ${a.excluido ? '' : 'checked'}></td>
      <td><input data-a="nombre" value="${esc(a.nombre)}" style="width:230px"></td>
      <td><select data-a="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${a.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td><input data-a="porcion" value="${esc(a.porcion)}" style="width:140px"></td>
      ${['gramos', 'kcal', 'p', 'c', 'g'].map(k => `<td class="n"><input type="number" data-a="${k}" value="${a[k]}" step="0.1" style="width:70px"></td>`).join('')}
      <td style="white-space:nowrap">${['D', 'P', 'M'].map(t => `<label title="${TIPOS[t]}" style="margin-right:6px"><input type="checkbox" data-t="${t}" ${(a.tiempos || '').includes(t) ? 'checked' : ''}> ${t}</label>`).join('')}</td>
      <td><button class="btn mini peligro" data-del>✕</button></td></tr>`).join('')}
    </tbody></table></div>
  </div>`;

  const b = $('#buscarAlim');
  b.oninput = () => { filtroAlim = b.value; renderAlimentos(); const n = $('#buscarAlim'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  $$('#tablaAlim tr[data-id]').forEach(tr => {
    const a = alimento(tr.dataset.id);
    $$('[data-a]', tr).forEach(inp => inp.onchange = () => {
      const k = inp.dataset.a;
      if (k === 'activo') a.excluido = !inp.checked;
      else a[k] = ['gramos', 'kcal', 'p', 'c', 'g'].includes(k) ? num(inp.value) : inp.value;
      guardar();
    });
    $$('[data-t]', tr).forEach(c => c.onchange = () => {
      a.tiempos = ['D', 'P', 'M'].filter(t => $(`[data-t=${t}]`, tr).checked).join(''); guardar();
    });
    $('[data-del]', tr).onclick = () => { if (confirm(`¿Eliminar «${a.nombre}» del catálogo?`)) { S.alimentos = S.alimentos.filter(x => x !== a); guardar(); renderAlimentos(); } };
  });
  $('#nuevoAlim').onclick = () => {
    S.alimentos.unshift({ id: uid(), nombre: 'Nuevo alimento', cat: 'proteina', porcion: '1 porción', gramos: 100, kcal: 100, p: 0, c: 0, g: 0, tiempos: 'DPM', excluido: false });
    filtroAlim = ''; guardar(); renderAlimentos();
  };
  $('#restaurarAlim').onclick = () => {
    if (!confirm('¿Restaurar los alimentos base? Se agregan los que falten y se reponen sus valores originales; tus alimentos nuevos se conservan.')) return;
    for (const fila of ALIMENTOS_BASE) {
      const base = alimentoDeFila(fila), i = S.alimentos.findIndex(a => a.id === base.id);
      if (i >= 0) S.alimentos[i] = base; else S.alimentos.push(base);
    }
    guardar(); renderAlimentos(); aviso('Catálogo base restaurado');
  };
}

/* ================= Respaldo ================= */
function renderDatos() {
  const el = $('#tab-datos');
  el.innerHTML = `
  <div class="tarjeta" style="max-width:720px">
    <h2>Respaldo de datos</h2>
    <p>Tus datos se guardan automáticamente en este equipo${ESC ? ' (y se hace un respaldo automático diario en Documentos\\Plan de Alimentacion Respaldos)' : ' (en este navegador)'}.</p>
    <div class="acciones">
      <button class="btn prim" id="exportar">💾 Crear respaldo</button>
      <button class="btn" id="importar">📂 Restaurar respaldo</button>
      ${ESC ? '<button class="btn" id="carpeta">Abrir carpeta de respaldos</button>' : ''}
      <input type="file" id="archivoImp" accept=".json" style="display:none">
    </div>
    <p class="ayuda">Resumen: ${S.menus.length} menús · ${S.registro.length} registros diarios · ${S.ajustes.length} ajustes · ${S.alimentos.length} alimentos · ${S.compras.plantillas.length} listas guardadas.</p>
    <hr style="border:none;border-top:1px solid var(--borde);margin:18px 0">
    <h3>Empezar de cero</h3>
    <p class="ayuda">Borra todo y vuelve a los valores iniciales (gasto 1680, objetivo 1300, 4 tiempos). Crea un respaldo antes.</p>
    <button class="btn peligro" id="reiniciar">Reiniciar todo</button>
  </div>`;
  $('#exportar').onclick = async () => {
    const json = JSON.stringify(S, null, 1);
    if (ESC) { const r = await ESC.crearRespaldo(json); if (r) aviso('Respaldo guardado'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = `respaldo_plan_${hoyISO()}.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  const restaurar = txt => {
    try {
      const d = JSON.parse(txt);
      if (!d || !d.perfil) throw new Error('formato');
      if (!confirm('¿Reemplazar todos los datos actuales por los del respaldo?')) return;
      S = normalizar(d); guardar(); renderTodo(); aviso('Respaldo restaurado');
    } catch { alert('El archivo no es un respaldo válido de esta app.'); }
  };
  $('#importar').onclick = async () => {
    if (ESC) { const r = await ESC.abrirRespaldo(); if (r) restaurar(r.contenido); return; }
    $('#archivoImp').click();
  };
  $('#archivoImp').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(restaurar); };
  if (ESC) $('#carpeta').onclick = () => ESC.abrirCarpetaRespaldos();
  $('#reiniciar').onclick = () => {
    if (!confirm('¿Borrar TODOS los datos (menús, registros, listas) y volver a los valores iniciales? No se puede deshacer.')) return;
    S = estadoInicial(); guardar(); renderTodo(); aviso('Datos reiniciados');
  };
}

/* ================= MENÚ: no deseados y sugerencias ================= */
const normTxt = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function variantes(t) {
  const n = normTxt(t);
  return [...new Set([n, n.replace(/es$/, ''), n.replace(/s$/, '')])].filter(v => v.length >= 3 || v === n);
}
// ¿Qué palabra de la lista de no deseados coincide con este alimento? (nombre o grupo)
function motivoNoDeseado(a) {
  if (!a) return null;
  const nombre = normTxt(a.nombre), grupo = normTxt(CATS[a.cat] || ''), cat = normTxt(a.cat);
  // Coincidencia por palabra completa (singular o plural): «papa» no quita «papaya»
  const contiene = (texto, v) => new RegExp(`(^|[^a-z0-9])${v}(e?s)?([^a-z0-9]|$)`).test(texto);
  for (const t of S.noDeseados) {
    if (variantes(t).some(v => v && (contiene(nombre, v) || contiene(grupo, v) || cat === v))) return t;
  }
  return null;
}
const esNoDeseado = a => !!a.excluido || !!motivoNoDeseado(a);

let sugerencias = [];

function generarSugerencias(n) {
  const usados = [];
  sugerencias = [];
  for (let i = 0; i < n; i++) {
    const mn = nuevoMenuEvitando(usados);
    mn.nombre = `Sugerencia ${i + 1}`;
    mn.comidas.forEach(c => c.items.forEach(it => usados.push(it.aid)));
    sugerencias.push(mn);
  }
}
function nuevoMenuEvitando(evitarPrevio) {
  const usados = [...evitarPrevio];
  const comidas = S.perfil.tiempos.map(t => {
    const items = generarItems(t, usados);
    items.forEach(it => usados.push(it.aid));
    return { tid: t.id, nombre: t.nombre, pct: t.pct, tipo: t.tipo, items };
  });
  return { id: null, nombre: '', comidas };
}

// Espacios del generador que quedaron sin ningún alimento permitido
function espaciosVacios() {
  const faltan = [];
  for (const t of S.perfil.tiempos) {
    for (const cats of ESPACIOS[t.tipo] || ESPACIOS.P) {
      const hay = S.alimentos.some(a => cats.includes(a.cat) && (a.tiempos || '').includes(t.tipo) && !esNoDeseado(a));
      if (!hay) faltan.push(`${t.nombre}: ${cats.map(c => CATS[c].toLowerCase()).join(' o ')}`);
    }
  }
  return [...new Set(faltan)];
}

function renderSugerencias() {
  const el = $('#tab-sugerencias'), m = metas();
  if (!sugerencias.length) generarSugerencias(S.numSugerencias || 3);
  const excluidos = S.alimentos.filter(esNoDeseado);
  const vacios = espaciosVacios();
  el.innerHTML = `
  <div class="titulo-seccion"><h2>Menú</h2><p>Indica los alimentos que no quieres comer y te sugiero menús de ${S.perfil.tiempos.length} tiempos sin ellos.</p>
    <div class="acciones" style="margin-top:10px"><span class="chip ok" style="font-size:13.5px;padding:5px 12px">Objetivo: ${OBJ_PERFIL[grupoObjetivo(S.perfil.objetivo)].nombre}</span>
    <span class="chip" style="font-size:13.5px;padding:5px 12px">${fmt(m.kcal)} kcal/día · ${num(m.kcal) < num(S.perfil.gasto) ? 'menos' : num(m.kcal) > num(S.perfil.gasto) ? 'más' : 'igual'} que tu gasto de ${fmt(S.perfil.gasto)} kcal</span>
    <button class="btn mini" id="irPerfil">Cambiar objetivo</button></div></div>
  <div class="rejilla" style="grid-template-columns:380px minmax(0,1fr)">
    <div>
      <div class="tarjeta">
        <h3>Alimentos no deseados</h3>
        <div class="acciones">
          <input id="ndTexto" placeholder="ej. atún, queso, lácteos" style="flex:1">
          <button class="btn prim" id="ndAgregar">Agregar</button>
        </div>
        <label class="campo" style="margin-top:10px"><span>o elígelo del catálogo</span>
          <select id="ndCatalogo"><option value="">— Elegir alimento —</option>${Object.entries(CATS).map(([k, v]) => {
            const l = S.alimentos.filter(a => a.cat === k && !esNoDeseado(a));
            return l.length ? `<optgroup label="${v}">${l.map(a => `<option value="${esc(a.nombre)}">${esc(a.nombre)}</option>`).join('')}</optgroup>` : '';
          }).join('')}</select></label>
        <div class="chips-nd">${S.noDeseados.length ? S.noDeseados.map((t, i) => `<span class="chip-nd">${esc(t)}<button data-nd="${i}" title="Quitar">✕</button></span>`).join('')
          : '<p class="ayuda">Todavía no hay alimentos no deseados.</p>'}</div>
        <p class="ayuda">Puedes escribir el nombre completo, una parte («queso» quita todos los quesos) o un grupo: proteínas, lácteos, carbohidratos, frutas, verduras o grasas.</p>
      </div>
      <div class="tarjeta">
        <h3>Quedan fuera del menú (${excluidos.length})</h3>
        ${excluidos.length ? `<div class="ayuda" style="margin:0;line-height:1.7">${excluidos.map(a => esc(a.nombre)).join(' · ')}</div>` : '<p class="ayuda" style="margin:0">Ninguno: se usan todos los alimentos del catálogo.</p>'}
        ${vacios.length ? `<div class="alerta roja">Sin opciones para: ${vacios.map(esc).join('; ')}. Esos espacios quedan vacíos; agrega alimentos en «Alimentos» o quita alguno de la lista.</div>` : ''}
      </div>
    </div>
    <div>
      <div class="tarjeta">
        <div class="acciones">
          <h3 style="margin:0">Menús sugeridos</h3><span class="espacio"></span>
          <label style="font-size:13px;color:var(--suave)">Cantidad
            <select id="numSug" style="margin-left:6px">${[1, 2, 3, 4, 5].map(n => `<option ${n === (S.numSugerencias || 3) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <button class="btn prim" id="regenSug">🎲 Generar otras sugerencias</button>
        </div>
      </div>
      <div class="lista-sug">${sugerencias.map((mn, i) => tarjetaSugerencia(mn, i, m)).join('')}</div>
    </div>
  </div>`;

  const agregar = txt => {
    const t = String(txt || '').trim();
    if (!t) return aviso('Escribe un alimento');
    if (S.noDeseados.some(x => normTxt(x) === normTxt(t))) return aviso('Ya está en la lista');
    S.noDeseados.push(t);
    const nuevos = S.alimentos.filter(a => motivoNoDeseado(a) === t).length;
    guardar(); generarSugerencias(S.numSugerencias || 3); renderSugerencias();
    aviso(nuevos ? `«${t}»: ${nuevos} alimento(s) fuera del menú` : `«${t}» agregado (no coincide con el catálogo actual)`);
  };
  $('#irPerfil').onclick = () => irA('perfil');
  $('#ndAgregar').onclick = () => agregar($('#ndTexto').value);
  $('#ndTexto').onkeydown = e => { if (e.key === 'Enter') agregar(e.target.value); };
  $('#ndCatalogo').onchange = e => { if (e.target.value) agregar(e.target.value); };
  $$('[data-nd]', el).forEach(b => b.onclick = () => {
    S.noDeseados.splice(+b.dataset.nd, 1); guardar(); generarSugerencias(S.numSugerencias || 3); renderSugerencias();
  });
  $('#numSug').onchange = e => { S.numSugerencias = +e.target.value; guardar(); generarSugerencias(S.numSugerencias); renderSugerencias(); };
  $('#regenSug').onclick = () => { generarSugerencias(S.numSugerencias || 3); renderSugerencias(); };
  $$('[data-sug]', el).forEach(card => {
    const i = +card.dataset.sug, mn = sugerencias[i];
    $('[data-usar]', card).onclick = () => {
      if (S.borrador && S.borrador.comidas.some(c => c.items.length) && !S.borrador.id && !confirm('¿Reemplazar el menú del día actual (no guardado) por esta sugerencia?')) return;
      S.borrador = Object.assign(clon(mn), { id: null, nombre: '' }); guardar(); irA('menu');
    };
    $('[data-guardar]', card).onclick = () => {
      const n = prompt('Nombre para este menú:', `Opción ${String.fromCharCode(65 + S.menus.length % 26)}`); if (!n) return;
      const ahora = new Date().toISOString();
      S.menus.push(Object.assign(clon(mn), { id: uid(), nombre: n.trim(), creado: ahora, modificado: ahora }));
      guardar(); aviso(`Guardado en «Mis menús» como «${n.trim()}»`);
    };
    $('[data-otra]', card).onclick = () => {
      const otros = sugerencias.filter((_, j) => j !== i).flatMap(x => x.comidas.flatMap(c => c.items.map(it => it.aid)));
      sugerencias[i] = Object.assign(nuevoMenuEvitando([...otros, ...mn.comidas.flatMap(c => c.items.map(it => it.aid))]), { nombre: mn.nombre });
      renderSugerencias();
    };
  });
}

function tarjetaSugerencia(mn, i, m) {
  const t = totMenu(mn);
  return `<div class="tarjeta sug" data-sug="${i}">
    <div class="acciones">
      <h3 style="margin:0">${esc(mn.nombre)}</h3>
      <span class="espacio"></span>
      <b style="font-size:18px">${fmt(t.kcal)} kcal</b> ${chipDif(t.kcal, m.kcal)}
    </div>
    <div style="font-size:13px;margin:6px 0 8px"><span class="p">P ${fmt(t.p)} g</span> · <span class="c">C ${fmt(t.c)} g</span> · <span class="g">G ${fmt(t.g)} g</span></div>
    ${barraMacros(t)}
    <div class="sug-comidas">${mn.comidas.map(cm => { const tc = totComida(cm); return `<div class="sug-comida">
      <div class="sug-cab"><b>${esc(cm.nombre)}</b><span>${fmt(tc.kcal)} kcal</span></div>
      <ul>${cm.items.map(it => `<li><span>${esc(it.snap.nombre)}</span><small>${fmt(it.cant, 2)} × ${esc(it.snap.porcion)}</small></li>`).join('') || '<li><small>Sin opciones disponibles</small></li>'}</ul>
    </div>`; }).join('')}</div>
    <div class="acciones" style="margin-top:12px">
      <button class="btn mini prim" data-usar>Usar como menú del día</button>
      <button class="btn mini" data-guardar>💾 Guardar en Mis menús</button>
      <button class="btn mini" data-otra>🎲 Otra opción</button>
    </div>
  </div>`;
}

/* ================= CONTROL de peso ================= */
function pesosControl() {
  const c = S.control, l = [];
  if (c.inicio) l.push({ fecha: c.inicio.fecha, peso: num(c.inicio.peso), inicio: true, nota: 'Peso inicial' });
  c.pesos.forEach(p => l.push({ ...p, peso: num(p.peso) }));
  return l.sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.inicio ? -1 : 1));
}
function sincronizarPeso() {
  const l = pesosControl();
  if (l.length) S.perfil.peso = l[l.length - 1].peso;
}
let editandoInicio = false;

function renderControl() {
  const el = $('#tab-control'), c = S.control;
  if (!c.inicio || editandoInicio) {
    const ini = c.inicio || { fecha: hoyISO(), peso: S.perfil.peso };
    el.innerHTML = `
    <div class="titulo-seccion"><h2>Control</h2><p>Registra tu peso inicial y luego ve actualizándolo para ver tu avance.</p></div>
    <div class="tarjeta" style="max-width:640px">
      <h2>${c.inicio ? 'Editar punto de partida' : 'Punto de partida'}</h2>
      <div class="campos" style="grid-template-columns:1fr 1fr">
        <label class="campo"><b>Fecha de inicio</b><input type="date" id="ctFechaIni" value="${ini.fecha}" max="${hoyISO()}"></label>
        <label class="campo"><b>Peso inicial (kg)</b><input type="number" id="ctPesoIni" step="0.1" min="20" max="400" value="${ini.peso || ''}"></label>
        <label class="campo"><b>Meta de peso (kg) <span style="font-weight:400;color:var(--suave)">opcional</span></b><input type="number" id="ctMeta" step="0.1" value="${c.meta || ''}"></label>
      </div>
      <p class="ayuda">La fecha puede ser anterior a hoy, por ejemplo el día en que empezaste el plan.</p>
      <div class="acciones" style="margin-top:12px">
        <button class="btn prim" id="ctGuardarIni">Guardar punto de partida</button>
        ${c.inicio ? '<button class="btn" id="ctCancelarIni">Cancelar</button>' : ''}
      </div>
    </div>`;
    $('#ctGuardarIni').onclick = () => {
      const fecha = $('#ctFechaIni').value, peso = num($('#ctPesoIni').value);
      if (!fecha) return aviso('Indica la fecha de inicio');
      if (fecha > hoyISO()) return aviso('La fecha de inicio no puede ser futura');
      if (!(peso > 0)) return aviso('Indica el peso inicial');
      const antes = c.pesos.filter(p => p.fecha < fecha).length;
      if (antes && !confirm(`Hay ${antes} registro(s) con fecha anterior al nuevo inicio. ¿Continuar de todas formas?`)) return;
      c.inicio = { fecha, peso }; c.meta = $('#ctMeta').value ? num($('#ctMeta').value) : '';
      editandoInicio = false; sincronizarPeso(); guardar(); renderControl(); renderCabecera(); aviso('Punto de partida guardado');
    };
    if (c.inicio) $('#ctCancelarIni').onclick = () => { editandoInicio = false; renderControl(); };
    return;
  }

  const l = pesosControl(), ini = l[0], act = l[l.length - 1];
  const total = act.peso - num(c.inicio.peso);
  const ultimo = l.length > 1 ? act.peso - l[l.length - 2].peso : null;
  const dias = Math.max(0, Math.round((new Date(act.fecha) - new Date(c.inicio.fecha)) / 864e5));
  const ritmo = dias >= 7 ? total / dias * 7 : null;
  const meta = num(c.meta), falta = meta ? act.peso - meta : null;
  const signo = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), 1);
  const avance = meta && num(c.inicio.peso) !== meta ? Math.max(0, Math.min(100, (num(c.inicio.peso) - act.peso) / (num(c.inicio.peso) - meta) * 100)) : null;

  el.innerHTML = `
  <div class="titulo-seccion"><h2>Control</h2><p>Tu peso desde el ${fechaLarga(c.inicio.fecha)}.</p></div>
  <div class="kpis" style="margin-bottom:20px">
    <div class="kpi"><div class="et">Peso inicial</div><div class="va">${fmt(c.inicio.peso, 1)} kg</div><div class="de">${fechaLarga(c.inicio.fecha)}</div></div>
    <div class="kpi verde"><div class="et">Peso actual</div><div class="va">${fmt(act.peso, 1)} kg</div><div class="de">${fechaLarga(act.fecha)}</div></div>
    <div class="kpi ${total < 0 ? 'prot' : total > 0 ? 'carb' : ''}"><div class="et">Cambio total</div><div class="va">${signo(total)} kg</div><div class="de">en ${dias} días</div></div>
    <div class="kpi"><div class="et">Último cambio</div><div class="va">${ultimo === null ? '—' : signo(ultimo) + ' kg'}</div><div class="de">${l.length > 1 ? 'vs ' + fechaLarga(l[l.length - 2].fecha) : 'sin registros aún'}</div></div>
    <div class="kpi"><div class="et">Ritmo promedio</div><div class="va">${ritmo === null ? '—' : signo(ritmo) + ' kg'}</div><div class="de">${ritmo === null ? 'se calcula a partir de 7 días' : 'por semana'}</div></div>
    <div class="kpi gras"><div class="et">Meta</div><div class="va">${meta ? fmt(meta, 1) + ' kg' : '—'}</div><div class="de">${meta ? (falta > 0 ? `faltan ${fmt(falta, 1)} kg` : '¡meta alcanzada!') + (avance !== null ? ` · ${fmt(avance)}% del camino` : '') : 'puedes definirla en el punto de partida'}</div></div>
  </div>

  <div class="rejilla" style="grid-template-columns:380px minmax(0,1fr)">
    <div class="tarjeta">
      <h2>Actualizar peso</h2>
      <div class="campos" style="grid-template-columns:1fr 1fr">
        <label class="campo"><b>Fecha</b><input type="date" id="ctFecha" value="${hoyISO()}"></label>
        <label class="campo"><b>Peso (kg)</b><input type="number" id="ctPeso" step="0.1" min="20" max="400" placeholder="${fmt(act.peso, 1)}"></label>
        <label class="campo" style="grid-column:1/-1"><b>Nota <span style="font-weight:400;color:var(--suave)">opcional</span></b><input id="ctNota" placeholder="ej. en ayunas, después de vacaciones"></label>
      </div>
      <button class="btn prim" id="ctActualizar" style="margin-top:14px;width:100%;padding:11px">⚖️ Actualizar peso</button>
      <button class="btn mini" id="ctEditarIni" style="margin-top:12px">Editar punto de partida / meta</button>
    </div>
    <div class="tarjeta">
      <h2>Evolución</h2>
      ${graficoPeso(l, meta)}
    </div>
  </div>

  <div class="tarjeta">
    <h2>Historial de peso</h2>
    <div class="tabla-scroll"><table><thead><tr><th>Fecha</th><th class="n">Peso</th><th class="n">Cambio vs anterior</th><th class="n">Cambio vs inicial</th><th>Nota</th><th></th></tr></thead><tbody>
    ${l.map((r, i) => ({ r, i })).reverse().map(({ r, i }) => {
      const dAnt = i > 0 ? r.peso - l[i - 1].peso : null, dIni = r.peso - num(c.inicio.peso);
      const cls = v => v < 0 ? 'ok' : v > 0 ? 'alto' : '';
      return `<tr ${r.inicio ? '' : `data-pid="${r.id}"`}><td>${fechaLarga(r.fecha)} ${r.inicio ? '<span class="chip">Inicio</span>' : ''}</td>
        <td class="n"><b>${fmt(r.peso, 1)} kg</b></td>
        <td class="n">${dAnt === null ? '—' : `<span class="chip ${cls(dAnt)}">${signo(dAnt)} kg</span>`}</td>
        <td class="n">${r.inicio ? '—' : `<span class="chip ${cls(dIni)}">${signo(dIni)} kg</span>`}</td>
        <td>${esc(r.nota)}</td>
        <td>${r.inicio ? '' : '<button class="btn mini peligro" data-delp>✕</button>'}</td></tr>`;
    }).join('')}
    </tbody></table></div>
    <p class="ayuda">Verde = bajó · rojo = subió.</p>
  </div>`;

  $('#ctActualizar').onclick = () => {
    const fecha = $('#ctFecha').value, peso = num($('#ctPeso').value);
    if (!fecha) return aviso('Indica la fecha');
    if (!(peso > 0)) return aviso('Indica el peso');
    if (fecha < c.inicio.fecha && !confirm('Esa fecha es anterior a tu punto de partida. ¿Guardarla de todas formas?')) return;
    if (fecha === c.inicio.fecha) return aviso('Esa fecha es la del peso inicial; edítalo en «Editar punto de partida»');
    const previo = c.pesos.find(p => p.fecha === fecha);
    if (previo) {
      if (!confirm(`Ya hay un peso de ${fmt(previo.peso, 1)} kg el ${fechaLarga(fecha)}. ¿Reemplazarlo por ${fmt(peso, 1)} kg?`)) return;
      previo.peso = peso; previo.nota = $('#ctNota').value.trim();
    } else c.pesos.push({ id: uid(), fecha, peso, nota: $('#ctNota').value.trim() });
    sincronizarPeso(); guardar(); renderControl(); renderCabecera(); aviso(`Peso actualizado: ${fmt(peso, 1)} kg`);
  };
  $('#ctPeso').onkeydown = e => { if (e.key === 'Enter') $('#ctActualizar').click(); };
  $('#ctEditarIni').onclick = () => { editandoInicio = true; renderControl(); };
  $$('tr[data-pid]', el).forEach(tr => $('[data-delp]', tr).onclick = () => {
    const p = c.pesos.find(x => x.id === tr.dataset.pid);
    if (!confirm(`¿Eliminar el peso del ${fechaLarga(p.fecha)} (${fmt(p.peso, 1)} kg)?`)) return;
    c.pesos = c.pesos.filter(x => x !== p); sincronizarPeso(); guardar(); renderControl();
  });
}

/* ================= PERFIL ================= */
// Los 3 objetivos del perfil y su equivalencia con los objetivos de la calculadora
const OBJ_PERFIL = {
  perdida: { nombre: 'Pérdida de peso', clave: 'moderado', icono: '↘', texto: 'Menús con menos calorías que tu gasto diario (déficit moderado).' },
  mantener: { nombre: 'Mantenimiento de peso', clave: 'mantener', icono: '→', texto: 'Menús con las mismas calorías que gastas al día.' },
  aumento: { nombre: 'Aumento de peso', clave: 'ganar', icono: '↗', texto: 'Menús con más calorías que tu gasto diario (superávit de 10%).' },
};
const grupoObjetivo = k => (k === 'mantener' ? 'mantener' : k === 'ganar' ? 'aumento' : 'perdida');
const kcalPara = clave => Math.round(num(S.perfil.gasto) * (1 + OBJETIVOS[clave].factor) / 10) * 10;
const kcalPreview = g => grupoObjetivo(S.perfil.objetivo) === g ? num(S.perfil.kcal) : kcalPara(OBJ_PERFIL[g].clave);

function renderPerfil() {
  const el = $('#tab-perfil'), p = S.perfil;
  let elegido = grupoObjetivo(p.objetivo);
  const pesoAct = num(p.peso), est = num(p.estatura);
  const imc = pesoAct && est ? pesoAct / (est / 100) ** 2 : 0;
  el.innerHTML = `
  <div class="titulo-seccion"><h2>Perfil</h2><p>Tus datos personales y tu objetivo. Los menús sugeridos se ajustan a este objetivo.</p></div>
  <div class="rejilla" style="grid-template-columns:minmax(0,1fr) 340px">
    <div class="tarjeta">
      <h2>Datos personales</h2>
      <div class="campos" style="grid-template-columns:1fr 1fr">
        <label class="campo"><b>Nombre</b><input id="pfNombre" value="${esc(p.nombre || '')}" placeholder="Nombre"></label>
        <label class="campo"><b>Apellido</b><input id="pfApellido" value="${esc(p.apellido || '')}" placeholder="Apellido"></label>
        <label class="campo"><b>Edad (años)</b><input type="number" id="pfEdad" min="10" max="100" step="1" value="${p.edad || ''}"></label>
        <label class="campo"><b>Estatura (cm)</b><input type="number" id="pfEstatura" min="100" max="230" step="0.5" value="${p.estatura || ''}"></label>
        <label class="campo"><b>Género</b><select id="pfGenero">
          <option value="F" ${p.sexo === 'F' ? 'selected' : ''}>Femenino</option>
          <option value="M" ${p.sexo === 'M' ? 'selected' : ''}>Masculino</option>
          <option value="O" ${p.sexo === 'O' ? 'selected' : ''}>Prefiero no indicarlo</option></select></label>
      </div>
      <h2 style="margin-top:24px">Objetivo</h2>
      <div class="objetivos">${Object.entries(OBJ_PERFIL).map(([k, o]) => `
        <button type="button" class="objetivo ${k === elegido ? 'sel' : ''}" data-obj="${k}">
          <span class="ico">${o.icono}</span>
          <b>${o.nombre}</b>
          <span class="kc">${fmt(kcalPreview(k))} kcal/día</span>
          <small>${o.texto}</small>
        </button>`).join('')}</div>
      <p class="ayuda">Calculado con tu gasto diario de ${fmt(p.gasto)} kcal (se cambia en Resumen). Al cambiar de objetivo se recalculan las calorías del plan y los menús sugeridos.</p>
      <div class="acciones" style="margin-top:18px">
        <button class="btn prim" id="pfGuardar" style="padding:11px 28px;font-size:15px">💾 Guardar</button>
      </div>
    </div>
    <div>
      <div class="tarjeta perfil-resumen">
        <div class="avatar">${esc([p.nombre, p.apellido].filter(Boolean).map(x => x[0]).join('').toUpperCase() || '✿')}</div>
        <h3 style="text-align:center;margin:10px 0 2px">${esc([p.nombre, p.apellido].filter(Boolean).join(' ') || 'Sin nombre')}</h3>
        <p class="ayuda" style="text-align:center;margin:0 0 14px">${p.edad ? fmt(p.edad) + ' años' : ''}${p.estatura ? ' · ' + fmt(p.estatura) + ' cm' : ''}</p>
        <div class="kpi verde" style="margin-bottom:10px"><div class="et">Objetivo</div><div class="va" style="font-size:18px">${OBJ_PERFIL[grupoObjetivo(p.objetivo)].nombre}</div><div class="de">${fmt(p.kcal)} kcal por día</div></div>
        <div class="kpi" style="margin-bottom:10px"><div class="et">Peso actual</div><div class="va" style="font-size:18px">${pesoAct ? fmt(pesoAct, 1) + ' kg' : '—'}</div><div class="de">se actualiza en Control</div></div>
        <div class="kpi"><div class="et">Índice de masa corporal</div><div class="va" style="font-size:18px">${imc ? fmt(imc, 1) : '—'}</div><div class="de">${imc ? (imc < 18.5 ? 'bajo peso' : imc < 25 ? 'rango normal' : imc < 30 ? 'sobrepeso' : 'obesidad') : ''}</div></div>
      </div>
    </div>
  </div>`;

  $$('[data-obj]', el).forEach(b => b.onclick = () => {
    elegido = b.dataset.obj;
    $$('[data-obj]', el).forEach(x => x.classList.toggle('sel', x === b));
  });
  $('#pfGuardar').onclick = () => {
    const nombre = $('#pfNombre').value.trim();
    if (!nombre) return aviso('Escribe tu nombre');
    const edad = num($('#pfEdad').value), estatura = num($('#pfEstatura').value);
    if (!(edad > 0)) return aviso('Indica tu edad');
    if (!(estatura > 0)) return aviso('Indica tu estatura');
    Object.assign(p, { nombre, apellido: $('#pfApellido').value.trim(), edad, estatura, sexo: $('#pfGenero').value });
    let msg = 'Perfil guardado';
    if (grupoObjetivo(p.objetivo) !== elegido) {
      const antes = num(p.kcal);
      p.objetivo = OBJ_PERFIL[elegido].clave;
      p.kcal = kcalPara(p.objetivo);
      S.ajustes.unshift({ id: uid(), fecha: hoyISO(), descripcion: `Objetivo: ${OBJ_PERFIL[elegido].nombre} · ${fmt(antes)} → ${fmt(p.kcal)} kcal/día`, motivo: 'Cambio de objetivo en Perfil' });
      sugerencias = [];
      msg = `Perfil guardado · ${OBJ_PERFIL[elegido].nombre}: ${fmt(p.kcal)} kcal/día`;
    }
    guardar(); renderCabecera(); renderPerfil(); aviso(msg);
  };
}

/* ================= Navegación ================= */
const RENDER = { perfil: renderPerfil, calc: renderCalc, sugerencias: renderSugerencias, control: renderControl, menu: renderMenu, menus: renderMenus, compras: renderCompras, registro: renderRegistro, alimentos: renderAlimentos, datos: renderDatos };
let tabActual = 'calc';

function irA(tab) {
  tabActual = tab;
  $$('#pestanas button').forEach(b => b.classList.toggle('activa', b.dataset.tab === tab));
  $$('.tab').forEach(s => s.classList.toggle('activa', s.id === 'tab-' + tab));
  RENDER[tab]();
  window.scrollTo(0, 0);
}
function renderTodo() { renderCabecera(); RENDER[tabActual](); }

function imprimir() {
  if (ESC) ESC.imprimir(); else window.print();
}

$$('#pestanas button').forEach(b => b.onclick = () => irA(b.dataset.tab));

cargar().then(() => { renderCabecera(); irA(S.perfil.nombre ? 'calc' : 'perfil'); });

// En el celular / navegador: permite instalarla y usarla sin internet (en el .exe no aplica)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
