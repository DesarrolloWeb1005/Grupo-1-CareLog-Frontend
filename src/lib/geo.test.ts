import { describe, expect, it } from "vitest";
import { distanciaMetros, desplazarAlNorte } from "./geo";
import { MI_UBICACION, OFERTAS } from "../mocks/cuidador";

describe("distanciaMetros (Haversine)", () => {
  it("devuelve cero para dos coordenadas iguales", () => {
    expect(distanciaMetros(MI_UBICACION, MI_UBICACION)).toBe(0);
  });

  it("calcula aproximadamente 100 metros", () => {
    const destino = desplazarAlNorte(MI_UBICACION, 100);

    expect(distanciaMetros(MI_UBICACION, destino)).toBeCloseTo(100, 3);
  });

  it("detecta una ubicación dentro del radio de 100 m", () => {
    const destino = desplazarAlNorte(MI_UBICACION, 50);

    expect(distanciaMetros(MI_UBICACION, destino)).toBeLessThan(100);
  });

  it("detecta una ubicación fuera del radio de 100 m", () => {
    const destino = desplazarAlNorte(MI_UBICACION, 150);
    expect(distanciaMetros(MI_UBICACION, destino)).toBeGreaterThan(100);
  });

  it("calcula distancias iguales en ambos sentidos", () => {
    const a = MI_UBICACION;

    const b = {
      lat: 14.0558,
      lng: -87.1825,
    };

    expect(distanciaMetros(a, b)).toBeCloseTo(distanciaMetros(b, a), 6);
  });

  it("sitúa las ofertas simuladas dentro de 10 km de la ubicación base", () => {
    for (const oferta of OFERTAS) {
      const distancia = distanciaMetros(MI_UBICACION, oferta);
      expect(distancia).toBeGreaterThan(0);
      expect(distancia).toBeLessThanOrEqual(10_000);
    }
  });
});
