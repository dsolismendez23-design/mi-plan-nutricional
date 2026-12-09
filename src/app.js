'use strict';
/* =========================================================
   Mi Plan Nutricional — Perfil, Menú, Control y Configuración
   (la base de alimentos está en alimentos.js)
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clon = o => JSON.parse(JSON.stringify(o));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const fmt = (n, d = 0) => (+n || 0).toLocaleString('es-CR', { minimumFractionDigits: 0, maximumFractionDigits: d });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isoDe = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const hoyISO = () => isoDe(new Date());
const fechaLarga = iso => { if (!iso) return ''; const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; };
const sumarDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDe(d); };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const diaSemana = iso => DIAS[new Date(iso + 'T12:00:00').getDay()];

const TIPOS = { D: 'Desayuno', P: 'Plato fuerte', M: 'Merienda' };
const CATS = {
  proteina: 'Proteínas', lacteo: 'Lácteos', carbohidrato: 'Carbohidratos y leguminosas',
  fruta: 'Frutas', verdura: 'Verduras', grasa: 'Grasas', otro: 'Otros y preparados',
};
const ACTIVIDAD = [
  [1.2, 'Sedentaria (poco o nada de ejercicio)'],
  [1.375, 'Ligera (1–3 días/semana)'],
  [1.55, 'Moderada (3–5 días/semana)'],
  [1.725, 'Alta (6–7 días/semana)'],
  [1.9, 'Muy alta (trabajo físico + entreno)'],
];
// Tipo de objetivo → carga calórica del plan a partir del gasto diario
const OBJETIVOS = {
  bajar: { nombre: 'Bajar de peso', icono: '↘', factor: -0.225, texto: 'Un plan con menos calorías de las que gastas.' },
  mantener: { nombre: 'Mantener peso', icono: '→', factor: 0, texto: 'Un plan con las mismas calorías que gastas.' },
  subir: { nombre: 'Subir de peso', icono: '↗', factor: 0.1, texto: 'Un plan con más calorías de las que gastas.' },
};
const KCAL_MINIMO = 1200;

const ESPACIOS = {
  D: [['proteina', 'lacteo'], ['carbohidrato'], ['fruta'], ['grasa']],
  P: [['proteina'], ['carbohidrato'], ['verdura'], ['grasa']],
  M: [['lacteo', 'proteina'], ['fruta', 'carbohidrato']],
};
const MULTIPLOS = {
  proteina: [0.5, 1, 1.5, 2, 2.5, 3], lacteo: [0.5, 1, 1.5, 2], carbohidrato: [0.5, 1, 1.5, 2, 2.5, 3],
  fruta: [0.5, 1, 1.5], verdura: [1, 1.5, 2], grasa: [0.5, 1, 1.5, 2], otro: [0.5, 1, 1.5, 2],
};
const TIEMPOS_BASE = [
  { id: 't1', nombre: 'Desayuno', pct: 30, tipo: 'D' },
  { id: 't2', nombre: 'Almuerzo', pct: 35, tipo: 'P' },
  { id: 't3', nombre: 'Merienda', pct: 10, tipo: 'M' },
  { id: 't4', nombre: 'Cena', pct: 25, tipo: 'P' },
];

const alimentoDeFila = f => ({
  id: f[0], nombre: f[1], cat: f[2], porcion: f[3], gramos: f[4],
  kcal: f[5], p: f[6], c: f[7], g: f[8], tiempos: f[9], excluido: false,
});

function estadoInicial() {
  return {
    version: 2,
    perfil: {
      nombre: '', apellido: '', edad: '', estatura: '', sexo: 'F', peso: '', gasto: '',
      objetivo: '', kcal: 0, kcalManual: false, guardado: false,
      pctP: 30, pctC: 40, pctG: 30, tiempos: clon(TIEMPOS_BASE),
    },
    alimentos: ALIMENTOS_BASE.map(alimentoDeFila),
    alimentosBorrados: [],
    noDeseados: [],
    numSugerencias: 3,
    diario: {},
    control: { inicio: null, meta: '', pesos: [] },
    ajustes: [],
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
    try { if (ESC) await ESC.guardarDatos(json); else localStorage.setItem(CLAVE_LS, json); }
    catch (e) { console.warn('No se pudo guardar', e); }
  }, 250);
}

async function cargar() {
  let txt = null;
  try { txt = ESC ? await ESC.leerDatos() : localStorage.getItem(CLAVE_LS); } catch { txt = null; }
  if (txt) { try { S = normalizar(JSON.parse(txt)); } catch (e) { console.warn('Datos dañados', e); } }
  if (ESC && S.ultimoAuto !== hoyISO()) {
    try { await ESC.respaldoAuto(JSON.stringify(S), hoyISO()); S.ultimoAuto = hoyISO(); guardar(); } catch { /* sin respaldo automático */ }
  }
}

function normalizar(d) {
  const base = estadoInicial();
  const r = Object.assign(base, d);
  const pv = d.perfil || {};
  r.perfil = Object.assign(estadoInicial().perfil, pv);
  // Versión anterior: objetivos de la calculadora → tipo de objetivo
  const mapa = { moderado: 'bajar', leve: 'bajar', ganar: 'subir', mantener: 'mantener' };
  if (mapa[r.perfil.objetivo]) r.perfil.objetivo = mapa[r.perfil.objetivo];
  if (!OBJETIVOS[r.perfil.objetivo]) r.perfil.objetivo = '';
  if (d.version !== 2 && pv.nombre && r.perfil.objetivo && num(pv.kcal)) r.perfil.guardado = true;
  if (!Array.isArray(r.perfil.tiempos) || !r.perfil.tiempos.length) r.perfil.tiempos = clon(TIEMPOS_BASE);
  for (const k of ['alimentos', 'alimentosBorrados', 'noDeseados', 'ajustes']) if (!Array.isArray(r[k])) r[k] = base[k];
  if (!r.diario || typeof r.diario !== 'object') r.diario = {};
  r.control = Object.assign({ inicio: null, meta: '', pesos: [] }, d.control || {});
  // Alimentos nuevos de la base que el usuario aún no tiene (y que no borró)
  const tiene = new Set(r.alimentos.map(a => a.id));
  for (const f of ALIMENTOS_BASE) if (!tiene.has(f[0]) && !r.alimentosBorrados.includes(f[0])) r.alimentos.push(alimentoDeFila(f));
  r.version = 2;
  return r;
}

function aviso(msg) {
  const el = $('#aviso');
  el.textContent = msg; el.classList.add('ver');
  clearTimeout(aviso._t); aviso._t = setTimeout(() => el.classList.remove('ver'), 2600);
}

/* ---------------- Cálculos ---------------- */
function tmbDe(sexo, peso, estatura, edad) {
  const b = 10 * num(peso) + 6.25 * num(estatura) - 5 * num(edad);
  return b + (sexo === 'M' ? 5 : sexo === 'O' ? -78 : -161);
}
function kcalPlan(gasto, objetivo) {
  const g = num(gasto), o = OBJETIVOS[objetivo];
  if (!g || !o) return 0;
  let k = Math.round(g * (1 + o.factor) / 10) * 10;
  if (objetivo === 'bajar' && k < KCAL_MINIMO) k = Math.min(KCAL_MINIMO, g);
  return k;
}
function metas() {
  const p = S.perfil, k = num(p.kcal);
  return { kcal: k, p: k * num(p.pctP) / 400, c: k * num(p.pctC) / 400, g: k * num(p.pctG) / 900 };
}
function metaTiempo(t) {
  const m = metas(), f = num(t.pct) / 100;
  return { kcal: m.kcal * f, p: m.p * f, c: m.c * f, g: m.g * f };
}
const nutItem = it => ({ kcal: it.snap.kcal * it.cant, p: it.snap.p * it.cant, c: it.snap.c * it.cant, g: it.snap.g * it.cant });
const sumar = l => l.reduce((a, b) => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, g: a.g + b.g }), { kcal: 0, p: 0, c: 0, g: 0 });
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
const perfilListo = () => S.perfil.guardado && num(S.perfil.kcal) > 0;

/* ---------------- Texto: búsqueda y no deseados ---------------- */
const normTxt = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function variantes(t) {
  const n = normTxt(t);
  return [...new Set([n, n.replace(/es$/, ''), n.replace(/s$/, '')])].filter(v => v.length >= 3 || v === n);
}
const contiene = (texto, v) => new RegExp(`(^|[^a-z0-9])${v}(e?s)?([^a-z0-9]|$)`).test(texto);
function motivoNoDeseado(a) {
  if (!a) return null;
  const nombre = normTxt(a.nombre), grupo = normTxt(CATS[a.cat] || ''), cat = normTxt(a.cat);
  for (const t of S.noDeseados) {
    if (variantes(t).some(v => v && (contiene(nombre, v) || contiene(grupo, v) || cat === v))) return t;
  }
  return null;
}
const esNoDeseado = a => !!a.excluido || !!motivoNoDeseado(a);

