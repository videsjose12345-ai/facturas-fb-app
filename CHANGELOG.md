# FACTURAS FB — Changelog

## 3.4.0 · Copia en el equipo y solo llega lo que cambia (actual) — 10/12/2026

- **Copia en el equipo**: la app guarda lo que ya está registrado (facturas, pagos y proveedores) y al abrir lo muestra al instante. Si la clave no está recordada, la copia dura solo mientras la pestaña esté abierta; al salir se borra.
- **Solo lo que cambia**: al actualizarse, la app manda a Google la huella de su copia por bloques de 50 filas y Google devuelve solo los bloques que cambiaron (filas nuevas, editadas o que ya no están). Si nada cambió, la respuesta pesa unos 150 bytes (antes toda la hoja). Si la copia no cuadra con la hoja, se lee completa sola.
- **Al instante**: se revisa cada 15 s (antes 30), lo más seguido que permite Google. Lo que se registra se ve en el momento en el equipo que lo guardó, se escribe en la hoja como siempre y aparece en los demás equipos en máximo 15 s; lo cambiado a mano en la hoja también.
- **Reintento automático**: Google contesta normalmente en ~1.5 s, pero se comprobó que a veces una respuesta se queda colgada (más de 20 s): esa era la "pérdida de conexión". Ahora una lectura que pasa de 12 s se corta y se reintenta sola (2 veces, a los 2 y 5 s); la primera lectura completa tiene 30 s. Los guardados no se reintentan solos (para no duplicar).
- Si se pide actualizar mientras ya hay una lectura en curso (por ejemplo, justo al guardar), se vuelve a leer al terminar.
- **Apps Script 3.4.0**: acción `todo` con `copia` (huellas por bloque, hash cyrb53 igual al de la app). Sin `copia` responde completo como antes.
- Archivos: `js/api.js`, `js/app.js`, `js/config.js`, `sw.js` (ffb-v3.4.0), `apps-script/Code.gs` (3.4.0).

## 3.3.1 · Registro: el monto del DTE se pone solo · Historial: código completo — 07/12/2026

- **Registro**: cuando encuentra el CCF en el correo, el **monto del DTE se pone solo en Monto ($)** (ya no hay botón "Usar monto"); se puede corregir. El aviso dice "Monto $130.78 tomado del DTE · revíselo", o "Monto cambiado de $X a $Y" si ya había escrito otro. "Usar fecha" sigue como botón.
  - En **Editar factura** el monto no se cambia solo: ahí sigue el botón "Usar monto".
- **Historial**: debajo del CCF se ve el **código de generación completo** (antes "CG 59F515FC…"), en letra pequeña y ajustado al ancho de la columna.
- Archivos: `js/factura-form.js`, `js/historial.js`, `css/app.css` y `sw.js` (`ffb-v3.3.1`). Sin cambios en el Apps Script.

## 3.3.0 · Registro: código de generación desde Facturas DTE (correo) — 07/12/2026

- Campo nuevo **Código de generación** en Registro (y en Editar factura), debajo del CCF. En **CCF** se siguen escribiendo los dígitos del número de control, como siempre.
- **Se llena solo**: al elegir el proveedor y escribir el CCF, la app busca en **Facturas DTE** (los CCF que llegaron al correo) el DTE de ese proveedor cuyo número de control termina en esos dígitos, a través de Contabilidad ERP en la laptop (`DTE_URL` en `js/config.js`, solo lectura).
  - Si lo encuentra: "✓ Encontrado en el correo: DTE-03-…34138 · 26/08/2026 · $130.78", con botones **Usar fecha** y **Usar monto** cuando son distintos a lo escrito.
  - Si hay varios del mismo proveedor, o solo de otro proveedor con ese número, los lista para elegir con **Usar**.
  - Si no está: "No está en el correo (aún no llega o es impreso)". Sin la laptop (otro equipo o XAMPP apagado): "Sin conexión con Facturas DTE". En los dos casos se puede pegar el código a mano (con o sin guiones; queda en mayúsculas).
  - **↻ Buscar** repite la búsqueda. Lo que se escribe o pega a mano no se reemplaza.
  - Avisa si el DTE fue **anulado por el proveedor** o si el código **ya está en otra fila** (y no deja guardar).
  - Enter desde CCF salta el código y va a Monto.
