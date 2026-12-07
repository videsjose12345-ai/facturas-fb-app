// Formulario de factura (CCF): se usa en Registro y en "Editar factura".
import { S } from './api.js';
import { campo, comboProveedor, mostrarErrores } from './ui.js';
import { COL, DIAS_CREDITO_SUGERIDOS, dinero, hoyIso, roundMoney, roundPercent, $, esc } from './util.js';
import { buscarCodigo, normalizarCodigo } from './dte.js';

const inp = (id, attrs = '') => `<input class="inp" id="${id}" ${attrs}>`;

/** HTML del formulario. `p` = prefijo de ids; `edicion` = modo editar. */
export function htmlFactura(p, { edicion = false, ccfFijo = '' } = {}) {
  return `
  <div class="card">
    ${edicion ? '' : '<h2>Datos de la factura</h2>'}
    <div class="grid g2 form">
      ${campo({ id: `${p}proveedor`, label: 'Proveedor', req: true, clase: 'span2', control: `<div>${inp(`${p}proveedor`, 'placeholder="Escribe código, razón social o nombre comercial…" type="text"')}</div>` })}
      <div class="campo span2"><span class="lbl">Tipo de compra <span class="req">*</span></span>
        <div class="seg" role="radiogroup" aria-label="Tipo de compra" data-tipo>
          <button type="button" role="radio" data-v="CREDITO" aria-checked="true">Crédito</button>
          <button type="button" role="radio" data-v="CONTADO" aria-checked="false">Contado</button>
        </div></div>
      ${campo({ id: `${p}fechaEmision`, label: 'Fecha de emisión', req: true, control: inp(`${p}fechaEmision`, `type="date" max="${hoyIso()}"`) })}
      ${edicion
        ? campo({ id: `${p}ccf`, label: 'CCF (no editable)', control: inp(`${p}ccf`, `disabled readonly value="${esc(ccfFijo)}"`) })
        : campo({ id: `${p}ccf`, label: 'CCF', req: true, control: inp(`${p}ccf`, 'placeholder="N° de comprobante" autocapitalize="characters"') })}
      ${campo({ id: `${p}codigo`, label: 'Código de generación', clase: 'span2 cg-campo', ayuda: 'Se busca solo en Facturas DTE (correo) al escribir el CCF · también se puede pegar',
        control: `<div class="cg-fila">${inp(`${p}codigo`, 'placeholder="Se llena solo desde el correo" maxlength="40" autocomplete="off" spellcheck="false" data-saltar')}<button type="button" class="btn ghost cg-buscar" data-cg-buscar title="Buscar otra vez en Facturas DTE">↻ Buscar</button></div><div class="cg-est" data-cg-est hidden></div>` })}
      ${campo({ id: `${p}monto`, label: 'Monto ($)', req: true, control: inp(`${p}monto`, 'type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"') })}
      ${campo({ id: `${p}creditoDias`, label: 'Días de crédito', req: true, clase: 'solo-credito', control: inp(`${p}creditoDias`, `type="number" step="1" min="1" max="365" inputmode="numeric" list="${p}dias-sug"`) + `<datalist id="${p}dias-sug">${DIAS_CREDITO_SUGERIDOS.map((d) => `<option value="${d}">`).join('')}</datalist>` })}
    </div>
  </div>
  <div class="card">
    <h2>Ajustes del monto (opcional)</h2>
    <div class="grid g3 form">
      ${campo({ id: `${p}notaCredito`, label: 'Nota de crédito ($)', control: inp(`${p}notaCredito`, 'type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"') })}
      ${campo({ id: `${p}descuentoPorcentaje`, label: 'Descuento (%)', control: inp(`${p}descuentoPorcentaje`, 'type="number" step="0.01" min="0" max="100" inputmode="decimal" placeholder="0"') })}
      ${campo({ id: `${p}descuentoDolares`, label: 'Descuento ($)', ayuda: 'A la hoja solo va el %; el $ lo calcula tu fórmula', control: inp(`${p}descuentoDolares`, 'type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00"') })}
    </div>
  </div>
  <details class="card" ${edicion ? 'open' : ''}>
    <summary>Programación y pago (opcional)</summary>
    <div class="grid g2 form">
      ${campo({ id: `${p}fechaProgramacion`, label: 'Fecha de programación de pago', clase: 'solo-credito', ayuda: 'Si la llenas, la factura queda 1 - PROGRAMADA', control: inp(`${p}fechaProgramacion`, 'type="date"') })}
      ${campo({ id: `${p}numeroCheque`, label: 'N° de cheque', control: inp(`${p}numeroCheque`) })}
      ${campo({ id: `${p}fechaEntregaCheque`, label: 'Fecha de entrega de cheque', control: inp(`${p}fechaEntregaCheque`, 'type="date"') })}
      ${campo({ id: `${p}banco`, label: 'Banco', control: inp(`${p}banco`) })}
      ${campo({ id: `${p}comentarios`, label: 'Comentarios', clase: 'span2', control: inp(`${p}comentarios`, 'maxlength="500"') })}
    </div>
  </details>`;
}

