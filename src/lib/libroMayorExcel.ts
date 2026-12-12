import ExcelJS from "exceljs";
import type { Asiento } from "../mocks/sistema";

const FORMATO_HNL = '"L" #,##0.00';
const AZUL = "123B4A";
const CELESTE = "D3ECF8";
const BLANCO = "FFFFFF";

function fechaVisible(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-");
  return `${dia}/${mes}/${anio}`;
}

export function totalesLibroMayor(asientos: Asiento[]) {
  const lineas = asientos.flatMap((a) => a.lineas);

  const debitosCentavos = lineas.reduce(
    (total, l) => total + Math.round(l.debito * 100),
    0,
  );

  const creditosCentavos = lineas.reduce(
    (total, l) => total + Math.round(l.credito * 100),
    0,
  );

  const ingresosCentavos = lineas
    .filter((l) => l.cuenta === "platform_revenue")
    .reduce((total, l) => total + Math.round(l.credito * 100), 0);

  return {
    debitos: debitosCentavos / 100,
    creditos: creditosCentavos / 100,
    ingresosPlataforma: ingresosCentavos / 100,
    diferencia: (debitosCentavos - creditosCentavos) / 100,
    transacciones: asientos.length,
    lineas: lineas.length,
  };
}

export function crearLibroMayorExcel(
  asientos: Asiento[],
  exportador: string,
  fechaExportacion = new Date(),
) {
  const libro = new ExcelJS.Workbook();

  libro.creator = exportador;
  libro.title = "CareLog - Libro mayor";
  libro.subject = "Libro mayor de doble entrada";
  libro.created = fechaExportacion;
  const fechas = asientos.map((a) => a.fecha).sort();
  const periodo =
    fechas.length > 0
      ? `${fechaVisible(fechas[0])} a ${fechaVisible(
          fechas[fechas.length - 1],
        )}`
      : "Sin movimientos";

  const totales = totalesLibroMayor(asientos);
  const hoja = libro.addWorksheet("Asientos", {
    views: [{ state: "frozen", ySplit: 6 }],
  });

  hoja.columns = [
    { width: 16 },
    { width: 19 },
    { width: 24 },
    { width: 17 },
    { width: 29 },
    { width: 20 },
    { width: 20 },
  ];
  hoja.mergeCells("A1:G1");
  hoja.getCell("A1").value = "CareLog | Libro mayor";
  hoja.getCell("A1").font = {
    name: "Arial",
    size: 17,
    bold: true,
    color: { argb: BLANCO },
  };
  hoja.getCell("A1").fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: AZUL },
  };
  hoja.getRow(1).height = 34;
  hoja.mergeCells("A2:G2");
  hoja.getCell("A2").value = `Período: ${periodo}`;
  hoja.mergeCells("A3:G3");
  hoja.getCell("A3").value = `Exportado por: ${exportador}`;
  hoja.mergeCells("A4:G4");
  hoja.getCell("A4").value = `Generado: ${fechaExportacion.toLocaleString(
    "es-HN",
    { timeZone: "America/Tegucigalpa" },
  )}`;

  const encabezado = hoja.getRow(6);

  encabezado.values = [
    "Fecha",
    "Transacción",
    "Tipo",
    "Turno",
    "Cuenta",
    "Débito (HNL)",
    "Crédito (HNL)",
  ];

  encabezado.height = 28;

  encabezado.eachCell((celda) => {
    celda.font = {
      bold: true,
      color: { argb: BLANCO },
    };

    celda.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: AZUL },
    };

    celda.alignment = {
      vertical: "middle",
    };
  });

  hoja.autoFilter = {
    from: "A6",
    to: "G6",
  };

  for (const asiento of asientos) {
    const primeraFila = hoja.rowCount + 1;

    asiento.lineas.forEach((linea, indice) => {
      const fila = hoja.addRow([
        indice === 0 ? fechaVisible(asiento.fecha) : null,
        indice === 0 ? asiento.id : null,
        indice === 0 ? asiento.tipo : null,
        indice === 0 ? asiento.turno : null,
        linea.cuenta,
        linea.debito,
        linea.credito,
      ]);

      fila.height = 23;

      fila.getCell(6).numFmt = FORMATO_HNL;
      fila.getCell(7).numFmt = FORMATO_HNL;

      fila.getCell(6).alignment = {
        horizontal: "right",
      };

      fila.getCell(7).alignment = {
        horizontal: "right",
      };

      if (indice % 2 === 0) {
        fila.eachCell((celda) => {
          celda.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "F1F8FC" },
          };
        });
      }
    });

    const ultimaFila = hoja.rowCount;

    if (ultimaFila > primeraFila) {
      for (const columna of ["A", "B", "C", "D"]) {
        hoja.mergeCells(`${columna}${primeraFila}:${columna}${ultimaFila}`);

        hoja.getCell(`${columna}${primeraFila}`).alignment = {
          vertical: "middle",
          wrapText: true,
        };
      }
    }
  }

  const numeroTotal = hoja.rowCount + 1;
  const filaTotal = hoja.getRow(numeroTotal);
  hoja.mergeCells(`A${numeroTotal}:E${numeroTotal}`);
  filaTotal.getCell(1).value = "TOTAL";
  filaTotal.getCell(6).value = totales.debitos;
  filaTotal.getCell(7).value = totales.creditos;
  filaTotal.getCell(6).numFmt = FORMATO_HNL;
  filaTotal.getCell(7).numFmt = FORMATO_HNL;
  filaTotal.eachCell((celda) => {
    celda.font = {
      bold: true,
      color: { argb: BLANCO },
    };

    celda.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: AZUL },
    };
  });

  const numeroBalance = numeroTotal + 1;
  hoja.mergeCells(`A${numeroBalance}:E${numeroBalance}`);
  hoja.getCell(`A${numeroBalance}`).value = "Verificación: Débitos − Créditos";
  hoja.getCell(`F${numeroBalance}`).value = totales.diferencia;
  hoja.getCell(`F${numeroBalance}`).numFmt = FORMATO_HNL;
  hoja.getCell(`G${numeroBalance}`).value =
    totales.diferencia === 0 ? "CUADRADO" : "DESCUADRADO";

  hoja.getCell(`G${numeroBalance}`).font = {
    bold: true,
    color: {
      argb: totales.diferencia === 0 ? "16834A" : "B42318",
    },
  };

  const resumen = libro.addWorksheet("Resumen", {
    views: [{ state: "frozen", ySplit: 4 }],
  });
  resumen.columns = [{ width: 30 }, { width: 28 }];
  resumen.mergeCells("A1:B1");
  resumen.getCell("A1").value = "CareLog | Resumen contable";
  resumen.getCell("A1").font = {
    size: 16,
    bold: true,
    color: { argb: BLANCO },
  };

  resumen.getCell("A1").fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: AZUL },
  };

  resumen.addRow(["Período", periodo]);
  resumen.addRow(["Exportado por", exportador]);
  resumen.addRow([]);
  resumen.addRow(["Transacciones", totales.transacciones]);
  resumen.addRow(["Líneas contables", totales.lineas]);
  resumen.addRow(["Total débitos", totales.debitos]);
  resumen.addRow(["Total créditos", totales.creditos]);
  resumen.addRow(["Diferencia", totales.diferencia]);
  resumen.addRow(["Ingreso plataforma", totales.ingresosPlataforma]);
  resumen.addRow([
    "Estado",
    totales.diferencia === 0 ? "CUADRADO" : "DESCUADRADO",
  ]);

  for (const fila of [7, 8, 9, 10]) {
    resumen.getCell(`B${fila}`).numFmt = FORMATO_HNL;
  }
  resumen.getRow(5).font = { bold: true };
  resumen.getCell("A1").alignment = {
    vertical: "middle",
  };
  resumen.getRow(1).height = 30;

  for (const numero of [5, 7, 11]) {
    const fila = resumen.getRow(numero);

    fila.eachCell((celda) => {
      celda.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: CELESTE },
      };
    });
  }

  return libro;
}

export async function descargarLibroMayorExcel(
  asientos: Asiento[],
  exportador: string,
): Promise<void> {
  const libro = crearLibroMayorExcel(asientos, exportador);

  const archivo = await libro.xlsx.writeBuffer();
  const origen = new Uint8Array(archivo);
  const buffer = new ArrayBuffer(origen.byteLength);
  new Uint8Array(buffer).set(origen);

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "CareLog-Libro-Mayor.xlsx";

  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