- En la hoja se guarda en la columna nueva **AC "CÓDIGO GENERACIÓN"**, al final de DATOS FB: no se mueve ninguna columna. La primera vez que se guarde un código, el Apps Script la agrega con su encabezado.
- **Historial**: debajo del CCF sale "CG 59F515FC…" (el código completo al pasar el mouse), el buscador encuentra por código, y el detalle (👁) muestra la columna.
- Editar una factura sin código lo busca una vez en el correo.
- **Apps Script 3.3.0**: lee A → AC; valida el código (36 caracteres), no deja repetirlo en otra fila, agrega la columna AC si no existe y no guarda si AC1 tiene otro encabezado. Las versiones anteriores de la app no tocan la columna.
- Archivos: nuevo `js/dte.js`; `js/factura-form.js`, `js/registro.js`, `js/historial.js`, `js/util.js`, `js/config.js`, `css/app.css`, `sw.js` (`ffb-v3.3.0`) y `apps-script/Code.gs`.

## 3.2.12 · Pantalla completa, botón ☰ para ocultar el menú y tablas que se ajustan solas — 02/12/2026

- **Pantalla completa**: el contenido usa todo el ancho de la pantalla (antes llegaba a 1152 px, y a 1400 px en pantallas grandes, con espacio vacío a los lados).
- **Botón ☰** (blanco, con 3 líneas, como en Contabilidad ERP) arriba a la izquierda: **oculta o muestra el menú lateral**.
  - Con el menú oculto, el logo y el nombre FACTURAS FB pasan a la barra de arriba y las tablas ganan ese espacio.
  - Se recuerda en ese equipo. En celular no sale: ahí se usa la barra de abajo, como antes.
- **Tablas que se ajustan a cualquier pantalla** (Historial y Gestión de Pagos): ya no dependen del ancho de la ventana, sino del espacio que de verdad tiene la tabla (con o sin menú, con zoom, en pantallas chicas o grandes).
  - Se compactan solo lo necesario para que quepan sin barra horizontal: primero Código pasa bajo Proveedor, luego Crédito bajo Vencimiento, después Emisión bajo CCF y Semana bajo Vencimiento (Monto en 👁), luego Total, Abono y Nota de crédito bajo Saldo.
  - Con espacio de sobra se ven todas las columnas. En celular siguen como tarjetas.
- Archivos: `js/app.js`, `css/app.css` y `sw.js` (`ffb-v3.2.12`).

## 3.2.11 · Historial: columna Nota de crédito — 02/12/2026

- Columna nueva **Nota de crédito** en Historial, a la par de Total:
  - el monto de **NOTA DE CRÉDITO ($)** de la hoja (columna J), si es distinto de 0;
  - debajo, en morado, el **N° de NC** que traiga **COMENTARIOS** (NC-4807, "NC 4807" o "NC4807" salen como NC-4807; si son varias, separadas por coma).
  - Si no hay monto ni número, sale "—". Se ordena con clic en el título, como las demás.
- En pantallas medianas pasa debajo del Saldo ("NC $372.72 · NC-4807"); en celular sale como un dato más de la tarjeta.
- Solo lectura: la app no escribe nada nuevo en la hoja. Sin cambios en el Apps Script.
- Archivos: `js/historial.js`, `css/app.css` y `sw.js` (`ffb-v3.2.11`).

## 3.2.10 · Gestión de Pagos: se permiten pagos en $0.00 — 01/12/2026

