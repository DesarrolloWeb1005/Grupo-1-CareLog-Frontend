import { describe, expect, it } from "vitest";
import { aplicarCambiosPerfil, inicialesDe, type DatosPerfil } from "./perfil";

const PERFIL: DatosPerfil = {
  nombre: "Karla Reyes",
  telefono: "+504 9999-2210",
  extras: {
    especialidad: "Auxiliar",
    zona: "Tegucigalpa",
  },
  recibeAvisos: true,
};

describe("Perfil: actualizaciones parciales", () => {
  it("conserva campos omitidos", () => {
    const resultado = aplicarCambiosPerfil(PERFIL, {
      nombre: "Karla Martínez",
    });

    expect(resultado.nombre).toBe("Karla Martínez");
    expect(resultado.telefono).toBe(PERFIL.telefono);
    expect(resultado.recibeAvisos).toBe(true);
  });

  it("acepta false como un valor válido", () => {
    const resultado = aplicarCambiosPerfil(PERFIL, { recibeAvisos: false });

    expect(resultado.recibeAvisos).toBe(false);
  });

  it("actualiza un campo del rol sin borrar los demás", () => {
    const resultado = aplicarCambiosPerfil(PERFIL, {
      extras: {
        zona: "San Pedro Sula",
      },
    });

    expect(resultado.extras).toEqual({
      especialidad: "Auxiliar",
      zona: "San Pedro Sula",
    });

    expect(inicialesDe("Karla Martínez")).toBe("KM");
  });
});