// Busca alimentos por nombre: todas las palabras escritas deben aparecer (sin tildes ni mayúsculas)
function buscarAlimentos(texto, max = 8) {
  const q = normTxt(texto);
  if (!q) return [];
  const palabras = q.split(' ');
  return S.alimentos
    .map(a => {
      const n = normTxt(a.nombre);
      if (!palabras.every(p => n.includes(p.replace(/s$/, '')) || n.includes(p))) return null;
      const puntos = (n.startsWith(q) ? 0 : n.split(' ').some(w => w.startsWith(palabras[0])) ? 1 : 2) + n.length / 1000;
      return { a, puntos };
    })
    .filter(Boolean).sort((x, y) => x.puntos - y.puntos).slice(0, max).map(x => x.a);
}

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
    if (i === alims.length) { const e = errorAjuste(t, meta); if (e < mejor.err) mejor = { err: e, mult: mult.slice() }; return; }
    const a = alims[i];
    for (const m of opciones[i]) { mult[i] = m; rec(i + 1, { kcal: t.kcal + a.kcal * m, p: t.p + a.p * m, c: t.c + a.c * m, g: t.g + a.g * m }); }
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
function nuevoMenuEvitando(evitarPrevio) {
  const usados = [...evitarPrevio];
  const comidas = S.perfil.tiempos.map(t => {
    const items = generarItems(t, usados);
    items.forEach(it => usados.push(it.aid));
    return { tid: t.id, nombre: t.nombre, pct: t.pct, tipo: t.tipo, items };
  });
  return { nombre: '', comidas };
}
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
function espaciosVacios() {
  const faltan = [];
  for (const t of S.perfil.tiempos) for (const cats of ESPACIOS[t.tipo] || ESPACIOS.P) {
    const hay = S.alimentos.some(a => cats.includes(a.cat) && (a.tiempos || '').includes(t.tipo) && !esNoDeseado(a));
    if (!hay) faltan.push(`${t.nombre}: ${cats.map(c => CATS[c].toLowerCase()).join(' o ')}`);
  }
  return [...new Set(faltan)];
}

/* ---------------- Componentes ---------------- */
function barraMacros(t) {
  const m = pctMacros(t);
  return `<div class="barra-macro" title="Proteínas ${fmt(m.p)}% · Carbohidratos ${fmt(m.c)}% · Grasas ${fmt(m.g)}%">
    <span class="bp" style="flex:${m.p}"></span><span class="bc" style="flex:${m.c}"></span><span class="bg" style="flex:${m.g}"></span></div>`;
}
function progreso(etiqueta, real, meta, color, unidad = 'g') {
  const pct = meta > 0 ? real / meta * 100 : 0;
  const st = estadoDif(real, meta, 0.1);
  return `<div class="progreso"><div class="fila"><span>${etiqueta}</span><span>${fmt(real, unidad === 'g' ? 1 : 0)} / ${fmt(meta, unidad === 'g' ? 1 : 0)} ${unidad} <span class="chip ${st}">${fmt(pct)}%</span></span></div>
    <div class="pista"><span style="width:${Math.min(pct, 100)}%;background:${color}"></span></div></div>`;
}
const chipDif = (real, meta) => {
  const d = real - meta;
  return `<span class="chip ${estadoDif(real, meta)}">${d >= 0 ? '+' : ''}${fmt(d)} kcal</span>`;
};
const avisoPerfil = () => `<div class="tarjeta aviso-perfil"><h3>Primero completa tu perfil</h3>
  <p class="ayuda" style="margin:0 0 12px">Con tu gasto calórico y tu tipo de objetivo se calcula la carga calórica de tu plan.</p>
  <button class="btn prim" data-ir="perfil">Ir a Perfil</button></div>`;
const segmento = (actual, opciones, attr) => `<div class="segmento">${opciones.map(([k, t]) =>
  `<button class="${k === actual ? 'activo' : ''}" data-${attr}="${k}">${t}</button>`).join('')}</div>`;

function renderCabecera() {
  const p = S.perfil;
  $('#resumenCabecera').textContent = p.nombre ? `Plan de ${[p.nombre, p.apellido].filter(Boolean).join(' ')}` : 'Planificador personal';
}