- Antes no dejaba guardar un pago con monto **0** ("no se permiten montos negativos ni en cero"). Ahora **solo se bloquean los negativos**.
  - Sirve para la CCF que quedó en **$0.00** porque se liquidó con una NC del mismo monto: se marca **PAGADA** con su N° de recibo y método, y queda lista para declarar.
  - Si la CCF tiene saldo $0.00, el monto a pagar se llena solo con **0**. El campo no puede quedar vacío (avisa "escribe el monto a pagar, 0 si ya quedó en cero").
  - El total del pago puede ser **$0.00**; no puede ser negativo.
- **Apps Script 3.2.6**: la misma regla en el servidor (monto ≥ 0; el saldo pendiente solo se exige cuando el monto es mayor que 0; total ≥ 0).
- Archivos: `js/pagos.js`, `apps-script/Code.gs` (3.2.6) y `sw.js` (`ffb-v3.2.10`).

## 3.2.9 · Gestión de Pagos: N° de recibo obligatorio — 28/11/2026

- Campo nuevo **N° de recibo** en *Datos del pago*, **obligatorio con cualquier método** (cheque, transferencia o efectivo).
  - Sin el N° de recibo no deja confirmar el pago ("Indica el N° de recibo."). También lo revisa el Apps Script.
  - Sale en la confirmación del pago y Enter pasa por él (número → N° de recibo → comentarios).
- **Dónde se guarda** (Apps Script 3.2.5):
  - **DATOS FB, columna AB "N° RECIBO"** (nueva), en cada factura y NC del pago. Si AB1 está vacía, el script le pone el encabezado; si tiene otro texto, no guarda el pago y avisa.
  - **PAGOS, columna L "N° RECIBO"** (nueva) en la fila del pago.
  - Las demás columnas de DATOS FB no cambian; las de ARRAYFORMULA siguen sin tocarse.
- El 👁 de Historial muestra también el N° RECIBO.
- Archivos: `js/pagos.js`, `js/util.js`, `css/app.css`, `apps-script/Code.gs` (3.2.5) y `sw.js` (`ffb-v3.2.9`).

## 3.2.8 · Historial: semana de vencimiento — 28/11/2026

- Columna nueva **Semana venc.** en Historial, a la par de Vencimiento.
  - Muestra lo que dice la columna **SEMANA VENCE** de DATOS FB (fórmula de la hoja; la app solo la lee, no escribe nada).
  - Se puede ordenar con clic en el título, como las demás.
  - En pantallas medianas pasa debajo de la fecha de vencimiento ("Semana 2"); en celular sale como un dato más de la tarjeta.
- Sin cambios en el Apps Script: la lectura ya traía esa columna.
- Archivos: `js/util.js`, `js/historial.js`, `css/app.css` y `sw.js` (`ffb-v3.2.8`).

## 3.2.7 · Gestión de Pagos: "Fecha de entrega" también en PAGOS — 20/11/2026

- El campo de la fecha en **Datos del pago** ahora se llama **Fecha de entrega** con cualquier método de pago.
  - Antes decía "Fecha del cheque", "Fecha de transferencia" o "Fecha del pago".
  - La confirmación del pago también dice "Fecha de entrega".
- **Corrección (Apps Script 3.2.4)**: la fila de la pestaña **PAGOS** guardaba en FECHA siempre la fecha de hoy.
  - Ahora guarda la **fecha de entrega** elegida en la app, la misma que va a DATOS FB (FECHA DE ENTREGA DE CHEQUE).
  - El ID del pago (PAGO-aaaammdd-hhmmss) sigue siendo el momento en que se registró.
  - Los pagos ya guardados no se cambiaron.
- Archivos: `js/pagos.js`, `apps-script/Code.gs` y `sw.js` (`ffb-v3.2.7`).

## 3.2.6 · Los tiempos de guardado ya no se pierden — 19/11/2026

