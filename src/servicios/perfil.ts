import type { Rol } from "../config/navegacion";
import { USUARIOS } from "../mocks/usuarios";

export interface DatosPerfil {
  nombre: string;
  telefono: string;
  extras: Record<string, string>;
  recibeAvisos: boolean;
}

export type CambiosPerfil = Partial<
  Pick<DatosPerfil, "nombre" | "telefono" | "recibeAvisos">
> & {
  extras?: Record<string, string>;
};

const clavePerfil = (rol: Rol) => `carelog.perfil.${rol}`;

export function inicialesDe(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");
}

/**
 * Semántica PATCH:
 * - undefined o propiedad omitida: conservar valor anterior.
 * - false: guardar false, nunca tratarlo como omitido.
 */
export function aplicarCambiosPerfil(
  actual: DatosPerfil,
  cambios: CambiosPerfil,
): DatosPerfil {
  return {
    nombre: cambios.nombre === undefined ? actual.nombre : cambios.nombre,

    telefono:
      cambios.telefono === undefined ? actual.telefono : cambios.telefono,

    recibeAvisos:
      cambios.recibeAvisos === undefined
        ? actual.recibeAvisos
        : cambios.recibeAvisos,

    extras:
      cambios.extras === undefined
        ? { ...actual.extras }
        : {
            ...actual.extras,
            ...cambios.extras,
          },
  };
}

/** Lee los datos simulados guardados para el rol. */
export function leerPerfil(rol: Rol): DatosPerfil {
  const usuario = USUARIOS[rol];

  const inicial: DatosPerfil = {
    nombre: usuario.nombre,
    telefono: usuario.telefono,
    extras: {},
    recibeAvisos: true,
  };

  try {
    const guardado = localStorage.getItem(clavePerfil(rol));
    if (!guardado) return inicial;
    const datos = JSON.parse(guardado) as Partial<DatosPerfil>;
    return aplicarCambiosPerfil(inicial, {
      nombre: typeof datos.nombre === "string" ? datos.nombre : undefined,
      telefono: typeof datos.telefono === "string" ? datos.telefono : undefined,
      recibeAvisos:
        typeof datos.recibeAvisos === "boolean"
          ? datos.recibeAvisos
          : undefined,
      extras:
        datos.extras &&
        typeof datos.extras === "object" &&
        !Array.isArray(datos.extras)
          ? datos.extras
          : undefined,
    });
  } catch {
    return inicial;
  }
}

/** Guarda datos simulados por rol, conservando los campos omitidos. */
export function guardarPerfil(rol: Rol, cambios: CambiosPerfil): DatosPerfil {
  const actual = leerPerfil(rol);
  const nuevo = aplicarCambiosPerfil(actual, cambios);
  localStorage.setItem(clavePerfil(rol), JSON.stringify(nuevo));

  return nuevo;
}
