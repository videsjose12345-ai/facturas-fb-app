// 3.3.0 · Código de generación desde Facturas DTE (los CCF que llegan al correo), a través de Contabilidad ERP en la laptop.
// Solo lectura. Si no responde (otro equipo, XAMPP apagado, sin permiso de red local), la app sigue igual y el código se pega a mano.

const RX_COD = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;

/** "59f515fc…" (con o sin guiones) → "59F515FC-ACA2-…". Devuelve '' si está vacío y null si no es un código válido. */
export function normalizarCodigo(v) {
  let t = String(v ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (t === '') return '';
  if (/^[0-9A-F]{32}$/.test(t)) t = `${t.slice(0, 8)}-${t.slice(8, 12)}-${t.slice(12, 16)}-${t.slice(16, 20)}-${t.slice(20)}`;
  return RX_COD.test(t) ? t : null;
}

/**
 * Busca el CCF en el correo. Respuesta: { ok, estado: 'uno'|'varios'|'otro_prov'|'ninguno'|'sin_correo'|'sin_conexion', docs: [...] }.
 * Cada doc: { codigo, control, fecha (AAAA-MM-DD), prov, total, anulado, parecido, mismo }.
 */
export async function buscarCodigo({ razonSocial, nombreComercial, ccf, fecha, monto }, senal) {
  const url = window.FFB_CONFIG?.DTE_URL;
  if (!url) return { ok: false, estado: 'sin_conexion', docs: [] };
  const q = new URLSearchParams({ rs: razonSocial || '', nc: nombreComercial || '', ccf: ccf || '', fecha: fecha || '', monto: monto > 0 ? String(monto) : '' });
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 6000);
  senal?.addEventListener('abort', () => ctl.abort());
  try {
    const r = await fetch(`${url}?${q}`, { cache: 'no-store', signal: ctl.signal });
    const j = await r.json();
    return j && typeof j === 'object' ? j : { ok: false, estado: 'sin_conexion', docs: [] };
  } catch (e) {
    if (senal?.aborted) return { ok: false, estado: 'cancelado', docs: [] };
    return { ok: false, estado: 'sin_conexion', docs: [] };
  } finally { clearTimeout(t); }
}
