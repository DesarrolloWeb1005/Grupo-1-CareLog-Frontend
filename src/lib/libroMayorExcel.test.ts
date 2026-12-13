import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { crearLibroMayorExcel, totalesLibroMayor } from "./libroMayorExcel";
import { ASIENTOS } from "../mocks/sistema";

describe("Exportación Excel del libro mayor", () => {
  it("calcula correctamente los totales", () => {
    const totales = totalesLibroMayor(ASIENTOS);

    expect(totales.debitos).toBe(1644);
    expect(totales.creditos).toBe(1644);
    expect(totales.diferencia).toBe(0);
    expect(totales.ingresosPlataforma).toBe(94.4);
  });

  it("genera un XLSX con hojas, encabezados y balance", async () => {
    const libro = crearLibroMayorExcel(
      ASIENTOS,
      "Marco Pineda",
      new Date("2026-12-12T15:00:00.000Z"),
    );

    const hoja = libro.getWorksheet("Asientos");
    const resumen = libro.getWorksheet("Resumen");

    expect(hoja).toBeDefined();
    expect(resumen).toBeDefined();
    expect(hoja!.getCell("F7").value).toBe(700);
    expect(hoja!.getCell("G8").value).toBe(700);
    expect(hoja!.getCell("F15").value).toBe(1644);
    expect(hoja!.getCell("G15").value).toBe(1644);
    expect(hoja!.getCell("F16").value).toBe(0);
    expect(hoja!.getCell("G16").value).toBe("CUADRADO");
    expect(resumen!.getCell("B7").value).toBe(1644);
    expect(resumen!.getCell("B8").value).toBe(1644);

    const buffer = await libro.xlsx.writeBuffer();
    expect(buffer.byteLength).toBeGreaterThan(1000);
    const reabierto = new ExcelJS.Workbook();
    await reabierto.xlsx.load(buffer);
    expect(reabierto.getWorksheet("Asientos")?.getCell("G16").value).toBe("CUADRADO");
    expect(reabierto.getWorksheet("Resumen")?.getCell("B8").value).toBe(1644);
  });
});