- Antes, las lecturas automáticas de la app (una cada 30 s) llenaban en media hora los 60 espacios del registro de tiempos y borraban los guardados.
- Ahora se guardan aparte:
  - las últimas 60 operaciones de guardado (facturas, NC, pagos y ediciones);
  - las últimas 15 lecturas.
- Archivos: `js/api.js` y `sw.js` (`ffb-v3.2.6`).

## 3.2.5 · Enter en Nota de Crédito y en Gestión de Pagos — 19/11/2026

- En Registro → Nota de Crédito, Enter avanza por los campos y luego guarda:
  - el recorrido es N° de nota → Fecha de ingreso → Monto → Comentario → botón Aplicar nota;
  - otro Enter aplica la nota.
  - Antes, Enter en cualquier campo intentaba aplicar la nota de una vez.
  - Ctrl+Enter aplica desde cualquier campo.
- En Gestión de Pagos, Enter avanza por: Monto a pagar → Método de pago → Fecha → Banco → Número → Comentarios → botón "Revisar y confirmar pago".
  - Banco y Número se saltan solos cuando el pago es en efectivo.
  - Enter en ese botón abre la confirmación; ahí "Confirmar pago" ya está seleccionado y otro Enter guarda.
  - Ctrl+Enter abre la confirmación desde cualquier campo.
  - Debajo del botón se muestra la ayuda "Enter avanza · Ctrl+Enter revisa".
- Archivos: `js/registro.js`, `js/pagos.js` y `sw.js` (`ffb-v3.2.5`).

## 3.2.4 · Enter de Descuento a Guardar — 19/11/2026

- En Registro (CCF), Enter recorre los campos hasta Descuento ($) y de ahí pasa directo al botón Guardar factura. Otro Enter guarda.
- La sección "Programación y pago" ya no entra en el recorrido con Enter, así que ya no se cierra sola al pasar por su título.
  - Sus campos se siguen usando con el mouse o con Tab.
  - Si estás en uno de esos campos, Enter te lleva a Guardar.
- Ctrl+Enter sigue guardando desde cualquier campo.
- Archivos: `js/registro.js` y `sw.js` (`ffb-v3.2.4`).

## 3.2.3 · Medición de tiempos en la app — 19/11/2026

- Los avisos de guardado ahora dicen cuánto tardó. Ej.: "Factura 40411 registrada correctamente · 5.2 s".
  - Aplica a registrar factura, aplicar nota de crédito, registrar pago y editar factura.
- Cada llamada a Google queda anotada en este navegador (últimas 60):
  - el total en el equipo;
  - en los guardados, los pasos que manda el Apps Script: espera, proveedor, duplicados, escribir, recálculo y leer.
  - Sirve para ver qué paso tarda más. También sale en la consola como `[FFB tiempos]`.
  - No guarda datos de facturas ni la clave.
- Archivos: `js/api.js`, `js/registro.js`, `js/pagos.js`, `js/historial.js` y `sw.js` (`ffb-v3.2.3`).

## 3.2.2 · Guardar más rápido (Apps Script) — 18/11/2026

- **Antes**, cada guardado tardaba de 5 a 14 s en Google. Para revisar duplicados se leía la hoja DATOS FB completa (unas 1,755 filas × 27 columnas con formato).
- **A · Revisión de duplicados más liviana**: se leen solo las columnas A–H (código, fecha, CCF y monto). Esa misma lectura da la última fila con datos, así que se hacen 3 lecturas menos.
  - Al aplicar una nota de crédito se leen las columnas A–R en vez de las 27.
  - Las reglas no cambian: igual se rechaza la factura repetida y el CCF repetido del mismo proveedor.
- **B · Menos escrituras**: la fila nueva se escribe en 5 partes en vez de 6 (ESTATUS, COMENTARIOS, N° CHEQUE y FECHA DE ENTREGA juntas).
  - Siguen siendo solo las 16 columnas de datos; nunca las de ARRAYFORMULA.