/** Conecta el comportamiento del formulario. */
export function montarFactura(raiz, p, { alEnfocarProveedor } = {}) {
  const g = (k) => $(`#${p}${k}`, raiz);
  let tipo = 'CREDITO';

  const combo = comboProveedor(g('proveedor'), {
    lista: () => S.proveedores,
    alEnfocar: alEnfocarProveedor,
    alElegir: (prov) => { if (prov && tipo === 'CREDITO') g('creditoDias').value = prov.creditoDias || ''; programar(); },   // 3.3.0: busca el código
  });

  const segBtns = [...raiz.querySelectorAll('[data-tipo] button')];
  const setTipo = (t, { conservarDias = false } = {}) => {
    tipo = t;
    segBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === t)));
    raiz.querySelectorAll('.solo-credito').forEach((c) => { c.hidden = t !== 'CREDITO'; });
    if (t === 'CONTADO') { g('creditoDias').value = ''; g('fechaProgramacion').value = ''; }
    else if (!conservarDias || !(Number(g('creditoDias').value) > 0)) {
      const prov = combo.get(); g('creditoDias').value = prov ? prov.creditoDias || '' : '';
    }
  };
  segBtns.forEach((b) => b.addEventListener('click', () => setTipo(b.dataset.v, { conservarDias: true })));

  // Descuento bidireccional: el último campo editado manda.
  const m = () => Number(g('monto').value);
  g('descuentoPorcentaje').addEventListener('input', () => {
    const pct = Number(g('descuentoPorcentaje').value);
    g('descuentoDolares').value = m() > 0 && pct > 0 ? roundMoney((m() * pct) / 100) : '';
  });
  g('descuentoDolares').addEventListener('input', () => {
    const usd = Number(g('descuentoDolares').value);
    g('descuentoPorcentaje').value = m() > 0 && usd > 0 ? roundPercent((usd / m()) * 100) : '';
  });
  g('monto').addEventListener('input', () => {
    const pct = Number(g('descuentoPorcentaje').value);
    if (pct > 0) g('descuentoDolares').value = m() > 0 ? roundMoney((m() * pct) / 100) : '';
  });

  const numOr = (v, d = 0) => (String(v).trim() === '' ? d : Number(v));

  function leer() {
    return {
      proveedor: combo.get(),
      tipoCompra: tipo,
      creditoDias: tipo === 'CONTADO' ? 0 : numOr(g('creditoDias').value, NaN),
      fechaEmision: g('fechaEmision').value,
      ccf: g('ccf').value.trim(),
      monto: numOr(g('monto').value, NaN),
      notaCredito: numOr(g('notaCredito').value),
      descuentoPorcentaje: numOr(g('descuentoPorcentaje').value),
      descuentoDolares: numOr(g('descuentoDolares').value),
      fechaProgramacion: tipo === 'CREDITO' ? g('fechaProgramacion').value : '',
      comentarios: g('comentarios').value.trim(),
      numeroCheque: g('numeroCheque').value.trim(),
      fechaEntregaCheque: g('fechaEntregaCheque').value,
      banco: g('banco').value.trim(),
      codigoGeneracion: normalizarCodigo(g('codigo').value) ?? g('codigo').value.trim(),
    };
  }

  /** Mismas reglas del esquema Zod original. */
  function validar(v) {
    const e = {};
    if (!v.proveedor) e[`${p}proveedor`] = 'Selecciona un proveedor del catálogo';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.fechaEmision)) e[`${p}fechaEmision`] = 'Ingresa la fecha de emisión';
    else if (v.fechaEmision > hoyIso()) e[`${p}fechaEmision`] = 'La fecha de emisión no puede ser futura';
    if (!v.ccf) e[`${p}ccf`] = 'Ingresa el número de CCF';
    else if (v.ccf.length > 50) e[`${p}ccf`] = 'Máximo 50 caracteres';
    if (!Number.isFinite(v.monto)) e[`${p}monto`] = 'Ingresa el monto';
    else if (v.monto <= 0) e[`${p}monto`] = 'El monto debe ser mayor que 0';
    if (v.tipoCompra === 'CREDITO') {
      if (!Number.isFinite(v.creditoDias) || !Number.isInteger(v.creditoDias)) e[`${p}creditoDias`] = 'Debe ser un número entero';
      else if (v.creditoDias < 1) e[`${p}creditoDias`] = 'Indica los días de crédito (15, 30, 45, 60, …)';
      else if (v.creditoDias > 365) e[`${p}creditoDias`] = 'Máximo 365 días';
    }
    if (!(v.notaCredito >= 0)) e[`${p}notaCredito`] = 'No puede ser negativo';
    if (!(v.descuentoPorcentaje >= 0)) e[`${p}descuentoPorcentaje`] = 'No puede ser negativo';
    else if (v.descuentoPorcentaje > 100) e[`${p}descuentoPorcentaje`] = 'Máximo 100%';
    if (!(v.descuentoDolares >= 0)) e[`${p}descuentoDolares`] = 'No puede ser negativo';
    if (v.codigoGeneracion && normalizarCodigo(v.codigoGeneracion) === null) e[`${p}codigo`] = 'Código no válido: 36 caracteres, ej. 59F515FC-ACA2-9D90-E063-1632000A88A4';
    else if (v.codigoGeneracion) { const d = filaConCodigo(v.codigoGeneracion); if (d) e[`${p}codigo`] = `Ya está registrado en la fila ${d.fila} (CCF ${d.valores[COL.CCF]})`; }
    return mostrarErrores(raiz, e);
  }

  function reset(t = tipo) {
    combo.set(null);
    ['ccf', 'monto', 'notaCredito', 'descuentoPorcentaje', 'descuentoDolares', 'fechaProgramacion', 'comentarios', 'numeroCheque', 'fechaEntregaCheque', 'banco', 'creditoDias']
      .forEach((k) => { const i = g(k); if (i && !i.disabled) i.value = ''; });
    g('codigo').value = ''; g('codigo').dataset.auto = ''; pintarCg(null);
    g('fechaEmision').value = hoyIso();
    mostrarErrores(raiz, {});
    setTipo(t);
  }

  /** Total estimado: monto − nota de crédito − descuento ($). */
  function total() {
    const v = leer();
    if (!(v.monto > 0)) return null;
    return roundMoney(v.monto - (v.notaCredito || 0) - (v.descuentoDolares || 0));
  }

  /* ── 3.3.0 · Código de generación desde Facturas DTE ── */
  const est = $('[data-cg-est]', raiz);
  const isoAFecha = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
  const ctlCorto = (c) => String(c || '').replace(/^(DTE-03-[A-Z0-9]+-)0+/i, '$1…');
  /** Fila de la hoja que ya tiene ese código (que no sea la que se está editando). */
  function filaConCodigo(cod) {
    cod = normalizarCodigo(cod); if (!cod) return null;
    return S.facturas.find((f) => f.fila !== filaPropia && String(f.valores[COL.CODIGO_GEN] || '').trim().toUpperCase() === cod) || null;
  }
  let filaPropia = 0, ctl = null, tmr = 0, ultimaClave = '';
  function pintarCg(html, tipoAviso = '') {
    est.hidden = !html; est.className = `cg-est ${tipoAviso}`; est.innerHTML = html || '';
  }
  const btnUsar = (k, d, txt) => `<button type="button" class="btn ghost cg-mini" data-cg-${k}="${esc(d)}">${txt}</button>`;
  function detalle(d) {
    const dup = filaConCodigo(d.codigo);
    const f = g('fechaEmision').value, m = Number(g('monto').value);
    const extra = [];
    if (d.fecha && f !== d.fecha && !g('fechaEmision').disabled) extra.push(btnUsar('fecha', d.fecha, `Usar fecha ${isoAFecha(d.fecha)}`));
    if (d.total > 0 && !(Math.abs(m - d.total) < 0.005) && g('ccf').disabled) extra.push(btnUsar('monto', d.total, `Usar monto ${dinero(d.total)}`));   // en Editar no se cambia solo
    return `<b>${esc(ctlCorto(d.control))}</b> · ${esc(isoAFecha(d.fecha))} · ${dinero(d.total)}${d.mismo ? '' : ` · <i>${esc(d.prov)}</i>`}`
      + (d.anulado ? ' · <b class="cg-rojo">⚠ anulado por el proveedor</b>' : '')
      + (dup ? `<br><b class="cg-rojo">⚠ Este código ya está en la fila ${dup.fila} (CCF ${esc(dup.valores[COL.CCF])})</b>` : '')
      + (extra.length ? `<span class="cg-acc">${extra.join('')}</span>` : '');
  }
  let docs = [];
  function poner(d) {
    g('codigo').value = d.codigo; g('codigo').dataset.auto = '1';
    // 3.3.1: en Registro el monto del DTE se pone solo en Monto ($); se puede corregir
    let nota = '';
    const antes = Number(g('monto').value);
    if (!g('ccf').disabled && d.total > 0 && !(Math.abs(antes - d.total) < 0.005)) {
      g('monto').value = d.total; g('monto').dispatchEvent(new Event('input', { bubbles: true }));
      nota = antes > 0 ? `<br>Monto cambiado de ${dinero(antes)} a ${dinero(d.total)} (el del DTE) · revíselo` : `<br>Monto ${dinero(d.total)} tomado del DTE · revíselo`;
    }
    pintarCg(`✓ Encontrado en el correo: ${detalle(d)}${nota}`, filaConCodigo(d.codigo) || d.anulado ? 'cg-mal' : 'cg-ok');
  }
  async function buscar({ forzar = false } = {}) {
    const prov = combo.get(), ccf = g('ccf').value.trim();
    const cod = g('codigo');
    if (!prov || !/\d/.test(ccf)) { if (cod.dataset.auto) { cod.value = ''; cod.dataset.auto = ''; } pintarCg(null); return; }
    if (cod.value.trim() && !cod.dataset.auto && !forzar) return;   // lo escribió o pegó a mano: no se toca
    const clave = `${prov.codProv}|${ccf}`;
    if (clave === ultimaClave && !forzar) return;
    ultimaClave = clave;
    ctl?.abort(); ctl = new AbortController();
    pintarCg('Buscando en Facturas DTE…', 'cg-gris');
    const r = await buscarCodigo({ razonSocial: prov.razonSocial, nombreComercial: prov.nombreComercial, ccf, fecha: g('fechaEmision').value, monto: Number(g('monto').value) }, ctl.signal);
    if (r.estado === 'cancelado') return;
    docs = r.docs || [];
    if (cod.dataset.auto) { cod.value = ''; }
    if (r.estado === 'uno') { poner(docs[0]); return; }
    cod.dataset.auto = cod.value ? cod.dataset.auto : '';
    if (r.estado === 'varios' || r.estado === 'otro_prov') {
      pintarCg(`${r.estado === 'varios' ? `Hay ${docs.length} CCF de este proveedor con ese número en el correo. Elija:` : 'No está en el correo con este proveedor; hay CCF con ese número de otro proveedor:'}`
        + `<ul class="cg-lista">${docs.map((d, i) => `<li>${btnUsar('elegir', i, 'Usar')} ${detalle({ ...d, mismo: r.estado === 'varios' })}</li>`).join('')}</ul>`, 'cg-aviso');
      return;
    }
    if (r.estado === 'ninguno') { pintarCg('No está en el correo (aún no llega o es impreso). Puede pegar el código a mano.', 'cg-gris'); return; }
    pintarCg(r.estado === 'sin_correo' ? `No se pudo leer Facturas DTE${r.msg ? `: ${esc(r.msg)}` : ''}.` : 'Sin conexión con Facturas DTE (funciona en la laptop con XAMPP encendido). Puede pegar el código a mano.', 'cg-gris');
    ultimaClave = '';   // se vuelve a intentar con el siguiente cambio
  }
  const programar = () => { clearTimeout(tmr); tmr = setTimeout(() => buscar(), 450); };
  if (!g('ccf').disabled) g('ccf').addEventListener('input', programar);
  g('codigo').addEventListener('input', () => { g('codigo').dataset.auto = ''; ultimaClave = ''; });
  g('codigo').addEventListener('change', () => {
    const c = normalizarCodigo(g('codigo').value);
    if (c) { g('codigo').value = c; const dup = filaConCodigo(c); pintarCg(dup ? `<b class="cg-rojo">⚠ Este código ya está en la fila ${dup.fila} (CCF ${esc(dup.valores[COL.CCF])})</b>` : null, dup ? 'cg-mal' : ''); }
    else if (c === null) pintarCg('<b class="cg-rojo">Código no válido: deben ser 36 caracteres (ej. 59F515FC-ACA2-9D90-E063-1632000A88A4).</b>', 'cg-mal');
    else pintarCg(null);
  });
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cg-buscar],[data-cg-elegir],[data-cg-fecha],[data-cg-monto]'); if (!b) return;
    if (b.hasAttribute('data-cg-buscar')) { g('codigo').dataset.auto = '1'; buscar({ forzar: true }); return; }
    if (b.hasAttribute('data-cg-elegir')) { const d = docs[+b.dataset.cgElegir]; if (d) poner({ ...d, mismo: true }); return; }
    if (b.hasAttribute('data-cg-fecha')) { g('fechaEmision').value = b.dataset.cgFecha; b.remove(); raiz.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (b.hasAttribute('data-cg-monto')) { g('monto').value = b.dataset.cgMonto; g('monto').dispatchEvent(new Event('input', { bubbles: true })); b.remove(); }
  });

  /** Edición: pone el código guardado (o, si no tiene, lo busca una vez en el correo). */
  function cargarCodigo(fila, codigo) {
    filaPropia = fila; g('codigo').value = codigo || ''; g('codigo').dataset.auto = '';
    if (!codigo) { g('codigo').dataset.auto = '1'; buscar({ forzar: true }); }
  }

  return { combo, leer, validar, reset, setTipo, total, tipo: () => tipo, g, buscarCodigo: buscar, cargarCodigo };
}
