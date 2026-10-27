/**
 * ======================================================================================
 * SISTEMA DE CONTROL DE TICKETS Y CANJES - RULETA DE HALLOWEEN (CONFORT ACUARIO)
 * ======================================================================================
 * ID Hoja de Cálculo: 1M8YM8AafmQ3JdD0yoAj5wlek4rVUHRW9w0G7vKd4prg
 * URL Hoja de Cálculo: https://docs.google.com/spreadsheets/d/1M8YM8AafmQ3JdD0yoAj5wlek4rVUHRW9w0G7vKd4prg/edit?usp=sharing
 * ======================================================================================
 */

const SPREADSHEET_ID = "1M8YM8AafmQ3JdD0yoAj5wlek4rVUHRW9w0G7vKd4prg";
const SHEET_TICKETS = "Tickets_Emitidos";
const SHEET_METRICAS = "Dashboard_Metricas";

/**
 * Obtiene la hoja de cálculo por ID o como activa
 */
function getSpreadsheet() {
  try {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (e) {
    return SpreadsheetApp.getActiveSpreadsheet();
  }
}

/**
 * 🎃 FUNCIÓN DE INICIALIZACIÓN:
 * Crea automáticamente las hojas, cabeceras estilizadas con tema Halloween y fórmulas del Dashboard.
 * ¡Ejecuta esta función una vez desde el editor de Apps Script!
 */
function inicializarBaseDeDatos() {
  const ss = getSpreadsheet();
  
  // ==========================================
  // 1. PESTAÑA: Tickets_Emitidos
  // ==========================================
  let sheetTickets = ss.getSheetByName(SHEET_TICKETS);
  if (!sheetTickets) {
    sheetTickets = ss.insertSheet(SHEET_TICKETS);
  }
  
  sheetTickets.clear();
  const headersTickets = [
    "CÓDIGO TICKET",
    "ESTADO",
    "FECHA Y HORA EMISIÓN",
    "ID SUCURSAL",
    "NOMBRE SUCURSAL",
    "PREMIO OBTENIDO",
    "FECHA Y HORA CANJE",
    "SUCURSAL DE CANJE",
    "CAJERO / NOTAS"
  ];
  
  sheetTickets.getRange(1, 1, 1, headersTickets.length).setValues([headersTickets]);
  sheetTickets.getRange(1, 1, 1, headersTickets.length)
    .setBackground("#2a0a4b")
    .setFontColor("#ff9d00")
    .setFontWeight("bold")
    .setFontSize(11)
    .setHorizontalAlignment("center");
  
  sheetTickets.setFrozenRows(1);
  sheetTickets.setColumnWidth(1, 160); // Código Ticket
  sheetTickets.setColumnWidth(2, 130); // Estado (PENDIENTE / CANJEADO)
  sheetTickets.setColumnWidth(3, 175); // Fecha y Hora Emisión
  sheetTickets.setColumnWidth(4, 110); // ID Sucursal (suc_01 a suc_12)
  sheetTickets.setColumnWidth(5, 230); // Nombre Sucursal
  sheetTickets.setColumnWidth(6, 175); // Premio
  sheetTickets.setColumnWidth(7, 175); // Fecha y Hora Canje
  sheetTickets.setColumnWidth(8, 220); // Sucursal de Canje
  sheetTickets.setColumnWidth(9, 200); // Cajero / Notas

  // ==========================================
  // 2. PESTAÑA: Dashboard_Metricas
  // ==========================================
  let sheetMetricas = ss.getSheetByName(SHEET_METRICAS);
  if (!sheetMetricas) {
    sheetMetricas = ss.insertSheet(SHEET_METRICAS);
  }
  
  sheetMetricas.clear();
  
  // Banner de Título
  sheetMetricas.getRange("A1:D1").merge();
  sheetMetricas.getRange("A1").setValue("🎃 CONFORT ACUARIO - CONTROL DE TICKETS Y CANJES (HALLOWEEN)")
    .setBackground("#ff7a00")
    .setFontColor("#ffffff")
    .setFontWeight("bold")
    .setFontSize(13)
    .setHorizontalAlignment("center");

  // Tarjetas Principales de KPI
  sheetMetricas.getRange("A3").setValue("TOTAL EMITIDOS");
  sheetMetricas.getRange("B3").setValue("TOTAL CANJEADOS");
  sheetMetricas.getRange("C3").setValue("PENDIENTES DE CANJE");
  sheetMetricas.getRange("D3").setValue("% EFECTIVIDAD CANJE");

  sheetMetricas.getRange("A3:D3")
    .setBackground("#2a0a4b")
    .setFontColor("#ffc107")
    .setFontWeight("bold")
    .setHorizontalAlignment("center");

  sheetMetricas.getRange("A4").setFormula(`=COUNTIF('${SHEET_TICKETS}'!A2:A, "<>")`);
  sheetMetricas.getRange("B4").setFormula(`=COUNTIF('${SHEET_TICKETS}'!B2:B, "CANJEADO")`);
  sheetMetricas.getRange("C4").setFormula(`=COUNTIF('${SHEET_TICKETS}'!B2:B, "PENDIENTE")`);
  sheetMetricas.getRange("D4").setFormula(`=IF(A4>0, B4/A4, 0)`);
  
  sheetMetricas.getRange("A4:D4")
    .setFontSize(18)
    .setFontWeight("bold")
    .setHorizontalAlignment("center");
  sheetMetricas.getRange("D4").setNumberFormat("0.0%");

  // Tabla 1: Rendimiento por Premio
  sheetMetricas.getRange("A7:C7").setValues([["TIPO DE PREMIO", "EMITIDOS", "CANJEADOS"]]);
  sheetMetricas.getRange("A7:C7").setBackground("#4c1d95").setFontColor("#fff").setFontWeight("bold");

  const premios = [
    ["$10.000*", `=COUNTIF('${SHEET_TICKETS}'!F2:F, "*10.000*")`, `=COUNTIFS('${SHEET_TICKETS}'!F2:F, "*10.000*", '${SHEET_TICKETS}'!B2:B, "CANJEADO")`],
    ["5% DE DESCUENTO", `=COUNTIF('${SHEET_TICKETS}'!F2:F, "*5%*")`, `=COUNTIFS('${SHEET_TICKETS}'!F2:F, "*5%*", '${SHEET_TICKETS}'!B2:B, "CANJEADO")`],
    ["CARAMELOS", `=COUNTIF('${SHEET_TICKETS}'!F2:F, "*CARAMELOS*")`, `=COUNTIFS('${SHEET_TICKETS}'!F2:F, "*CARAMELOS*", '${SHEET_TICKETS}'!B2:B, "CANJEADO")`]
  ];
  sheetMetricas.getRange(8, 1, premios.length, 3).setValues(premios);

  // Tabla 2: Rendimiento por las 12 Sucursales
  sheetMetricas.getRange("A13:C13").setValues([["SUCURSAL", "EMITIDOS", "CANJEADOS"]]);
  sheetMetricas.getRange("A13:C13").setBackground("#4c1d95").setFontColor("#fff").setFontWeight("bold");

  const sucursales = [
    "Confort Central", "Confort Colchonería Amenedo", "Confort Deco", "Confort Frías",
    "Confort 245", "Confort Hudson", "Confort Restelli", "Confort Burzaco",
    "Confort Colchonería Burzaco", "Confort Varela", "Confort Ezpeleta", "Confort Ranelagh"
  ];

  const filasSucursales = sucursales.map((suc, idx) => {
    return [
      suc,
      `=COUNTIF('${SHEET_TICKETS}'!E2:E, "*${suc}*")`,
      `=COUNTIFS('${SHEET_TICKETS}'!E2:E, "*${suc}*", '${SHEET_TICKETS}'!B2:B, "CANJEADO")`
    ];
  });
  sheetMetricas.getRange(14, 1, filasSucursales.length, 3).setValues(filasSucursales);

  SpreadsheetApp.flush();
  Logger.log("✅ Base de datos inicializada en Google Sheets con éxito.");
}

/**
 * Endpoint POST: Recibe solicitudes de la Ruleta y de la terminal de cajero
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000); // Evitar duplicaciones por colisión
  
  try {
    const rawData = e.postData ? e.postData.contents : null;
    if (!rawData) {
      return jsonResponse({ success: false, message: "No se recibieron datos." });
    }
    
    const data = JSON.parse(rawData);
    const action = data.action;
    
    if (action === "REGISTRAR_TICKET") {
      return registrarTicket(data);
    } else if (action === "CANJEAR_TICKET") {
      return canjearTicket(data);
    } else if (action === "CONSULTAR_TICKET") {
      return consultarTicket(data.codigo);
    } else {
      return jsonResponse({ success: false, message: "Acción no reconocida." });
    }
    
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Endpoint GET: Consultas y comprobaciones
 */
function doGet(e) {
  try {
    const action = e.parameter ? e.parameter.action : null;
    const codigo = e.parameter ? e.parameter.codigo : null;
    
    if (action === "CONSULTAR" && codigo) {
      return consultarTicket(codigo);
    }
    
    if (action === "METRICAS") {
      return obtenerMetricas();
    }
    
    return ContentService.createTextOutput("🎃 API Ruleta de Halloween Confort Acuario Operativa").setMimeType(ContentService.MimeType.TEXT);
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

/**
 * 1. REGISTRAR UN NUEVO TICKET GENERADO
 */
function registrarTicket(data) {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_TICKETS);
  if (!sheet) {
    inicializarBaseDeDatos();
    sheet = ss.getSheetByName(SHEET_TICKETS);
  }
  
  const codigo = (data.codigo || ("HW-" + Math.floor(100000 + Math.random() * 900000))).toUpperCase();
  const estado = "PENDIENTE";
  const fechaEmision = Utilities.formatDate(new Date(), "America/Argentina/Buenos_Aires", "dd/MM/yyyy HH:mm:ss");
  const branchId = data.branchId || "suc_01";
  const branchName = data.branchName || "Confort Central";
  const prize = data.prize || "$10.000*";
  const fechaCanje = "";
  const sucursalCanje = "";
  const notas = data.notas || "Emisión desde Ruleta Web";
  
  sheet.appendRow([
    codigo,
    estado,
    fechaEmision,
    branchId,
    branchName,
    prize,
    fechaCanje,
    sucursalCanje,
    notas
  ]);
  
  // Resaltado visual en la fila agregada
  const lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 1).setFontWeight("bold").setFontColor("#ff7a00");
  sheet.getRange(lastRow, 2).setBackground("#fef08a").setFontColor("#854d0e").setFontWeight("bold");
  
  return jsonResponse({
    success: true,
    message: "Ticket registrado en Sheets",
    ticket: {
      codigo: codigo,
      estado: estado,
      fechaEmision: fechaEmision,
      branchName: branchName,
      prize: prize
    }
  });
}

/**
 * 2. CANJEAR TICKET EXISTENTE
 */
function canjearTicket(data) {
  const codigoBuscado = (data.codigo || "").toString().trim().toUpperCase();
  if (!codigoBuscado) {
    return jsonResponse({ success: false, message: "Debe ingresar el código de ticket." });
  }
  
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_TICKETS);
  if (!sheet) {
    return jsonResponse({ success: false, message: "La hoja de tickets no existe." });
  }
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  let filaEncontrada = -1;
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] && values[i][0].toString().trim().toUpperCase() === codigoBuscado) {
      filaEncontrada = i + 1;
      break;
    }
  }
  
  if (filaEncontrada === -1) {
    return jsonResponse({
      success: false,
      message: `El ticket '${codigoBuscado}' NO existe en la base de datos.`
    });
  }
  
  const estadoActual = values[filaEncontrada - 1][1];
  if (estadoActual === "CANJEADO") {
    const fechaPrevioCanje = values[filaEncontrada - 1][6];
    const sucursalPrevioCanje = values[filaEncontrada - 1][7];
    return jsonResponse({
      success: false,
      alreadyRedeemed: true,
      message: `¡ATENCIÓN! Este ticket YA FUE CANJEADO previamente el ${fechaPrevioCanje} en ${sucursalPrevioCanje}.`,
      ticket: {
        codigo: codigoBuscado,
        estado: "CANJEADO",
        premio: values[filaEncontrada - 1][5],
        fechaCanje: fechaPrevioCanje,
        sucursalCanje: sucursalPrevioCanje
      }
    });
  }
  
  // Marcar como CANJEADO
  const fechaCanje = Utilities.formatDate(new Date(), "America/Argentina/Buenos_Aires", "dd/MM/yyyy HH:mm:ss");
  const sucursalCanje = data.sucursalCanje || "Local";
  const cajeroNotas = data.notas || "Canje confirmado en caja";
  
  sheet.getRange(filaEncontrada, 2).setValue("CANJEADO").setBackground("#bbf7d0").setFontColor("#14532d").setFontWeight("bold");
  sheet.getRange(filaEncontrada, 7).setValue(fechaCanje);
  sheet.getRange(filaEncontrada, 8).setValue(sucursalCanje);
  sheet.getRange(filaEncontrada, 9).setValue(cajeroNotas);
  
  return jsonResponse({
    success: true,
    message: `¡Ticket '${codigoBuscado}' CANJEADO con éxito!`,
    ticket: {
      codigo: codigoBuscado,
      estado: "CANJEADO",
      premio: values[filaEncontrada - 1][5],
      sucursalEmision: values[filaEncontrada - 1][4],
      fechaCanje: fechaCanje,
      sucursalCanje: sucursalCanje
    }
  });
}

