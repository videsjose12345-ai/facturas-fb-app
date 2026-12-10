// Comunicación con el Apps Script de la hoja y estado compartido de la app.

const CLAVE_KEY = 'ffb:clave';

export const S = {
  facturas: [],
  proveedores: [],
  pagos: [],
  leido: null,
  cargado: false,
  error: null,
  guardados: false,   // 3.4.0: true mientras se muestran los datos guardados en el equipo (aún no llega la hoja)
};

const oyentes = new Set();
/** Se llama cada vez que llegan datos nuevos de la hoja. */
export function alCambiar(fn) { oyentes.add(fn); }
export function avisar() { oyentes.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } }); }

export function claveGuardada() {
  try { return sessionStorage.getItem(CLAVE_KEY) || localStorage.getItem(CLAVE_KEY) || ''; } catch { return ''; }
}
export function guardarClave(clave, recordar) {
  try {
    sessionStorage.setItem(CLAVE_KEY, clave);
    if (recordar) localStorage.setItem(CLAVE_KEY, clave); else localStorage.removeItem(CLAVE_KEY);
  } catch { /* sin almacenamiento */ }
}
export function borrarClave() {
  try { sessionStorage.removeItem(CLAVE_KEY); localStorage.removeItem(CLAVE_KEY); } catch { /* nada */ }
  borrarDatosGuardados();
}

/* 3.4.0 · Últimos datos leídos, guardados en el equipo para mostrarlos al instante al abrir mientras llega la hoja.
   Si la clave está recordada se guardan en este navegador (localStorage); si no, solo mientras la pestaña esté abierta. */
const DATOS_KEY = 'ffb:datos';
function almacen() {
  try { return localStorage.getItem(CLAVE_KEY) ? localStorage : sessionStorage; } catch { return null; }
}
function guardarDatos() {
  const a = almacen(); if (!a) return;
  try { a.setItem(DATOS_KEY, JSON.stringify({ t: S.leido?.toISOString(), f: S.facturas, p: S.proveedores, g: S.pagos })); }
  catch { try { a.removeItem(DATOS_KEY); } catch { /* lleno o sin almacenamiento */ } }
}
function borrarDatosGuardados() {
  try { localStorage.removeItem(DATOS_KEY); sessionStorage.removeItem(DATOS_KEY); } catch { /* nada */ }
}
/** Pone en pantalla los datos guardados en el equipo (si hay y aún no llegó la hoja). */
export function cargarGuardados() {
  if (S.cargado) return false;
  try {
    const raw = sessionStorage.getItem(DATOS_KEY) || localStorage.getItem(DATOS_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!Array.isArray(d.f)) return false;
    S.facturas = d.f; S.proveedores = d.p || []; S.pagos = d.g || [];
    S.leido = d.t ? new Date(d.t) : null; S.cargado = true; S.guardados = true;
    avisar();
    return true;
  } catch { return false; }
}

export class ErrorAcceso extends Error {}

/* 3.2.3 · Medición: cada llamada a Google anota cuánto tardó (total en este equipo y, en los guardados, los pasos
   que manda el Apps Script: espera, proveedor, duplicados, escribir, recalculo, leer). Se guardan las últimas 60
   en este navegador (ffb:tiempos) y se ven en la consola como [FFB tiempos]. */
const TIEMPOS_KEY = 'ffb:tiempos';
function anotarTiempo(accion, ms, cuerpo) {
  if (accion === 'ping') return;
  const reg = { fecha: new Date().toISOString(), accion, total: ms, ok: !!(cuerpo && cuerpo.ok), pasos: (cuerpo && cuerpo.tiempos) || null };
  try {
    const a = JSON.parse(localStorage.getItem(TIEMPOS_KEY) || '[]');
    a.push(reg);
    // Las lecturas automáticas (cada 30 s) no deben borrar los guardados: se guardan aparte
    // las últimas 15 lecturas y los últimos 60 guardados.
    const lect = a.filter((r) => r.accion === 'todo').slice(-15);
    const escr = a.filter((r) => r.accion !== 'todo').slice(-60);
    localStorage.setItem(TIEMPOS_KEY, JSON.stringify([...lect, ...escr].sort((x, y) => (x.fecha < y.fecha ? -1 : 1))));
  } catch { /* sin almacenamiento */ }
  console.info('[FFB tiempos]', reg);
}
/** Últimas mediciones guardadas en este navegador. */
export function tiemposGuardados() {
  try { return JSON.parse(localStorage.getItem(TIEMPOS_KEY) || '[]'); } catch { return []; }
}
/** "5.2 s" a partir de la respuesta de un guardado. */
export function segundos(r) { return r && r._ms ? ` · ${(r._ms / 1000).toFixed(1)} s` : ''; }

/**
 * Llama al Apps Script. Se envía como text/plain para que el navegador no
 * haga la consulta previa de CORS (Apps Script no la admite).
 */
/* 3.4.0 · Las lecturas ('todo' y 'ping') se reintentan solas 2 veces (a los 2 y 5 s) si se corta la conexión o Google
   no responde bien. Google suele contestar en ~1.5 s, pero a veces una respuesta se queda colgada: por eso se corta a
   los 12 s (30 s la primera lectura completa, que trae toda la hoja). Los guardados NO se reintentan (podrían quedar dobles). */
