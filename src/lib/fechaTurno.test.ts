import { describe, expect, it } from "vitest";
import { horarioHonduras, hoyHonduras } from "./fechaTurno";

describe("horario de turnos en Honduras", () => {
  it("convierte la hora local UTC-6 a ISO UTC", () => {
    const resultado = horarioHonduras(new Date(2026, 11, 15), "09:30", 4);

    expect(resultado).toEqual({
      inicioISO: "2026-12-15T15:30:00.000Z",
      finISO: "2026-12-15T19:30:00.000Z",
      horaFin: "13:30",
    });
  });

  it("calcula correctamente un turno que termina al día siguiente", () => {
    const resultado = horarioHonduras(new Date(2026, 11, 15), "22:45", 8);
    expect(resultado.inicioISO).toBe("2026-12-16T04:45:00.000Z");
    expect(resultado.finISO).toBe("2026-12-16T12:45:00.000Z");
    expect(resultado.horaFin).toBe("06:45");
  });

  it("identifica el día actual de Honduras", () => {
    const fecha = hoyHonduras(new Date("2026-12-12T02:00:00.000Z"));

    expect([fecha.getFullYear(), fecha.getMonth(), fecha.getDate()]).toEqual([
      2026, 11, 11,
    ]);
  });
});