/* ================= PERFIL ================= */
function renderPerfil() {
  const el = $('#tab-perfil'), p = S.perfil;
  let elegido = p.objetivo;
  const m = metas();
  el.innerHTML = `
  <div class="titulo-seccion"><h2>Perfil</h2><p>Con tus datos, tu gasto calórico y tu tipo de objetivo se asigna la carga calórica de tu plan.</p></div>
  <div class="rejilla" style="grid-template-columns:minmax(0,1fr) 340px">
    <div class="tarjeta">
      <h2>Datos personales</h2>
      <div class="campos" style="grid-template-columns:1fr 1fr">
        <label class="campo"><b>Nombre</b><input id="pfNombre" value="${esc(p.nombre)}" placeholder="Nombre"></label>
        <label class="campo"><b>Apellido</b><input id="pfApellido" value="${esc(p.apellido)}" placeholder="Apellido"></label>
        <label class="campo"><b>Edad (años)</b><input type="number" id="pfEdad" min="10" max="100" step="1" value="${p.edad}"></label>
        <label class="campo"><b>Estatura (cm)</b><input type="number" id="pfEstatura" min="100" max="230" step="0.5" value="${p.estatura}"></label>
        <label class="campo"><b>Peso actual (kg)</b><input type="number" id="pfPeso" min="20" max="400" step="0.1" value="${p.peso}"></label>
        <label class="campo"><b>Género</b><select id="pfGenero">
          <option value="F" ${p.sexo === 'F' ? 'selected' : ''}>Femenino</option>
          <option value="M" ${p.sexo === 'M' ? 'selected' : ''}>Masculino</option>
          <option value="O" ${p.sexo === 'O' ? 'selected' : ''}>Prefiero no indicarlo</option></select></label>
      </div>
      <h2 style="margin-top:24px">Gasto calórico</h2>
      <div class="campos" style="grid-template-columns:1fr 1fr">
        <label class="campo"><b>Gasto calórico diario (kcal)</b><input type="number" id="pfGasto" min="800" max="6000" step="10" value="${p.gasto}" placeholder="ej. 1680"></label>
      </div>
      <details class="estimar">
        <summary>¿No conoces tu gasto calórico? Estímalo aquí</summary>
        <div class="campos" style="grid-template-columns:minmax(0,1fr) auto;align-items:end;margin-top:10px">
          <label class="campo"><b>Nivel de actividad</b><select id="pfActividad">${ACTIVIDAD.map(([v, t]) => `<option value="${v}" ${v === 1.375 ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <button class="btn" id="pfEstimar">Calcular</button>
        </div>
        <p class="ayuda">Usa la fórmula de Mifflin-St Jeor con tu edad, estatura, peso y género. Es una estimación.</p>
      </details>
      <h2 style="margin-top:24px">Tipo de objetivo</h2>
      <div class="objetivos">${Object.entries(OBJETIVOS).map(([k, o]) => `
        <button type="button" class="objetivo ${k === elegido ? 'sel' : ''}" data-obj="${k}">
          <span class="ico">${o.icono}</span><b>${o.nombre}</b><small>${o.texto}</small>
        </button>`).join('')}</div>
      <div class="acciones" style="margin-top:20px">
        <button class="btn prim" id="pfGuardar" style="padding:11px 28px;font-size:15px">💾 Guardar</button>
      </div>
    </div>
    <div>
      <div class="tarjeta perfil-resumen">
        <div class="avatar">${esc([p.nombre, p.apellido].filter(Boolean).map(x => x[0]).join('').toUpperCase() || '✿')}</div>
        <h3 style="text-align:center;margin:10px 0 2px">${esc([p.nombre, p.apellido].filter(Boolean).join(' ') || 'Sin nombre')}</h3>
        <p class="ayuda" style="text-align:center;margin:0 0 14px">${[p.edad ? fmt(p.edad) + ' años' : '', p.estatura ? fmt(p.estatura) + ' cm' : '', p.peso ? fmt(p.peso, 1) + ' kg' : ''].filter(Boolean).join(' · ')}</p>
        ${perfilListo() ? `
          <div class="plan-asignado">
            <div class="et">Tu plan a seguir</div>
            <div class="cifra">${fmt(p.kcal)} <small>kcal/día</small></div>
            <div class="ayuda" style="margin:2px 0 10px">${OBJETIVOS[p.objetivo].nombre} · gasto ${fmt(p.gasto)} kcal${p.kcalManual ? ' · ajustado a mano' : ''}</div>
            ${barraMacros(m)}
            <div class="leyenda"><span><i style="background:var(--prot)"></i>P ${fmt(m.p)} g</span><span><i style="background:var(--carb)"></i>C ${fmt(m.c)} g</span><span><i style="background:var(--gras)"></i>G ${fmt(m.g)} g</span></div>
          </div>
          ${p.peso && p.estatura ? (() => { const imc = num(p.peso) / (num(p.estatura) / 100) ** 2; return `<div class="kpi" style="margin-top:12px"><div class="et">Índice de masa corporal</div><div class="va" style="font-size:18px">${fmt(imc, 1)}</div><div class="de">${imc < 18.5 ? 'bajo peso' : imc < 25 ? 'rango normal' : imc < 30 ? 'sobrepeso' : 'obesidad'}</div></div>`; })() : ''}`
        : '<p class="ayuda" style="text-align:center">Completa tus datos y presiona Guardar para obtener tu plan.</p>'}
      </div>
    </div>
  </div>`;

  $$('[data-obj]', el).forEach(b => b.onclick = () => {
    elegido = b.dataset.obj;
    $$('[data-obj]', el).forEach(x => x.classList.toggle('sel', x === b));
  });
  $('#pfEstimar').onclick = () => {
    const edad = num($('#pfEdad').value), est = num($('#pfEstatura').value), peso = num($('#pfPeso').value);
    if (!edad || !est || !peso) return aviso('Primero escribe edad, estatura y peso');
    const g = Math.round(tmbDe($('#pfGenero').value, peso, est, edad) * num($('#pfActividad').value) / 10) * 10;
    $('#pfGasto').value = g; aviso(`Gasto estimado: ${fmt(g)} kcal/día`);
  };
  $('#pfGuardar').onclick = () => {
    const v = id => $(id).value.trim();
    const nombre = v('#pfNombre'), edad = num(v('#pfEdad')), estatura = num(v('#pfEstatura')), peso = num(v('#pfPeso')), gasto = num(v('#pfGasto'));
    if (!nombre) return aviso('Escribe tu nombre');
    if (!(edad > 0)) return aviso('Indica tu edad');
    if (!(estatura > 0)) return aviso('Indica tu estatura');
    if (!(peso > 0)) return aviso('Indica tu peso actual');
    if (!(gasto >= 800)) return aviso('Indica tu gasto calórico diario (puedes estimarlo)');
    if (!elegido) return aviso('Elige tu tipo de objetivo');
    const antes = { kcal: num(p.kcal), objetivo: p.objetivo, gasto: num(p.gasto), peso: num(p.peso) };
    Object.assign(p, { nombre, apellido: v('#pfApellido'), edad, estatura, peso, sexo: $('#pfGenero').value, gasto, objetivo: elegido });
    // Se recalcula si cambió el gasto o el objetivo (o es la primera vez); si no, se respeta un ajuste manual
    if (!p.guardado || !p.kcalManual || antes.objetivo !== elegido || antes.gasto !== gasto) {
      p.kcal = kcalPlan(gasto, elegido); p.kcalManual = false;
    }
    if (antes.kcal !== num(p.kcal) || antes.objetivo !== elegido) {
      S.ajustes.unshift({ id: uid(), fecha: hoyISO(), descripcion: `${OBJETIVOS[elegido].nombre} · gasto ${fmt(gasto)} → plan ${fmt(p.kcal)} kcal/día`, motivo: 'Perfil' });
    }
    // El peso del perfil también queda en Control
    const c = S.control;
    if (c.inicio && peso !== antes.peso && peso !== ultimoPeso()) {
      const hoy = hoyISO(), previo = c.pesos.find(x => x.fecha === hoy);
      if (c.inicio.fecha === hoy) c.inicio.peso = peso;
      else if (previo) previo.peso = peso;
      else c.pesos.push({ id: uid(), fecha: hoy, peso, nota: 'Desde Perfil' });
    }
    const primera = !p.guardado;
    p.guardado = true; sugerencias = [];
    guardar(); renderCabecera(); renderPerfil();
    aviso(`Perfil guardado · tu plan: ${fmt(p.kcal)} kcal/día${p.kcal === KCAL_MINIMO && elegido === 'bajar' ? ' (mínimo recomendado)' : ''}`);
    if (primera) setTimeout(() => irA('menu'), 1400);
  };
}

/* ================= MENÚ ================= */
let vistaMenu = 'diario';
let fechaDiario = hoyISO();

function renderMenu() {
  const el = $('#tab-menu');
  if (!perfilListo()) { el.innerHTML = `<div class="titulo-seccion"><h2>Menú</h2></div>` + avisoPerfil(); conectarIr(el); return; }
  el.innerHTML = `
  <div class="titulo-seccion"><h2>Menú</h2><p>${OBJETIVOS[S.perfil.objetivo].nombre} · plan de <b>${fmt(S.perfil.kcal)} kcal/día</b> en ${S.perfil.tiempos.length} tiempos de comida.</p></div>
  ${segmento(vistaMenu, [['nodeseados', '🚫 Alimentos no deseados'], ['sugerencia', '🍽️ Sugerencia de menú'], ['diario', '📋 Control diario']], 'vista')}
  <div id="vistaMenu"></div>`;
  $$('[data-vista]', el).forEach(b => b.onclick = () => { vistaMenu = b.dataset.vista; renderMenu(); });
  ({ nodeseados: vistaNoDeseados, sugerencia: vistaSugerencia, diario: vistaDiario })[vistaMenu]($('#vistaMenu'));
}

/* ---- Alimentos no deseados ---- */
function vistaNoDeseados(el) {
  const excluidos = S.alimentos.filter(esNoDeseado);
  const vacios = espaciosVacios();
  el.innerHTML = `
  <div class="rejilla r2">
    <div class="tarjeta">
      <h3>Alimentos que no quieres comer</h3>
      <div class="acciones">
        <input id="ndTexto" placeholder="ej. atún, queso, lácteos" style="flex:1">
        <button class="btn prim" id="ndAgregar">Agregar</button>
      </div>
      <label class="campo" style="margin-top:10px"><span>o elígelo de la lista</span>
        <select id="ndCatalogo"><option value="">— Elegir alimento —</option>${Object.entries(CATS).map(([k, v]) => {
          const l = S.alimentos.filter(a => a.cat === k && !esNoDeseado(a));
          return l.length ? `<optgroup label="${v}">${l.map(a => `<option value="${esc(a.nombre)}">${esc(a.nombre)}</option>`).join('')}</optgroup>` : '';
        }).join('')}</select></label>
      <div class="chips-nd">${S.noDeseados.length ? S.noDeseados.map((t, i) => `<span class="chip-nd">${esc(t)}<button data-nd="${i}" title="Quitar">✕</button></span>`).join('')
        : '<p class="ayuda">Todavía no hay alimentos no deseados.</p>'}</div>
      <p class="ayuda">Puedes escribir un nombre completo, una parte («queso» quita todos los quesos) o un grupo: proteínas, lácteos, carbohidratos, frutas, verduras o grasas.</p>
    </div>
    <div class="tarjeta">
      <h3>Quedan fuera de las sugerencias (${excluidos.length})</h3>
      ${excluidos.length ? `<div class="ayuda" style="margin:0;line-height:1.7">${excluidos.map(a => esc(a.nombre)).join(' · ')}</div>` : '<p class="ayuda" style="margin:0">Ninguno.</p>'}
      ${vacios.length ? `<div class="alerta roja">Sin opciones para: ${vacios.map(esc).join('; ')}. Esos espacios quedarán vacíos en las sugerencias.</div>` : ''}
      <button class="btn" style="margin-top:14px" data-vista2="sugerencia">Ver sugerencias de menú →</button>
    </div>
  </div>`;
  const agregar = txt => {
    const t = String(txt || '').trim();
    if (!t) return aviso('Escribe un alimento');
    if (S.noDeseados.some(x => normTxt(x) === normTxt(t))) return aviso('Ya está en la lista');
    S.noDeseados.push(t); sugerencias = [];
    const n = S.alimentos.filter(a => motivoNoDeseado(a) === t).length;
    guardar(); vistaNoDeseados(el);
    aviso(n ? `«${t}»: ${n} alimento(s) fuera de las sugerencias` : `«${t}» agregado`);
  };
  $('#ndAgregar').onclick = () => agregar($('#ndTexto').value);
  $('#ndTexto').onkeydown = e => { if (e.key === 'Enter') agregar(e.target.value); };
  $('#ndCatalogo').onchange = e => { if (e.target.value) agregar(e.target.value); };
  $$('[data-nd]', el).forEach(b => b.onclick = () => { S.noDeseados.splice(+b.dataset.nd, 1); sugerencias = []; guardar(); vistaNoDeseados(el); });
  $('[data-vista2]', el).onclick = () => { vistaMenu = 'sugerencia'; renderMenu(); };
}

/* ---- Sugerencia de menú ---- */
function vistaSugerencia(el) {
  const m = metas();
  if (!sugerencias.length) generarSugerencias(S.numSugerencias || 3);
  el.innerHTML = `
  <div class="tarjeta">
    <div class="acciones">
      <div style="flex:1;min-width:200px"><h3 style="margin:0">Menús sugeridos para ${fmt(m.kcal)} kcal</h3>
        <p class="ayuda" style="margin:4px 0 0">${S.noDeseados.length ? `Sin: ${S.noDeseados.map(esc).join(', ')}.` : 'Sin alimentos excluidos.'} Las porciones se ajustan a tu objetivo.</p></div>
      <label style="font-size:13px;color:var(--suave)">Cantidad
        <select id="numSug" style="margin-left:6px">${[1, 2, 3, 4, 5].map(n => `<option ${n === (S.numSugerencias || 3) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="btn prim" id="regenSug">🎲 Otras sugerencias</button>
    </div>
  </div>
  ${sugerencias.map((mn, i) => tarjetaSugerencia(mn, i, m)).join('')}`;
  $('#numSug').onchange = e => { S.numSugerencias = +e.target.value; guardar(); generarSugerencias(S.numSugerencias); vistaSugerencia(el); };
  $('#regenSug').onclick = () => { generarSugerencias(S.numSugerencias || 3); vistaSugerencia(el); };
  $$('[data-sug]', el).forEach(card => {
    const i = +card.dataset.sug, mn = sugerencias[i];
    $('[data-otra]', card).onclick = () => {
      const otros = sugerencias.filter((_, j) => j !== i).flatMap(x => x.comidas.flatMap(c => c.items.map(it => it.aid)));
      sugerencias[i] = Object.assign(nuevoMenuEvitando([...otros, ...mn.comidas.flatMap(c => c.items.map(it => it.aid))]), { nombre: mn.nombre });
      vistaSugerencia(el);
    };
    $('[data-usar]', card).onclick = () => {
      const fecha = hoyISO(), dia = diaDe(fecha);
      const hay = Object.values(dia.items).some(l => l.length);
      if (hay && !confirm('Hoy ya tienes alimentos registrados. ¿Agregar los de esta sugerencia a lo que ya hay?')) return;
      for (const cm of mn.comidas) {
        const lista = (dia.items[cm.tid] ||= []);
        for (const it of cm.items) lista.push(entradaDesde(it.snap, it.aid, it.cant, 'porcion'));
      }
      fechaDiario = fecha; vistaMenu = 'diario'; guardar(); renderMenu();
      aviso('Sugerencia copiada al control diario de hoy');
    };
  });
}
function tarjetaSugerencia(mn, i, m) {
  const t = totMenu(mn);
  return `<div class="tarjeta sug" data-sug="${i}">
    <div class="acciones"><h3 style="margin:0">${esc(mn.nombre)}</h3><span class="espacio"></span>
      <b style="font-size:18px">${fmt(t.kcal)} kcal</b> ${chipDif(t.kcal, m.kcal)}</div>
    <div style="font-size:13px;margin:6px 0 8px"><span class="p">P ${fmt(t.p)} g</span> · <span class="c">C ${fmt(t.c)} g</span> · <span class="g">G ${fmt(t.g)} g</span></div>
    ${barraMacros(t)}
    <div class="sug-comidas">${mn.comidas.map(cm => { const tc = totComida(cm); return `<div class="sug-comida">
      <div class="sug-cab"><b>${esc(cm.nombre)}</b><span>${fmt(tc.kcal)} kcal</span></div>
      <ul>${cm.items.map(it => `<li><span>${esc(it.snap.nombre)}</span><small>${fmt(it.cant, 2)} × ${esc(it.snap.porcion)} · ${fmt(nutItem(it).kcal)} kcal</small></li>`).join('') || '<li><small>Sin opciones disponibles</small></li>'}</ul>
    </div>`; }).join('')}</div>
    <div class="acciones" style="margin-top:12px">
      <button class="btn mini prim" data-usar>📋 Usar hoy en el control diario</button>
      <button class="btn mini" data-otra>🎲 Otra opción</button>
    </div>
  </div>`;
}

/* ---- Control diario ---- */
function diaDe(fecha) {
  const d = (S.diario[fecha] ||= { items: {} });
  d.items ||= {};
  return d;
}
function entradaDesde(base, aid, cant, unidad) {
  const f = unidad === 'g' ? cant / (num(base.gramos) || 100) : cant;
  return {
    id: uid(), aid: aid || null, nombre: base.nombre, cant, unidad,
    base: { porcion: base.porcion, gramos: num(base.gramos), kcal: num(base.kcal), p: num(base.p), c: num(base.c), g: num(base.g) },
    kcal: base.kcal * f, p: base.p * f, c: base.c * f, g: base.g * f,
  };
}
function recalcular(e) {
  const f = e.unidad === 'g' ? e.cant / (e.base.gramos || 100) : e.cant;
  Object.assign(e, { kcal: e.base.kcal * f, p: e.base.p * f, c: e.base.c * f, g: e.base.g * f });
}
const totDia = fecha => sumar(Object.values((S.diario[fecha] || { items: {} }).items).flat());
const textoCant = e => e.unidad === 'g' ? `${fmt(e.cant)} g` : `${fmt(e.cant, 2)} × ${e.base.porcion}`;

let agregando = null; // { tid, aid } o { tid, nuevo: true, texto }

function vistaDiario(el) {
  const m = metas(), dia = diaDe(fechaDiario), tot = totDia(fechaDiario);
  const resta = m.kcal - tot.kcal;
  const esHoy = fechaDiario === hoyISO();
  el.innerHTML = `
  <div class="tarjeta diario-cab">
    <div class="fecha-nav">
      <button class="btn" id="dAnt" title="Día anterior">◀</button>
      <label class="fecha-sel"><span>${esHoy ? 'Hoy' : diaSemana(fechaDiario)}</span><input type="date" id="dFecha" value="${fechaDiario}"></label>
      <button class="btn" id="dSig" title="Día siguiente">▶</button>
      ${esHoy ? '' : '<button class="btn mini" id="dHoy">Ir a hoy</button>'}
    </div>
    <div class="resumen-dia">
      <div class="anillo-dia" style="--pct:${Math.min(100, m.kcal ? tot.kcal / m.kcal * 100 : 0)};--col:${tot.kcal > m.kcal * 1.07 ? 'var(--rojo)' : 'var(--prot)'}">
        <div><b>${fmt(tot.kcal)}</b><small>de ${fmt(m.kcal)} kcal</small></div>
      </div>
      <div class="resumen-datos">
        <div class="kpi ${resta >= 0 ? 'verde' : 'carb'}"><div class="et">${resta >= 0 ? 'Te quedan' : 'Te pasaste por'}</div><div class="va">${fmt(Math.abs(resta))} kcal</div></div>
        ${progreso('<span class="p">Proteínas</span>', tot.p, m.p, 'var(--prot)')}
        ${progreso('<span class="c">Carbohidratos</span>', tot.c, m.c, 'var(--carb)')}
        ${progreso('<span class="g">Grasas</span>', tot.g, m.g, 'var(--gras)')}
      </div>
    </div>
  </div>
  ${S.perfil.tiempos.map(t => tarjetaTiempo(t, dia)).join('')}
  <p class="ayuda">Las calorías se calculan con la base de alimentos (valores aproximados). Si un alimento no aparece, puedes agregarlo con sus calorías y quedará guardado para la próxima vez.</p>`;

  $('#dAnt').onclick = () => { fechaDiario = sumarDias(fechaDiario, -1); agregando = null; vistaDiario(el); };
  $('#dSig').onclick = () => { fechaDiario = sumarDias(fechaDiario, 1); agregando = null; vistaDiario(el); };
  $('#dFecha').onchange = e => { if (e.target.value) { fechaDiario = e.target.value; agregando = null; vistaDiario(el); } };
  if (!esHoy) $('#dHoy').onclick = () => { fechaDiario = hoyISO(); agregando = null; vistaDiario(el); };

  $$('.tiempo-dia', el).forEach(card => {
    const tid = card.dataset.tid, lista = (dia.items[tid] ||= []);
    const buscador = $('[data-buscar]', card), cajaRes = $('.sugs-lista', card);
    if (buscador) {
      const pintar = () => {
        const txt = buscador.value.trim();
        if (!txt) { cajaRes.innerHTML = ''; return; }
        const res = buscarAlimentos(txt);
        cajaRes.innerHTML = res.map(a => `<button data-elegir="${a.id}"><span>${esc(a.nombre)}</span><small>${esc(a.porcion)} · ${fmt(a.kcal)} kcal</small></button>`).join('') +
          `<button data-nuevo class="nuevo"><span>➕ ${res.length ? 'Otro: ' : ''}«${esc(txt)}»</span><small>${res.length ? 'no es ninguno de estos' : 'no está en la lista'} — agregarlo con sus calorías</small></button>`;
        $$('[data-elegir]', cajaRes).forEach(b => b.onclick = () => { agregando = { tid, aid: b.dataset.elegir }; vistaDiario(el); });
        $('[data-nuevo]', cajaRes).onclick = () => { agregando = { tid, nuevo: true, texto: txt }; vistaDiario(el); };
      };
      buscador.oninput = pintar;
      buscador.onkeydown = e => { if (e.key === 'Enter') { const b = $('[data-elegir]', cajaRes) || $('[data-nuevo]', cajaRes); if (b) b.click(); } };
    }
    // Formulario para la cantidad de un alimento elegido
    const fa = $('.form-agregar', card);
    if (fa && agregando && agregando.tid === tid && !agregando.nuevo) {
      const a = alimento(agregando.aid);
      const cant = $('[data-f=cant]', fa), uni = $('[data-f=uni]', fa), prev = $('[data-f=prev]', fa);
      const ver = () => { const e = entradaDesde(a, a.id, num(cant.value), uni.value); prev.innerHTML = `<b>${fmt(e.kcal)} kcal</b> · P ${fmt(e.p, 1)} · C ${fmt(e.c, 1)} · G ${fmt(e.g, 1)} g`; };
      uni.onchange = () => { cant.value = uni.value === 'g' ? (a.gramos || 100) : 1; cant.step = uni.value === 'g' ? 5 : 0.25; ver(); };
      cant.oninput = ver; ver(); cant.focus(); cant.select();
      const ok = () => {
        if (!(num(cant.value) > 0)) return aviso('Indica la cantidad');
        lista.push(entradaDesde(a, a.id, num(cant.value), uni.value));
        agregando = null; guardar(); vistaDiario(el); aviso(`${a.nombre} agregado`);
      };
      $('[data-f=ok]', fa).onclick = ok;
      cant.onkeydown = e => { if (e.key === 'Enter') ok(); };
      $('[data-f=no]', fa).onclick = () => { agregando = null; vistaDiario(el); };
    }
    // Formulario para un alimento nuevo (se guarda en la base)
    if (fa && agregando && agregando.tid === tid && agregando.nuevo) {
      $('[data-f=nombre]', fa).focus();
      $('[data-f=ok]', fa).onclick = () => {
        const v = k => $(`[data-f=${k}]`, fa).value.trim();
        const nombre = v('nombre'), kcal = num(v('kcal')), cant = num(v('cant')) || 1;
        if (!nombre) return aviso('Escribe el nombre del alimento');
        if (!(kcal >= 0) || v('kcal') === '') return aviso('Indica las calorías de una porción');
        const a = { id: uid(), nombre, cat: 'otro', porcion: v('porcion') || '1 porción', gramos: num(v('gramos')) || 100, kcal, p: num(v('p')), c: num(v('c')), g: num(v('g')), tiempos: '', excluido: false, propio: true };
        S.alimentos.push(a);
        lista.push(entradaDesde(a, a.id, cant, 'porcion'));
        agregando = null; guardar(); vistaDiario(el); aviso(`${nombre} agregado y guardado en tus alimentos`);
      };
      $('[data-f=no]', fa).onclick = () => { agregando = null; vistaDiario(el); };
    }
    // Entradas ya registradas
    $$('tr[data-e]', card).forEach(tr => {
      const e = lista.find(x => x.id === tr.dataset.e);
      $('[data-cant]', tr).onchange = ev => { const v = num(ev.target.value); if (v > 0) { e.cant = v; recalcular(e); } guardar(); vistaDiario(el); };
      $('[data-quitar]', tr).onclick = () => { dia.items[tid] = lista.filter(x => x !== e); guardar(); vistaDiario(el); };
    });
    const ab = $('[data-abrir]', card), ce = $('[data-cerrar]', card);
    if (ab) ab.onclick = () => { agregando = { tid, buscar: true }; vistaDiario(el); };
    if (ce) ce.onclick = () => { agregando = null; vistaDiario(el); };
    if (agregando && agregando.tid === tid && agregando.buscar) buscador.focus();
  });
}

function tarjetaTiempo(t, dia) {
  const lista = dia.items[t.id] || [], tot = sumar(lista), mt = metaTiempo(t);
  const abierto = agregando && agregando.tid === t.id;
  let form = '';
  if (abierto && agregando.aid) {
    const a = alimento(agregando.aid);
    form = `<div class="form-agregar">
      <div class="fa-nombre">${esc(a.nombre)} ${motivoNoDeseado(a) ? '<span class="chip alto">no deseado</span>' : ''}</div>
      <div class="fa-fila">
        <label class="campo"><b>Cantidad</b><input type="number" data-f="cant" value="1" min="0" step="0.25"></label>
        <label class="campo"><b>Medida</b><select data-f="uni"><option value="porcion">porción: ${esc(a.porcion)}</option><option value="g">gramos</option></select></label>
      </div>
      <div class="fa-prev" data-f="prev"></div>
      <div class="acciones"><button class="btn prim" data-f="ok">Agregar</button><button class="btn" data-f="no">Cancelar</button></div>
    </div>`;
  } else if (abierto && agregando.nuevo) {
    form = `<div class="form-agregar">
      <div class="fa-nombre">Alimento nuevo</div>
      <div class="fa-fila">
        <label class="campo" style="grid-column:1/-1"><b>Nombre</b><input data-f="nombre" value="${esc(agregando.texto)}"></label>
        <label class="campo"><b>Porción</b><input data-f="porcion" value="1 porción" placeholder="ej. 1 taza, 1 unidad"></label>
        <label class="campo"><b>Gramos de la porción</b><input type="number" data-f="gramos" placeholder="opcional"></label>
        <label class="campo"><b>Calorías por porción</b><input type="number" data-f="kcal" placeholder="kcal (ver etiqueta)"></label>
        <label class="campo"><b>Porciones que comiste</b><input type="number" data-f="cant" value="1" step="0.25" min="0"></label>
        <label class="campo"><b class="p">Proteína (g)</b><input type="number" data-f="p" placeholder="opcional"></label>
        <label class="campo"><b class="c">Carbohidratos (g)</b><input type="number" data-f="c" placeholder="opcional"></label>
        <label class="campo"><b class="g">Grasas (g)</b><input type="number" data-f="g" placeholder="opcional"></label>
      </div>
      <p class="ayuda">Las calorías suelen venir en la etiqueta del empaque. Queda guardado en tus alimentos para la próxima vez.</p>
      <div class="acciones"><button class="btn prim" data-f="ok">Guardar y agregar</button><button class="btn" data-f="no">Cancelar</button></div>
    </div>`;
  } else if (abierto) {
    form = `<div class="buscador"><div class="acciones"><input data-buscar placeholder="Escribe el alimento: arroz, pollo, café…" autocomplete="off" style="flex:1"><button class="btn mini" data-cerrar>Cerrar</button></div><div class="sugs-lista"></div></div>`;
  }
  return `<div class="tarjeta tiempo-dia" data-tid="${t.id}">
    <div class="acciones td-cab">
      <h3 style="margin:0">${esc(t.nombre)}</h3>
      <span class="espacio"></span>
      <span><b>${fmt(tot.kcal)}</b> / ${fmt(mt.kcal)} kcal</span> ${lista.length ? chipDif(tot.kcal, mt.kcal) : ''}
    </div>
    ${lista.length ? `<div class="tabla-scroll"><table class="tabla-dia"><tbody>
      ${lista.map(e => `<tr data-e="${e.id}">
        <td><b>${esc(e.nombre)}</b><small>${esc(textoCant(e))}</small></td>
        <td class="n"><input type="number" data-cant value="${e.cant}" min="0" step="${e.unidad === 'g' ? 5 : 0.25}" title="${e.unidad === 'g' ? 'gramos' : 'porciones'}"><small>${e.unidad === 'g' ? 'g' : 'porc.'}</small></td>
        <td class="n"><b>${fmt(e.kcal)}</b><small>kcal</small></td>
        <td><button class="btn mini peligro" data-quitar title="Quitar">✕</button></td></tr>`).join('')}
    </tbody></table></div>` : '<p class="ayuda" style="margin:8px 0">Aún no registras nada en este tiempo.</p>'}
    ${form}
    ${abierto ? '' : '<button class="btn mini" data-abrir style="margin-top:8px">+ Agregar alimento</button>'}
  </div>`;
}

/* ================= CONTROL (peso + calorías) ================= */
function pesosControl() {
  const c = S.control, l = [];
  if (c.inicio) l.push({ fecha: c.inicio.fecha, peso: num(c.inicio.peso), inicio: true, nota: 'Peso inicial' });
  c.pesos.forEach(p => l.push({ ...p, peso: num(p.peso) }));
  return l.sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.inicio ? -1 : 1));
}
const ultimoPeso = () => { const l = pesosControl(); return l.length ? l[l.length - 1].peso : 0; };
function sincronizarPeso() { const u = ultimoPeso(); if (u) S.perfil.peso = u; }

function graficoPeso(pts, meta) {
  if (pts.length < 2) return '<p class="vacio">Registra tu peso en al menos 2 fechas para ver la tendencia.</p>';
  const W = 560, H = 210, pad = { l: 44, r: 14, t: 14, b: 28 };
  const ps = pts.map(r => num(r.peso));
  if (num(meta) > 0) ps.push(num(meta));
  let min = Math.min(...ps), max = Math.max(...ps);
  if (max - min < 1) { min -= 0.5; max += 0.5; }
  const t0 = new Date(pts[0].fecha).getTime(), t1 = new Date(pts[pts.length - 1].fecha).getTime();
  const x = f => pad.l + (new Date(f).getTime() - t0) / ((t1 - t0) || 1) * (W - pad.l - pad.r);
  const y = v => pad.t + (max - v) / (max - min) * (H - pad.t - pad.b);
  const linea = pts.map((r, i) => `${i ? 'L' : 'M'}${x(r.fecha).toFixed(1)},${y(num(r.peso)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">
    ${num(meta) > 0 ? `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(num(meta))}" y2="${y(num(meta))}" stroke="#7a55a8" stroke-dasharray="5 4"/><text x="${W - pad.r}" y="${y(num(meta)) - 5}" font-size="11" fill="#7a55a8" text-anchor="end">Meta ${fmt(meta, 1)} kg</text>` : ''}
    ${[min, (min + max) / 2, max].map(v => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e6ebe1"/><text x="${pad.l - 6}" y="${y(v) + 4}" font-size="11" fill="#66736b" text-anchor="end">${fmt(v, 1)}</text>`).join('')}
    <path d="${linea}" fill="none" stroke="#1f4535" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map(r => `<circle cx="${x(r.fecha)}" cy="${y(num(r.peso))}" r="3.5" fill="#1f4535"><title>${fechaLarga(r.fecha)}: ${fmt(r.peso, 1)} kg</title></circle>`).join('')}
    <text x="${pad.l}" y="${H - 8}" font-size="11" fill="#66736b">${fechaLarga(pts[0].fecha)}</text>
    <text x="${W - pad.r}" y="${H - 8}" font-size="11" fill="#66736b" text-anchor="end">${fechaLarga(pts[pts.length - 1].fecha)}</text>
  </svg>`;
}

function tablaCalorias() {
  const k = num(S.perfil.kcal);
  const fechas = Object.keys(S.diario).filter(f => Object.values(S.diario[f].items || {}).some(l => l.length)).sort().reverse().slice(0, 14);
  if (!fechas.length) return '<p class="vacio">Aún no hay días registrados en Menú → Control diario.</p>';
  const prom = fechas.reduce((a, f) => a + totDia(f).kcal, 0) / fechas.length;
  const enMeta = fechas.filter(f => estadoDif(totDia(f).kcal, k, 0.1) !== 'alto').length;
  return `<div class="kpis" style="margin-bottom:12px">
      <div class="kpi"><div class="et">Promedio diario</div><div class="va">${fmt(prom)} kcal</div><div class="de">últimos ${fechas.length} días registrados</div></div>
      <div class="kpi verde"><div class="et">Días dentro del plan</div><div class="va">${enMeta} de ${fechas.length}</div><div class="de">sin pasarse más de 10%</div></div>
    </div>
    <div class="tabla-scroll"><table><thead><tr><th>Día</th><th class="n">Consumido</th><th class="n">Plan</th><th class="n">Diferencia</th></tr></thead><tbody>
    ${fechas.map(f => { const t = totDia(f); return `<tr><td><button class="enlace" data-dia="${f}">${diaSemana(f)} ${fechaLarga(f)}</button></td><td class="n"><b>${fmt(t.kcal)}</b></td><td class="n">${fmt(k)}</td><td class="n">${chipDif(t.kcal, k)}</td></tr>`; }).join('')}
    </tbody></table></div>`;
}

let editandoInicio = false;
function renderControl() {
  const el = $('#tab-control'), c = S.control;
  if (!c.inicio || editandoInicio) {
    const ini = c.inicio || { fecha: hoyISO(), peso: S.perfil.peso };
    el.innerHTML = `
    <div class="titulo-seccion"><h2>Control</h2><p>Registra tu peso inicial y ve actualizándolo para ver tu avance.</p></div>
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
    </div>
    <div class="tarjeta"><h2>Calorías por día</h2>${tablaCalorias()}</div>`;
    $('#ctGuardarIni').onclick = () => {
      const fecha = $('#ctFechaIni').value, peso = num($('#ctPesoIni').value);
      if (!fecha) return aviso('Indica la fecha de inicio');
      if (fecha > hoyISO()) return aviso('La fecha de inicio no puede ser futura');
      if (!(peso > 0)) return aviso('Indica el peso inicial');
      c.inicio = { fecha, peso }; c.meta = $('#ctMeta').value ? num($('#ctMeta').value) : '';
      editandoInicio = false; sincronizarPeso(); guardar(); renderControl(); aviso('Punto de partida guardado');
    };
    if (c.inicio) $('#ctCancelarIni').onclick = () => { editandoInicio = false; renderControl(); };
    conectarDias(el);
    return;
  }
  const l = pesosControl(), act = l[l.length - 1];
  const total = act.peso - num(c.inicio.peso);
  const ultimo = l.length > 1 ? act.peso - l[l.length - 2].peso : null;
  const dias = Math.max(0, Math.round((new Date(act.fecha) - new Date(c.inicio.fecha)) / 864e5));
  const ritmo = dias >= 7 ? total / dias * 7 : null;
  const meta = num(c.meta), falta = meta ? act.peso - meta : null;
  const signo = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), 1);
  const avance = meta && num(c.inicio.peso) !== meta ? Math.max(0, Math.min(100, (num(c.inicio.peso) - act.peso) / (num(c.inicio.peso) - meta) * 100)) : null;
  el.innerHTML = `
  <div class="titulo-seccion"><h2>Control</h2><p>Tu avance desde el ${fechaLarga(c.inicio.fecha)}.</p></div>
  <div class="kpis" style="margin-bottom:20px">
    <div class="kpi"><div class="et">Peso inicial</div><div class="va">${fmt(c.inicio.peso, 1)} kg</div><div class="de">${fechaLarga(c.inicio.fecha)}</div></div>
    <div class="kpi verde"><div class="et">Peso actual</div><div class="va">${fmt(act.peso, 1)} kg</div><div class="de">${fechaLarga(act.fecha)}</div></div>
    <div class="kpi ${total < 0 ? 'prot' : total > 0 ? 'carb' : ''}"><div class="et">Cambio total</div><div class="va">${signo(total)} kg</div><div class="de">en ${dias} días</div></div>
    <div class="kpi"><div class="et">Último cambio</div><div class="va">${ultimo === null ? '—' : signo(ultimo) + ' kg'}</div><div class="de">${l.length > 1 ? 'vs ' + fechaLarga(l[l.length - 2].fecha) : 'sin registros aún'}</div></div>
    <div class="kpi"><div class="et">Ritmo promedio</div><div class="va">${ritmo === null ? '—' : signo(ritmo) + ' kg'}</div><div class="de">${ritmo === null ? 'se calcula a partir de 7 días' : 'por semana'}</div></div>
    <div class="kpi gras"><div class="et">Meta</div><div class="va">${meta ? fmt(meta, 1) + ' kg' : '—'}</div><div class="de">${meta ? (falta > 0 ? `faltan ${fmt(falta, 1)} kg` : '¡meta alcanzada!') + (avance !== null ? ` · ${fmt(avance)}%` : '') : 'defínela en el punto de partida'}</div></div>
  </div>
  <div class="rejilla" style="grid-template-columns:380px minmax(0,1fr)">
    <div class="tarjeta">
      <h2>Actualizar peso</h2>
      <div class="campos" style="grid-template-columns:1fr 1fr">
        <label class="campo"><b>Fecha</b><input type="date" id="ctFecha" value="${hoyISO()}"></label>
        <label class="campo"><b>Peso (kg)</b><input type="number" id="ctPeso" step="0.1" min="20" max="400" placeholder="${fmt(act.peso, 1)}"></label>
        <label class="campo" style="grid-column:1/-1"><b>Nota <span style="font-weight:400;color:var(--suave)">opcional</span></b><input id="ctNota" placeholder="ej. en ayunas"></label>
      </div>
      <button class="btn prim" id="ctActualizar" style="margin-top:14px;width:100%;padding:11px">⚖️ Actualizar peso</button>
      <button class="btn mini" id="ctEditarIni" style="margin-top:12px">Editar punto de partida / meta</button>
    </div>
    <div class="tarjeta"><h2>Evolución del peso</h2>${graficoPeso(l, meta)}</div>
  </div>
  <div class="rejilla r2">
    <div class="tarjeta">
      <h2>Historial de peso</h2>
      <div class="tabla-scroll"><table><thead><tr><th>Fecha</th><th class="n">Peso</th><th class="n">Vs anterior</th><th class="n">Vs inicial</th><th></th></tr></thead><tbody>
      ${l.map((r, i) => ({ r, i })).reverse().map(({ r, i }) => {
        const dAnt = i > 0 ? r.peso - l[i - 1].peso : null, dIni = r.peso - num(c.inicio.peso);
        const cls = v => v < 0 ? 'ok' : v > 0 ? 'alto' : '';
        return `<tr ${r.inicio ? '' : `data-pid="${r.id}"`}><td>${fechaLarga(r.fecha)} ${r.inicio ? '<span class="chip">Inicio</span>' : ''}${r.nota && !r.inicio ? `<small style="display:block;color:var(--suave)">${esc(r.nota)}</small>` : ''}</td>
          <td class="n"><b>${fmt(r.peso, 1)} kg</b></td>
          <td class="n">${dAnt === null ? '—' : `<span class="chip ${cls(dAnt)}">${signo(dAnt)}</span>`}</td>
          <td class="n">${r.inicio ? '—' : `<span class="chip ${cls(dIni)}">${signo(dIni)}</span>`}</td>
          <td>${r.inicio ? '' : '<button class="btn mini peligro" data-delp>✕</button>'}</td></tr>`;
      }).join('')}
      </tbody></table></div>
    </div>
    <div class="tarjeta"><h2>Calorías por día</h2>${tablaCalorias()}</div>
  </div>`;
  $('#ctActualizar').onclick = () => {
    const fecha = $('#ctFecha').value, peso = num($('#ctPeso').value);
    if (!fecha) return aviso('Indica la fecha');
    if (!(peso > 0)) return aviso('Indica el peso');
    if (fecha < c.inicio.fecha && !confirm('Esa fecha es anterior a tu punto de partida. ¿Guardarla de todas formas?')) return;
    if (fecha === c.inicio.fecha) return aviso('Esa es la fecha del peso inicial; edítalo en «Editar punto de partida»');
    const previo = c.pesos.find(p => p.fecha === fecha);
    if (previo) {
      if (!confirm(`Ya hay ${fmt(previo.peso, 1)} kg el ${fechaLarga(fecha)}. ¿Reemplazarlo por ${fmt(peso, 1)} kg?`)) return;
      previo.peso = peso; previo.nota = $('#ctNota').value.trim();
    } else c.pesos.push({ id: uid(), fecha, peso, nota: $('#ctNota').value.trim() });
    sincronizarPeso(); guardar(); renderControl(); aviso(`Peso actualizado: ${fmt(peso, 1)} kg`);
  };
  $('#ctPeso').onkeydown = e => { if (e.key === 'Enter') $('#ctActualizar').click(); };
  $('#ctEditarIni').onclick = () => { editandoInicio = true; renderControl(); };
  $$('tr[data-pid]', el).forEach(tr => $('[data-delp]', tr).onclick = () => {
    const p = c.pesos.find(x => x.id === tr.dataset.pid);
    if (!confirm(`¿Eliminar el peso del ${fechaLarga(p.fecha)} (${fmt(p.peso, 1)} kg)?`)) return;
    c.pesos = c.pesos.filter(x => x !== p); sincronizarPeso(); guardar(); renderControl();
  });
  conectarDias(el);
}
function conectarDias(el) {
  $$('[data-dia]', el).forEach(b => b.onclick = () => { fechaDiario = b.dataset.dia; vistaMenu = 'diario'; agregando = null; irA('menu'); });
}

/* ================= CONFIGURACIÓN ================= */
let vistaConfig = 'plan';
let filtroAlim = '';
function renderConfig() {
  const el = $('#tab-config');
  el.innerHTML = `
  <div class="titulo-seccion"><h2>Configuración</h2><p>Ajustes del plan, base de alimentos y respaldo de tus datos.</p></div>
  ${segmento(vistaConfig, [['plan', '⚙️ Plan y tiempos de comida'], ['alimentos', '🥕 Alimentos'], ['respaldo', '💾 Respaldo']], 'cfg')}
  <div id="vistaConfig"></div>`;
  $$('[data-cfg]', el).forEach(b => b.onclick = () => { vistaConfig = b.dataset.cfg; renderConfig(); });
  ({ plan: cfgPlan, alimentos: cfgAlimentos, respaldo: cfgRespaldo })[vistaConfig]($('#vistaConfig'));
}

function cfgPlan(el) {
  const p = S.perfil;
  const auto = kcalPlan(p.gasto, p.objetivo);
  el.innerHTML = `
  <div class="rejilla r2">
    <div class="tarjeta">
      <h3>Carga calórica del plan</h3>
      ${perfilListo() ? `
        <div class="cifra">${fmt(p.kcal)} <small>kcal/día</small></div>
        <p class="ayuda">${OBJETIVOS[p.objetivo].nombre} con un gasto de ${fmt(p.gasto)} kcal → cálculo automático: <b>${fmt(auto)} kcal</b>
          (${p.objetivo === 'bajar' ? '22,5% menos, sin bajar de 1 200' : p.objetivo === 'subir' ? '10% más' : 'igual al gasto'}).</p>
        <div class="campos" style="grid-template-columns:minmax(0,1fr) auto auto;align-items:end;margin-top:12px">
          <label class="campo"><b>Ajustar a mano (kcal/día)</b><input type="number" id="cfKcal" step="10" min="800" value="${p.kcal}"></label>
          <button class="btn prim" id="cfUsar">Usar este valor</button>
          ${p.kcalManual ? '<button class="btn" id="cfAuto">Volver al automático</button>' : ''}
        </div>
        <p class="ayuda">Solo si te lo indicó un profesional. Si cambias tu gasto u objetivo en Perfil, se vuelve a calcular.</p>`
      : '<p class="ayuda">Completa tu Perfil para calcular el plan.</p><button class="btn prim" data-ir="perfil">Ir a Perfil</button>'}
    </div>
    <div class="tarjeta">
      <h3>Distribución de macronutrientes</h3>
      <div class="campos" style="grid-template-columns:1fr 1fr 1fr">
        <label class="campo"><b class="p">Proteínas %</b><input type="number" data-pct="pctP" value="${p.pctP}" min="0" max="100"></label>
        <label class="campo"><b class="c">Carbohidratos %</b><input type="number" data-pct="pctC" value="${p.pctC}" min="0" max="100"></label>
        <label class="campo"><b class="g">Grasas %</b><input type="number" data-pct="pctG" value="${p.pctG}" min="0" max="100"></label>
      </div>
      <div id="cfMacros" style="margin-top:12px"></div>
    </div>
  </div>
  <div class="tarjeta">
    <div class="acciones"><h3 style="margin:0">Tiempos de comida</h3><span class="espacio"></span>
      <button class="btn mini" id="cfAgregarT">+ Tiempo</button><button class="btn mini" id="cfBaseT">4 tiempos por defecto</button></div>
    <div class="tabla-scroll" style="margin-top:10px"><table id="cfTiempos"></table></div>
    <p class="ayuda">El tipo define qué alimentos usan las sugerencias: Desayuno, Plato fuerte (almuerzo/cena) o Merienda.</p>
  </div>`;
  conectarIr(el);
  if (perfilListo()) {
    $('#cfUsar').onclick = () => {
      const k = Math.round(num($('#cfKcal').value));
      if (k < 800) return aviso('El valor es muy bajo');
      p.kcal = k; p.kcalManual = k !== auto; sugerencias = [];
      S.ajustes.unshift({ id: uid(), fecha: hoyISO(), descripcion: `Plan ajustado a ${fmt(k)} kcal/día`, motivo: 'Configuración' });
      guardar(); cfgPlan(el); aviso(`Plan: ${fmt(k)} kcal/día`);
    };
    if (p.kcalManual) $('#cfAuto').onclick = () => { p.kcal = auto; p.kcalManual = false; sugerencias = []; guardar(); cfgPlan(el); aviso(`Plan: ${fmt(auto)} kcal/día`); };
  }
  const macros = () => {
    const m = metas(), suma = num(p.pctP) + num(p.pctC) + num(p.pctG);
    $('#cfMacros').innerHTML = `${barraMacros(m)}<div class="leyenda"><span><i style="background:var(--prot)"></i>${fmt(m.p)} g</span><span><i style="background:var(--carb)"></i>${fmt(m.c)} g</span><span><i style="background:var(--gras)"></i>${fmt(m.g)} g</span></div>
      ${Math.round(suma) !== 100 ? `<div class="alerta roja">Suman ${fmt(suma)}%; deben sumar 100%.</div>` : ''}`;
  };
  $$('[data-pct]', el).forEach(i => i.oninput = () => { p[i.dataset.pct] = num(i.value); sugerencias = []; guardar(); macros(); pintarTiempos(); });
  macros();
  const pintarTiempos = () => {
    let suma = 0;
    $('#cfTiempos').innerHTML = `<thead><tr><th>Nombre</th><th>Tipo</th><th class="n">%</th><th class="n">kcal</th><th></th></tr></thead><tbody>
      ${p.tiempos.map((t, i) => { suma += num(t.pct); return `<tr data-i="${i}">
        <td><input data-t="nombre" value="${esc(t.nombre)}" style="width:130px"></td>
        <td><select data-t="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${t.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
        <td class="n"><input type="number" data-t="pct" value="${t.pct}" min="0" max="100" style="width:64px"></td>
        <td class="n">${fmt(metaTiempo(t).kcal)}</td>
        <td><button class="btn mini peligro" data-qt="${i}">✕</button></td></tr>`; }).join('')}
      <tr class="total"><td colspan="2">Total</td><td class="n"><span class="chip ${Math.round(suma) === 100 ? 'ok' : 'alto'}">${fmt(suma)}%</span></td><td class="n">${fmt(num(p.kcal) * suma / 100)}</td><td></td></tr></tbody>`;
    $$('#cfTiempos tr[data-i]').forEach(tr => {
      const t = p.tiempos[+tr.dataset.i];
      $$('[data-t]', tr).forEach(inp => inp.onchange = () => { t[inp.dataset.t] = inp.dataset.t === 'pct' ? num(inp.value) : inp.value; sugerencias = []; guardar(); pintarTiempos(); });
    });
    $$('[data-qt]').forEach(b => b.onclick = () => {
      if (p.tiempos.length <= 1) return aviso('Debe quedar al menos un tiempo de comida');
      p.tiempos.splice(+b.dataset.qt, 1); sugerencias = []; guardar(); pintarTiempos();
    });
  };
  pintarTiempos();
  $('#cfAgregarT').onclick = () => { p.tiempos.push({ id: uid(), nombre: 'Merienda', pct: 0, tipo: 'M' }); guardar(); pintarTiempos(); };
  $('#cfBaseT').onclick = () => { if (confirm('¿Volver a Desayuno 30%, Almuerzo 35%, Merienda 10%, Cena 25%?')) { p.tiempos = clon(TIEMPOS_BASE); sugerencias = []; guardar(); pintarTiempos(); } };
}

function cfgAlimentos(el) {
  const f = normTxt(filtroAlim);
  const lista = S.alimentos.filter(a => !f || normTxt(a.nombre).includes(f));
  el.innerHTML = `
  <div class="tarjeta">
    <div class="acciones">
      <h3 style="margin:0">Base de alimentos (${S.alimentos.length})</h3><span class="espacio"></span>
      <input id="buscarAlim" placeholder="Buscar…" value="${esc(filtroAlim)}" style="width:200px">
      <button class="btn prim" id="nuevoAlim">+ Nuevo</button>
      <button class="btn" id="restaurarAlim">Restaurar base</button>
    </div>
    <p class="ayuda">Valores por porción. «Sugerir en» indica en qué tiempo puede proponerlo el menú sugerido (D desayuno, P plato fuerte, M merienda); sin marcar, solo sirve para el control diario.</p>
    <div class="tabla-scroll"><table id="tablaAlim"><thead><tr>
      <th>Nombre</th><th>Grupo</th><th>Porción</th><th class="n">g</th><th class="n">kcal</th><th class="n p">P</th><th class="n c">C</th><th class="n g">G</th><th>Sugerir en</th><th></th>
    </tr></thead><tbody>
    ${lista.map(a => `<tr data-id="${a.id}">
      <td><input data-a="nombre" value="${esc(a.nombre)}" style="width:210px"></td>
      <td><select data-a="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${a.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td><input data-a="porcion" value="${esc(a.porcion)}" style="width:130px"></td>
      ${['gramos', 'kcal', 'p', 'c', 'g'].map(k => `<td class="n"><input type="number" data-a="${k}" value="${a[k]}" step="0.1" style="width:66px"></td>`).join('')}
      <td style="white-space:nowrap">${['D', 'P', 'M'].map(t => `<label title="${TIPOS[t]}" style="margin-right:5px"><input type="checkbox" data-t="${t}" ${(a.tiempos || '').includes(t) ? 'checked' : ''}> ${t}</label>`).join('')}</td>
      <td><button class="btn mini peligro" data-del>✕</button></td></tr>`).join('')}
    </tbody></table></div>
  </div>`;
  const b = $('#buscarAlim');
  b.oninput = () => { filtroAlim = b.value; cfgAlimentos(el); const n = $('#buscarAlim'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  $$('#tablaAlim tr[data-id]').forEach(tr => {
    const a = alimento(tr.dataset.id);
    $$('[data-a]', tr).forEach(inp => inp.onchange = () => {
      const k = inp.dataset.a; a[k] = ['gramos', 'kcal', 'p', 'c', 'g'].includes(k) ? num(inp.value) : inp.value; sugerencias = []; guardar();
    });
    $$('[data-t]', tr).forEach(c => c.onchange = () => { a.tiempos = ['D', 'P', 'M'].filter(t => $(`[data-t=${t}]`, tr).checked).join(''); sugerencias = []; guardar(); });
    $('[data-del]', tr).onclick = () => {
      if (!confirm(`¿Eliminar «${a.nombre}»?`)) return;
      S.alimentos = S.alimentos.filter(x => x !== a);
      if (ALIMENTOS_BASE.some(f => f[0] === a.id)) S.alimentosBorrados.push(a.id);
      sugerencias = []; guardar(); cfgAlimentos(el);
    };
  });
  $('#nuevoAlim').onclick = () => {
    S.alimentos.unshift({ id: uid(), nombre: 'Nuevo alimento', cat: 'otro', porcion: '1 porción', gramos: 100, kcal: 100, p: 0, c: 0, g: 0, tiempos: '', excluido: false, propio: true });
    filtroAlim = ''; guardar(); cfgAlimentos(el);
  };
  $('#restaurarAlim').onclick = () => {
    if (!confirm('¿Restaurar los alimentos de la base con sus valores originales? Los alimentos que agregaste se conservan.')) return;
    for (const fila of ALIMENTOS_BASE) {
      const base = alimentoDeFila(fila), i = S.alimentos.findIndex(a => a.id === base.id);
      if (i >= 0) S.alimentos[i] = base; else S.alimentos.push(base);
    }
    S.alimentosBorrados = []; sugerencias = []; guardar(); cfgAlimentos(el); aviso('Base restaurada');
  };
}

function cfgRespaldo(el) {
  const dias = Object.keys(S.diario).filter(f => Object.values(S.diario[f].items || {}).some(l => l.length)).length;
  el.innerHTML = `
  <div class="tarjeta" style="max-width:720px">
    <h3>Respaldo de datos</h3>
    <p>Tus datos se guardan automáticamente ${ESC ? 'en esta computadora (y cada día se hace un respaldo en Documentos\\Plan de Alimentacion Respaldos)' : 'en este dispositivo, dentro del navegador'}.</p>
    <p class="ayuda">Para pasar tus datos entre el celular y la computadora: «Crear respaldo» en uno y «Restaurar respaldo» en el otro.</p>
    <div class="acciones" style="margin-top:12px">
      <button class="btn prim" id="exportar">💾 Crear respaldo</button>
      <button class="btn" id="importar">📂 Restaurar respaldo</button>
      ${ESC ? '<button class="btn" id="carpeta">Abrir carpeta de respaldos</button>' : ''}
      <input type="file" id="archivoImp" accept=".json,application/json" style="display:none">
    </div>
    <p class="ayuda">Contenido: ${dias} días en el control diario · ${pesosControl().length} pesos · ${S.noDeseados.length} no deseados · ${S.alimentos.length} alimentos.</p>
    <hr style="border:none;border-top:1px solid var(--borde);margin:18px 0">
    <h3>Empezar de cero</h3>
    <p class="ayuda">Borra todos tus datos. Crea un respaldo antes.</p>
    <button class="btn peligro" id="reiniciar">Borrar todo</button>
  </div>`;
  $('#exportar').onclick = async () => {
    const json = JSON.stringify(S, null, 1);
    if (ESC) { const r = await ESC.crearRespaldo(json); if (r) aviso('Respaldo guardado'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = `respaldo_mi_plan_${hoyISO()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const restaurar = txt => {
    try {
      const d = JSON.parse(txt);
      if (!d || !d.perfil) throw new Error('formato');
      if (!confirm('¿Reemplazar todos los datos actuales por los del respaldo?')) return;
      S = normalizar(d); sugerencias = []; guardar(); renderCabecera(); irA(perfilListo() ? 'menu' : 'perfil'); aviso('Respaldo restaurado');
    } catch { alert('El archivo no es un respaldo válido de esta app.'); }
  };
  $('#importar').onclick = async () => {
    if (ESC) { const r = await ESC.abrirRespaldo(); if (r) restaurar(r.contenido); return; }
    $('#archivoImp').click();
  };
  $('#archivoImp').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(restaurar); };
  if (ESC) $('#carpeta').onclick = () => ESC.abrirCarpetaRespaldos();
  $('#reiniciar').onclick = () => {
    if (!confirm('¿Borrar TODOS tus datos (perfil, control diario, pesos)? No se puede deshacer.')) return;
    S = estadoInicial(); sugerencias = []; guardar(); renderCabecera(); irA('perfil'); aviso('Datos borrados');
  };
}

/* ================= Navegación ================= */
const RENDER = { perfil: renderPerfil, menu: renderMenu, control: renderControl, config: renderConfig };
let tabActual = 'perfil';
function irA(tab) {
  tabActual = tab;
  $$('#pestanas button').forEach(b => b.classList.toggle('activa', b.dataset.tab === tab));
  $$('.tab').forEach(s => s.classList.toggle('activa', s.id === 'tab-' + tab));
  RENDER[tab]();
  window.scrollTo(0, 0);
}
function conectarIr(el) { $$('[data-ir]', el).forEach(b => b.onclick = () => irA(b.dataset.ir)); }

$$('#pestanas button').forEach(b => b.onclick = () => { agregando = null; irA(b.dataset.tab); });

cargar().then(() => { renderCabecera(); irA(perfilListo() ? 'menu' : 'perfil'); });

// En el celular / navegador: permite instalarla y usarla sin internet (en el .exe no aplica)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
