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