/**
 * 3. CONSULTAR ESTADO DE UN TICKET
 */
function consultarTicket(codigoBuscado) {
  codigoBuscado = (codigoBuscado || "").toString().trim().toUpperCase();
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_TICKETS);
  if (!sheet) return jsonResponse({ success: false, message: "Hoja no encontrada." });
  
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] && values[i][0].toString().trim().toUpperCase() === codigoBuscado) {
      return jsonResponse({
        success: true,
        found: true,
        ticket: {
          codigo: values[i][0],
          estado: values[i][1],
          fechaEmision: values[i][2],
          sucursalEmision: values[i][4],
          premio: values[i][5],
          fechaCanje: values[i][6],
          sucursalCanje: values[i][7]
        }
      });
    }
  }
  
  return jsonResponse({ success: false, found: false, message: "Ticket no encontrado." });
}

/**
 * 4. OBTENER RESUMEN DE MÉTRICAS
 */
function obtenerMetricas() {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_TICKETS);
  if (!sheet) return jsonResponse({ totalEmitidos: 0, totalCanjeados: 0, tasaEfectividad: "0%" });
  
  const values = sheet.getDataRange().getValues();
  let totalEmitidos = 0;
  let totalCanjeados = 0;
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0]) {
      totalEmitidos++;
      if (values[i][1] === "CANJEADO") {
        totalCanjeados++;
      }
    }
  }
  
  const tasa = totalEmitidos > 0 ? ((totalCanjeados / totalEmitidos) * 100).toFixed(1) + "%" : "0%";
  
  return jsonResponse({
    success: true,
    totalEmitidos: totalEmitidos,
    totalCanjeados: totalCanjeados,
    totalPendientes: totalEmitidos - totalCanjeados,
    tasaEfectividad: tasa
  });
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