- **C · Medición**: cada guardado anota cuánto tarda cada paso: espera, proveedor, duplicados, escribir, recálculo de la hoja y leer.
  - Se ve en Apps Script → Ejecuciones y viaja en la respuesta como `tiempos`.
- Solo cambia `apps-script/Code.gs` (versión 3.2.2). La página no cambia.

## 3.2.1 · Historial y Gestión de pagos sin barra horizontal — 18/11/2026

- **Historial**: la tabla se adapta al ancho de la pantalla y ya no sale la barra para desplazarse a la derecha. Las columnas menos usadas pasan como texto pequeño debajo de otra:
  - menos de 1600 px: **Código** va debajo del proveedor;
  - menos de 1366 px: **Crédito** va debajo del vencimiento ("30 días");
  - menos de 1240 px: **Fecha de emisión** va debajo del CCF y **Monto** se oculta (se ve en 👁);
  - menos de 1024 px: **Total** va debajo del saldo.
- **Gestión de pagos**: en pantallas medianas, la **Emisión** va debajo del CCF y el **Abono** debajo del saldo.
- En celular (menos de 761 px) siguen las tarjetas con todos los datos.
- Probado de 320 a 1960 px de ancho, de 10 en 10 px en Historial y de 20 en 20 px en Pagos: ninguna tabla desborda. Registro y Consulta de pagos ya cabían.
- Solo cambia la página (`css/app.css`, `js/historial.js`, `js/pagos.js`, `sw.js`); el Apps Script no cambia.

## 3.2.0 · La nota de crédito se aplica al documento — 17/11/2026

- La nota de crédito **ya no crea otra línea** en DATOS FB. Ahora se aplica al documento (CCF) relacionado:
  - el monto (positivo) **se suma** a la columna J **NOTA DE CRÉDITO ($)** del CCF; la hoja recalcula TOTAL y SALDO con sus fórmulas;
  - en **COMENTARIOS** se agrega "NC-#### (dd/mm/aaaa)" con la fecha de ingreso, más el comentario opcional, separado con " | " si ya había algo.
- **No cambia el estado** del documento ni pide días de crédito.
- **La fecha de ingreso** solo queda dentro del comentario; no va a otra columna.
- **Validaciones**:
  - la misma NC no se puede aplicar dos veces al mismo proveedor;
  - solo se aplica a documentos en estado 1–4.
- **Monto mayor que el saldo**: avisa con el saldo resultante y, si confirmas, la aplica aunque el saldo quede negativo.
- **Vista previa** antes de aplicar: "Nota de crédito $0.00 → $67.00 · Saldo $500.00 → $433.00".
- Las NC que ya están como línea propia en la hoja (formato anterior) se siguen viendo en Historial y se pueden aplicar en Gestión de pagos como antes.
- Apps Script versión 3.2.0: la acción `aplicarNota` reemplaza a `registrarNota`.

## 3.1.1 · Registro en una sola pantalla y responsive — 17/11/2026

- **Registro acoplado a la pantalla**: en computadora el formulario cabe completo sin bajar, incluso en ventanas bajas (1366×543).
  - Arriba van los totales del día y, al lado, el tipo de documento (CCF / Nota de crédito).
  - Abajo, en 3 columnas: Datos de la factura | Ajustes del monto | Programación y pago (siempre abierta). Debajo, el total y "Guardar factura".
  - La nota de crédito va en 2 columnas: CCF relacionado | datos de la nota.
- **Responsive**:
  - Tablets y ventanas medianas (700–1099 px): el formulario va en 2 columnas y también cabe sin bajar (1024×768 y 768×1024).
  - Celular: el total y el botón "Guardar factura" quedan fijos abajo, siempre a mano.
  - Pantallas muy grandes (≥1600 px): el contenido se ensancha.
  - Probado en 1920×1080, 1366×768, 1366×543, 1280×720, 1024×768, 768×1024, 390×844 y 320×568, sin desbordes.
- Se borró `js/dashboard.js` del repositorio.

