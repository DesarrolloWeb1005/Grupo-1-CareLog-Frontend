import { describe, expect, it } from "vitest";
import { puedeLiberarPago } from "./liberaciones";

describe("Liberación de pagos", () => {
  const ahora = new Date("2026-12-11T18:00:00.000Z");

  it("permite liberar después de 24 horas", () => {
    expect(
      puedeLiberarPago(
        {
          estado: "COMPLETED",
          auditoria: false,
          finISO: "2026-12-09T18:00:00.000Z",
        },
        ahora,
      ),
    ).toBe(true);
  });

  it("rechaza si todavía no transcurren 24 horas", () => {
    expect(
      puedeLiberarPago(
        {
          estado: "COMPLETED",
          auditoria: false,
          finISO: "2026-12-11T12:00:00.000Z",
        },
        ahora,
      ),
    ).toBe(false);
  });

  it("rechaza si hay auditoría pendiente", () => {
    expect(
      puedeLiberarPago(
        {
          estado: "COMPLETED",
          auditoria: true,
          finISO: "2026-12-09T18:00:00.000Z",
        },
        ahora,
      ),
    ).toBe(false);
  });
});
