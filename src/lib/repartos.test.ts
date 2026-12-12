import { describe, expect, it } from "vitest";
import { calcularReparto } from "./repartos";

describe("Repartos de pagos", () => {
  it("libera el 90 % al cuidador y el 10 % a plataforma", () => {
    const resultado = calcularReparto(700, 100);

    expect(resultado.netoCuidador).toBe(630);
    expect(resultado.comision).toBe(70);
    expect(resultado.familia).toBe(0);
    expect(resultado.diferencia).toBe(0);
  });

  it("calcula un reparto del 65 %", () => {
    const resultado = calcularReparto(600, 65);

    expect(resultado.brutoCuidador).toBe(390);
    expect(resultado.comision).toBe(39);
    expect(resultado.netoCuidador).toBe(351);
    expect(resultado.familia).toBe(210);
    expect(resultado.diferencia).toBe(0);
  });

  it("devuelve todo a la familia al elegir 0 %", () => {
    const resultado = calcularReparto(600, 0);

    expect(resultado.netoCuidador).toBe(0);
    expect(resultado.comision).toBe(0);
    expect(resultado.familia).toBe(600);
  });

  it("rechaza porcentajes fuera del rango", () => {
    expect(() => calcularReparto(600, 110)).toThrow();
  });
});

it("balancea todos los centavos para distintos importes y porcentajes", () => {
  for (const retenido of [0, 1, 5, 15, 99, 101, 60003, 10999999]) {
    for (let porcentaje = 0; porcentaje <= 100; porcentaje += 1) {
      const reparto = calcularReparto(retenido / 100, porcentaje);
      const neto = Math.round(reparto.netoCuidador * 100);
      const familia = Math.round(reparto.familia * 100);
      const comision = Math.round(reparto.comision * 100);
      expect(Math.min(neto, familia, comision)).toBeGreaterThanOrEqual(0);
      expect(neto + familia + comision).toBe(retenido);
      expect(comision).toBe(Math.round((neto + comision) / 10));
      expect(reparto.diferencia).toBe(0);
    }
  }
  expect(() => calcularReparto(0.015, 50)).toThrow();
});
