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