## 3.1.0 · Diseño nuevo: menú lateral, fondo de marca y logito — 17/11/2026

Combinación elegida: **Interfaz C + Fondo 2 + Logo 2**.
- **Interfaz C · Menú lateral**: barra azul marino (#043544) a la izquierda, con el logito, los módulos y, abajo, Instalar y Salir. El contenido es claro: tarjetas blancas, KPIs con borde de color y botones azul (#0B8199). En celular el menú va abajo, en azul marino, con la línea verde en el módulo activo.
- **Fondo 2 · Degradado de marca**: azul muy suave que pasa a verde muy suave.
- **Logo 2 · Logito + "FACTURAS FB"**: solo el símbolo del logo original (círculo verde y azul con la cruz), recortado con fondo transparente (`img/logito.png`). Va en el menú, la barra del celular y la pantalla de entrada. Los íconos de la app instalada, la pestaña del navegador y el iPhone también son el logito.
- **Se quitó el módulo Dashboard.** Quedan Registro, Historial, Gestión de pagos y Consulta de pagos. `js/dashboard.js` ya no se carga.
- Los estados, avisos, ventanas y mensajes se rehicieron en tema claro.

## 3.0.1 · Publicada y probada — 17/11/2026

- Publicada en https://videsjose12345-ai.github.io/facturas-fb-app/ con el Apps Script aparte "FACTURAS FB API".
- **Dashboard**:
  - "Total pendiente" ahora suma solo el SALDO de lo que no está pagado;
  - "Total pagado" suma el TOTAL de las facturas pagadas.
  - Antes, desde que el pago dejó de escribir el ABONO, las facturas pagadas seguían contando como pendientes: daba $2.19 millones pendientes.
- La app instalada revisa siempre si hay una versión nueva en GitHub. Antes podía mostrar una versión vieja hasta 10 minutos.

## 3.0.0 · App instalable en GitHub Pages — 17/11/2026

- Antes la app era de Next.js con cuenta de servicio de Google. Ahora es una página estática (HTML/JS) que se publica en **GitHub Pages**: un link que se abre desde cualquier celular o computadora.
- Es **instalable** (PWA):
  - tiene manifest, íconos PNG (normal, *maskable* y Apple) y un *service worker*;
  - abre aunque no haya internet; los datos siempre se leen en vivo;
  - trae el botón **⬇ Instalar** y, en iPhone, las instrucciones.
- Backend nuevo: **Google Apps Script** pegado en la hoja (`apps-script/Code.gs`).
  - Hace lo mismo que la app anterior: anti-duplicados por proveedor + CCF, proveedor vigente, NC debajo de su CCF, pagos por proveedor y hoja PAGOS.
  - Escribe solo las 16 columnas de datos; nunca las de ARRAYFORMULA ni borra filas.
  - Escrituras de una en una (bloqueo), para que dos equipos no choquen.
- **Acceso con clave**:
  - la clave se guarda en Propiedades del script (`CLAVE_APP`);
  - "Recordar en este equipo" y botón **Salir**;
  - bloqueo de 10 minutos tras 10 intentos fallidos.
- Se mantienen los 5 módulos: Registro (CCF y NC), Historial con edición, Dashboard, Gestión de pagos y Consulta de pagos. También el respaldo CSV del día.
- **En vivo**: se actualiza sola cada 30 s y al volver a la app. Ya no hay botón Actualizar.
- **Diseño para celular**:
  - menú abajo;
  - tablas como tarjetas;
  - ventanas tipo hoja desde abajo;
  - campos de 16 px para que el iPhone no haga zoom.
- **Seguridad extra**:
  - antes de editar o pagar, revisa que la fila siga siendo el mismo CCF (si alguien insertó una NC, las filas se corren);
  - un texto que empieza con "=" no se convierte en fórmula;
  - el N° de cheque o referencia conserva los ceros a la izquierda (00123).
