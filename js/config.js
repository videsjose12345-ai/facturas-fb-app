// Configuración de FACTURAS FB (GitHub Pages).
// API_URL: la URL de la "Aplicación web" del Apps Script de la hoja
// (termina en /exec). No es secreta: sin la clave de acceso no lee ni escribe nada.
window.FFB_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbzI5df7YrsvEYCL2DnFBzG-hMLH_EEwQ7P2BUiulIbtReCYFx2FNMrA05XnCqfo-9Wi/exec',
  // Cada cuántos segundos se actualiza sola desde la hoja (mínimo 15).
  REFRESCO_SEG: 15,   // 3.4.0: antes 30 (solo llega lo que cambió)
  // 3.3.0: Facturas DTE (correo) en la laptop, a través de Contabilidad ERP: al escribir el CCF busca el código de generación.
  // Solo funciona en la laptop con XAMPP encendido; en otros equipos el campo se llena a mano.
  DTE_URL: 'http://localhost/CONTABILIDAD_ERP/dte/buscar-codigo',
};
