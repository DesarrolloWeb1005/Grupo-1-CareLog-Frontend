import { describe, expect, it } from "vitest";
import {
  detectarMarca,
  pasaLuhn,
  validarTarjeta,
  vencimientoValido,
} from "./tarjetas";

describe("Validaciones de tarjetas", () => {
  const hoy = new Date(2026, 11, 11);

  it("reconoce Visa", () => {
    expect(detectarMarca("4111 1111 1111 1111")).toBe("Visa");
  });

  it("reconoce Mastercard", () => {
    expect(detectarMarca("5555 5555 5555 4444")).toBe("Mastercard");
  });

  it("valida el algoritmo de Luhn", () => {
    expect(pasaLuhn("4111111111111111")).toBe(true);
    expect(pasaLuhn("4111111111111112")).toBe(false);
  });

  it("rechaza una tarjeta vencida", () => {
    expect(vencimientoValido("11/26", hoy)).toBe(false);
  });

  it("acepta el mes actual", () => {
    expect(vencimientoValido("12/26", hoy)).toBe(true);
  });

  it("valida todos los datos de la tarjeta", () => {
    const errores = validarTarjeta(
      {
        numero: "4111111111111111",
        nombre: "Rebecca Davis",
        vencimiento: "12/27",
        cvv: "123",
        predeterminada: true,
      },
      hoy,
    );

    expect(errores).toEqual({});
  });

  it("rechaza un CVV incorrecto", () => {
    const errores = validarTarjeta(
      {
        numero: "4111111111111111",
        nombre: "Rebecca Davis",
        vencimiento: "12/27",
        cvv: "12",
        predeterminada: true,
      },
      hoy,
    );

    expect(errores.cvv).toBeDefined();
  });
});
