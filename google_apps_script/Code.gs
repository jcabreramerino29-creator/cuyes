/**
 * Encuesta anónima · Cuyes de autor · @caja_de_ideas
 * Pegar en: Google Sheet nuevo → Extensiones → Apps Script → Code.gs
 *
 * 1) Ejecuta una vez la función `configurar` (crea las pestañas Respuestas y Resumen).
 * 2) Implementar → Nueva implementación → Aplicación web
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier persona
 * 3) Copia la URL que termina en /exec y pégala en config.js
 *
 * Si alguien reenvía desde el mismo celular («Cambiar mi voto»), sus filas
 * anteriores se reemplazan: nunca hay votos duplicados por sesión.
 */

// Si el script es un proyecto aparte (no creado desde Extensiones → Apps Script),
// pega aquí el ID del Google Sheet: lo que va entre /d/ y /edit en su URL.
// Si el script está dentro del Sheet, déjalo vacío.
const SHEET_ID = '';
function libro_() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActive(); }

const HOJA_RESPUESTAS = 'Respuestas';
const HOJA_RESUMEN = 'Resumen';
const HOJA_PREFERENCIAS = 'Preferencias';
const ENC_PREFERENCIAS = ['fecha_hora', 'sesion_anonima', 'grupo', 'elegido_id', 'elegido_nombre'];
const ZONA_HORARIA = 'America/Bogota';
const TALLAS = ['S', 'M', 'L', 'XL', 'Prefiero no decir'];
const ENCABEZADOS = [
  'fecha_hora', 'sesion_anonima', 'diseno_id', 'diseno_nombre', 'color', 'estrellas',
  'compraria', 'comentario_diseno', 'talla', 'comentario_general', 'contacto_preventa_opcional'
];

