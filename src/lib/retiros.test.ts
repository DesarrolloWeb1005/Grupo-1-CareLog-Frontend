import { describe, expect, it } from "vitest";
import { desglosarRetiro, validarRetiro } from "./retiros";

describe("Retiros del cuidador", () => {
  it("calcula la comisión del 10 % y el neto", () => {
    expect(desglosarRetiro(1000)).toEqual({
      monto: 1000,
      comision: 100,
      neto: 900,
    });
  });

  it("no permite retirar más del saldo", () => {
    expect(validarRetiro(1500, 1000, "123456789012")).toContain("supera");
  });

  it("permite un retiro válido", () => {
    expect(validarRetiro(500, 1000, "123456789012")).toBeNull();
  });

  it("rechaza una cuenta incompleta", () => {
    expect(validarRetiro(500, 1000, "123")).not.toBeNull();
  });
});