const LECTURAS = new Set(['todo', 'ping']);
const LIMITE_MS = 12000, LIMITE_COMPLETA_MS = 30000;
const ESPERAS_MS = [2000, 5000];
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function intento(url, accion, datos, clave) {
  const ctl = LECTURAS.has(accion) ? new AbortController() : null;
  const tmr = ctl ? setTimeout(() => ctl.abort(), accion === 'todo' && !datos.copia ? LIMITE_COMPLETA_MS : LIMITE_MS) : null;
  let res;
  const t0 = performance.now();
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion, clave, ...datos }),
      redirect: 'follow',
      cache: 'no-store',
      signal: ctl?.signal,
    });
  } catch {
    clearTimeout(tmr);
    const e = new Error(ctl?.signal.aborted ? 'Google Sheets tardó demasiado en responder. Intenta de nuevo.' : 'Sin conexión con Google Sheets. Revisa el internet e intenta de nuevo.');
    e.reintentar = true; throw e;
  }
  let cuerpo = null;
  try { cuerpo = await res.json(); } catch { /* respuesta no JSON o cortada */ }
  clearTimeout(tmr);
  const ms = Math.round(performance.now() - t0);
  anotarTiempo(accion, ms, cuerpo);
  if (cuerpo && typeof cuerpo === 'object') cuerpo._ms = ms;
  if (!cuerpo) { const e = new Error('Google Sheets no respondió correctamente. Intenta de nuevo.'); e.reintentar = true; throw e; }
  return cuerpo;
}

export async function llamar(accion, datos = {}, clave = claveGuardada()) {
  const url = window.FFB_CONFIG?.API_URL;
  if (!url || /PEGA_AQUI/.test(url)) throw new Error('Falta configurar la URL del Apps Script en js/config.js.');
  let cuerpo;
  for (let n = 0; ; n++) {
    try { cuerpo = await intento(url, accion, datos, clave); break; }
    catch (e) {
      if (!e.reintentar || !LECTURAS.has(accion) || n >= ESPERAS_MS.length) throw e;
      console.info('[FFB] reintento', accion, n + 1, e.message);
      await dormir(ESPERAS_MS[n]);
    }
  }
  if (cuerpo.auth === false) throw new ErrorAcceso(cuerpo.error || 'Clave incorrecta.');
  if (!cuerpo.ok) { const e = new Error(cuerpo.error || 'No se pudo completar la operación.'); e.datos = cuerpo; throw e; }
  return cuerpo;
}

/* 3.4.0 · Solo lo que cambió: se manda la huella de cada bloque de filas de la copia del equipo y Google devuelve
   solo los bloques distintos. Debe ser idéntico a hash_/bloques_ de apps-script/Code.gs. */
const BLOQUE = 50;
function hash(str) {   // cyrb53
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function bloques(filas, tam = BLOQUE) {
  const b = {};
  for (const f of filas) (b[String(Math.floor((f.fila - 2) / tam))] ||= []).push(f);
  return b;
}
function huellas(filas) {
  const b = bloques(filas), h = {};
  for (const k in b) h[k] = hash(JSON.stringify(b[k]));
  return h;
}
/** Reemplaza en la copia los bloques que mandó Google (lista vacía = el bloque quedó sin filas). */
function aplicarBloques(filas, cambios, tam) {
  const b = bloques(filas, tam);
  for (const k in cambios) { if (cambios[k].length) b[k] = cambios[k]; else delete b[k]; }
  return Object.values(b).flat().sort((x, y) => x.fila - y.fila);
}

let enCurso = null;
/** Lee proveedores, DATOS FB y PAGOS. Con copia en el equipo, solo llega lo que cambió. */
let otraVez = false;   // 3.4.0: si se pide leer mientras ya hay una lectura (p. ej. justo después de guardar), se lee otra vez al terminar
export function recargar() {
  if (enCurso) { otraVez = true; return enCurso; }
  otraVez = false;
  enCurso = (async () => {
    try {
      let r = await llamar('todo', S.cargado ? { copia: { f: huellas(S.facturas), g: huellas(S.pagos), p: hash(JSON.stringify(S.proveedores)) } } : {});
      if (r.cambios) {
        const fac = aplicarBloques(S.facturas, r.facturas || {}, r.bloque || BLOQUE);
        const pag = aplicarBloques(S.pagos, r.pagos || {}, r.bloque || BLOQUE);
        if (r.totales && (fac.length !== r.totales.facturas || pag.length !== r.totales.pagos)) {
          console.warn('[FFB] la copia no cuadró con la hoja; se lee completa');
          r = await llamar('todo');   // lectura completa
        }
      }
      if (r.cambios) {
        const fac = aplicarBloques(S.facturas, r.facturas || {}, r.bloque || BLOQUE);
        const pag = aplicarBloques(S.pagos, r.pagos || {}, r.bloque || BLOQUE);
        const hubo = Object.keys(r.facturas || {}).length + Object.keys(r.pagos || {}).length + (r.proveedores ? 1 : 0);
        S.facturas = fac; S.pagos = pag; if (r.proveedores) S.proveedores = r.proveedores;
        S.ultimosCambios = hubo;
      } else {
        S.facturas = r.facturas || [];
        S.proveedores = r.proveedores || [];
        S.pagos = r.pagos || [];
        S.ultimosCambios = null;
      }
      S.leido = new Date();
      S.cargado = true;
      S.guardados = false;
      S.error = null;
      guardarDatos();
      avisar();
      return true;
    } catch (e) {
      S.error = e.message;
      if (e instanceof ErrorAcceso) throw e;
      avisar();
      return false;
    } finally {
      enCurso = null;
      if (otraVez) setTimeout(() => recargar(), 0);
    }
  })();
  return enCurso;
}

/** Reemplaza filas ya releídas por el servidor (sin recargar todo). */
export function actualizarFilas(filas) {
  if (!Array.isArray(filas)) return;
  const porFila = new Map(filas.map((f) => [f.fila, f]));
  S.facturas = S.facturas.map((f) => porFila.get(f.fila) ?? f);
  guardarDatos();
  avisar();
}