/** Recibe el voto enviado desde GitHub Pages (POST text/plain con JSON). */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    const sesion = String(data.session_id || '').slice(0, 64);
    if (!/^[A-Za-z0-9-]{8,64}$/.test(sesion)) return respuesta_({ ok: false, error: 'sesion_invalida' });

    const disenos = Array.isArray(data.disenos) ? data.disenos.slice(0, 40) : [];
    if (!disenos.length) return respuesta_({ ok: false, error: 'sin_disenos' });

    const talla = TALLAS.indexOf(data.talla) >= 0 ? data.talla : '';
    const comentarioGeneral = limpiar_(data.comentario_general, 1000);
    const contacto = limpiar_(data.contacto, 100);
    const ahora = new Date();

    const filas = disenos.map(function (d) {
      const n = parseInt(d.estrellas, 10);
      return [
        ahora, sesion,
        limpiar_(d.id, 20), limpiar_(d.nombre, 120), limpiar_(d.color, 20),
        (n >= 1 && n <= 5) ? n : '',
        d.compraria ? 1 : 0,
        limpiar_(d.comentario, 500),
        talla, comentarioGeneral, contacto
      ];
    });

    const hoja = hojaRespuestas_();
    borrarSesion_(hoja, sesion);
    hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, ENCABEZADOS.length).setValues(filas);

    // «¿Cuál prefieres?» entre versiones parecidas
    const prefs = Array.isArray(data.preferencias) ? data.preferencias.slice(0, 20) : [];
    const hojaP = hojaPreferencias_();
    borrarSesion_(hojaP, sesion);
    if (prefs.length) {
      const filasP = prefs.map(function (p) {
        return [ahora, sesion, limpiar_(p.grupo_nombre || p.grupo, 60), limpiar_(p.elegido_id, 20), limpiar_(p.elegido_nombre, 120)];
      });
      hojaP.getRange(hojaP.getLastRow() + 1, 1, filasP.length, ENC_PREFERENCIAS.length).setValues(filasP);
    }

    if (!libro_().getSheetByName(HOJA_RESUMEN)) crearResumen_();

    return respuesta_({ ok: true, filas: filas.length });
  } catch (err) {
    return respuesta_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** Abrir la URL /exec en el navegador sirve para comprobar que está activo. */
function doGet() {
  return respuesta_({ ok: true, mensaje: 'Encuesta de cuyes activa' });
}

/** Ejecutar UNA vez desde el editor: crea y formatea las pestañas. */
function configurar() {
  const ss = libro_();
  ss.setSpreadsheetTimeZone(ZONA_HORARIA);
  hojaRespuestas_();
  hojaPreferencias_();
  crearResumen_();
}

/** Prueba rápida desde el editor: agrega un voto falso (bórralo luego). */
function probarConVotoFalso() {
  const res = doPost({ postData: { contents: JSON.stringify({
    session_id: 'prueba-' + Date.now(),
    preferencias: [{ grupo: 'oficina_llamas', grupo_nombre: 'Oficina en Llamas', elegido_id: '01_A2', elegido_nombre: 'Oficina en Llamas (Pirámide · Pecho + Espalda)' }],
    talla: 'M', comentario_general: 'Prueba desde el editor', contacto: '',
    disenos: [{ id: '09_126', nombre: 'El Grito del Galeras (Espalda)', color: 'Negra', estrellas: 5, compraria: true, comentario: 'Prueba' }]
  }) } });
  Logger.log(res.getContent());
}

// ── Internas ─────────────────────────────────────────────────────

function hojaRespuestas_() {
  const ss = libro_();
  let hoja = ss.getSheetByName(HOJA_RESPUESTAS);
  if (!hoja) {
    hoja = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0
      ? ss.getSheets()[0].setName(HOJA_RESPUESTAS)
      : ss.insertSheet(HOJA_RESPUESTAS);
  }
  if (hoja.getLastRow() === 0) {
    hoja.getRange(1, 1, 1, ENCABEZADOS.length).setValues([ENCABEZADOS])
      .setFontWeight('bold').setBackground('#151413').setFontColor('#f3efe7');
    hoja.setFrozenRows(1);
    hoja.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm');
    hoja.getRange('C:E').setNumberFormat('@');   // texto: ids y nombres
    hoja.getRange('H:K').setNumberFormat('@');   // texto: comentarios, talla, contacto
    hoja.setColumnWidths(1, ENCABEZADOS.length, 140);
    hoja.setColumnWidth(4, 280);
    hoja.setColumnWidth(8, 320);
    hoja.setColumnWidth(10, 320);
  }
  return hoja;
}

function hojaPreferencias_() {
  const ss = libro_();
  const hoja = ss.getSheetByName(HOJA_PREFERENCIAS) || ss.insertSheet(HOJA_PREFERENCIAS);
  if (hoja.getLastRow() === 0) {
    hoja.getRange(1, 1, 1, ENC_PREFERENCIAS.length).setValues([ENC_PREFERENCIAS])
      .setFontWeight('bold').setBackground('#151413').setFontColor('#f3efe7');
    hoja.setFrozenRows(1);
    hoja.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm');
    hoja.getRange('C:E').setNumberFormat('@');
    hoja.setColumnWidths(1, ENC_PREFERENCIAS.length, 160);
    hoja.setColumnWidth(5, 320);
  }
  return hoja;
}

function crearResumen_() {
  const ss = libro_();
  const hoja = ss.getSheetByName(HOJA_RESUMEN) || ss.insertSheet(HOJA_RESUMEN);
  hoja.clear();
  const R = HOJA_RESPUESTAS;

  // Ranking por diseño (A:F)
  hoja.getRange('A1').setValue('RANKING POR DISEÑO');
  formula_(hoja, 'A2',
    '=IFERROR(QUERY(' + R + '!A1:K, "select C, D, E, count(F), avg(F), sum(G) where C <> \'\' ' +
    'group by C, D, E order by avg(F) desc, sum(G) desc ' +
    "label C 'id', D 'diseño', E 'color', count(F) '# votos', avg(F) 'promedio ★', sum(G) '# sí la compraría'\", 1), \"Aún no hay votos\")"
  );
  hoja.getRange('E3:E40').setNumberFormat('0.00');

  // Totales y tallas (H:I)
  hoja.getRange('H1').setValue('PERSONAS QUE VOTARON');
  formula_(hoja, 'H2','=COUNTUNIQUE(' + R + '!B2:B)');
  hoja.getRange('H4').setValue('TALLAS (una por persona)');
  formula_(hoja, 'H5',
    '=IFERROR(QUERY(UNIQUE({' + R + '!B2:B, ' + R + '!I2:I}), "select Col2, count(Col1) where Col2 <> \'\' ' +
    "group by Col2 order by count(Col1) desc label Col2 'talla', count(Col1) 'personas'\", 0), \"—\")"
  );

  // Comentarios por diseño (K:M)
  hoja.getRange('K1').setValue('COMENTARIOS POR DISEÑO');
  formula_(hoja, 'K2',
    '=IFERROR(QUERY(' + R + '!A1:K, "select D, F, H where H <> \'\' order by D, F desc ' +
    "label D 'diseño', F '★', H 'comentario'\", 1), \"Aún no hay comentarios\")"
  );

  // Comentarios generales (O:P) y contactos de preventa (R)
  hoja.getRange('O1').setValue('COMENTARIOS GENERALES');
  formula_(hoja, 'O2',
    '=IFERROR(UNIQUE(FILTER({' + R + '!J2:J, ' + R + '!I2:I}, ' + R + '!J2:J <> "")), "Aún no hay")'
  );
  hoja.getRange('R1').setValue('CONTACTOS PREVENTA');
  formula_(hoja, 'R2',
    '=IFERROR(UNIQUE(FILTER(' + R + '!K2:K, ' + R + '!K2:K <> "")), "Aún no hay")'
  );

  // ¿Cuál prefieres? (T:V)
  hojaPreferencias_();
  hoja.getRange('T1').setValue('¿CUÁL PREFIERES? (versiones parecidas)');
  formula_(hoja, 'T2',
    '=IFERROR(QUERY(' + HOJA_PREFERENCIAS + '!A1:E, "select C, E, count(B) where C <> \'\' ' +
    "group by C, E order by C, count(B) desc label C 'grupo', E 'versión elegida', count(B) 'personas'\", 1), \"Aún no hay\")"
  );

  hoja.getRangeList(['A1', 'H1', 'H4', 'K1', 'O1', 'R1', 'T1']).setFontWeight('bold').setFontColor('#6e6a63');
  hoja.setFrozenRows(2);
  hoja.setColumnWidth(2, 300);
  hoja.setColumnWidth(11, 240);
  hoja.setColumnWidth(13, 340);
  hoja.setColumnWidth(15, 340);
  hoja.setColumnWidth(18, 200);
  hoja.setColumnWidth(20, 180);
  hoja.setColumnWidth(21, 320);
}

/**
 * Escribe una fórmula en sintaxis inglesa (comas). Si la hoja está en una
 * configuración regional con coma decimal (p. ej. es_ES, es_CO), Sheets la marca
 * como #ERROR!: entonces se reescribe con «;» y, dentro de {…}, con «\».
 */
function formula_(hoja, celda, f) {
  const r = hoja.getRange(celda);
  r.setFormula(f);
  SpreadsheetApp.flush();
  if (r.getDisplayValue() !== '#ERROR!') return;
  let out = '', enTexto = false, llaves = 0;
  for (const ch of f) {
    if (ch === '"') enTexto = !enTexto;
    if (!enTexto) {
      if (ch === '{') llaves++;
      if (ch === '}') llaves--;
      if (ch === ',') { out += llaves > 0 ? '\\' : ';'; continue; }
    }
    out += ch;
  }
  r.setFormula(out);
}

/** Borra filas anteriores de la misma sesión (reenvío = reemplazo). */
function borrarSesion_(hoja, sesion) {
  const ultima = hoja.getLastRow();
  if (ultima < 2) return;
  const col = hoja.getRange(2, 2, ultima - 1, 1).getValues();
  for (let i = col.length - 1; i >= 0; i--) {
    if (col[i][0] === sesion) {
      let j = i;
      while (j - 1 >= 0 && col[j - 1][0] === sesion) j--;
      hoja.deleteRows(j + 2, i - j + 1);
      i = j;
    }
  }
}

/** Recorta y neutraliza fórmulas (=, +, -, @) para que nadie inyecte nada. */
function limpiar_(v, max) {
  let t = String(v == null ? '' : v).replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

function respuesta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
