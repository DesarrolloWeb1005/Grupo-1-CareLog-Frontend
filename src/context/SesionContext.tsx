import { createContext, useContext, useState, type ReactNode } from "react";
import type { Rol } from "../config/navegacion";
import { USUARIOS, type UsuarioSesion } from "../mocks/usuarios";
import { inicialesDe, leerPerfil } from "../servicios/perfil";

interface Sesion {
  rol: Rol;
  usuario: UsuarioSesion;
}
interface SesionValor {
  sesion: Sesion | null;
  iniciarSesion: (rol: Rol) => void;
  cambiarRol: (rol: Rol) => void;
  actualizarUsuario: (cambios: Partial<UsuarioSesion>) => void;
  cerrarSesion: () => void;
}

const CLAVE = "carelog.sesion";
const SesionContext = createContext<SesionValor | null>(null);

export function useSesion() {
  const ctx = useContext(SesionContext);

  if (!ctx) {
    throw new Error("useSesion debe usarse dentro de <SesionProvider>");
  }
  return ctx;
}

/** Construye los datos del usuario con su perfil guardado. */
function usuarioDeRol(rol: Rol): UsuarioSesion {
  const base = USUARIOS[rol];
  const perfil = leerPerfil(rol);

  return {
    ...base,
    nombre: perfil.nombre,
    telefono: perfil.telefono,
    iniciales: inicialesDe(perfil.nombre),
  };
}

function leer(): Sesion | null {
  try {
    const rol = localStorage.getItem(CLAVE) as Rol | null;
    if (!rol || !USUARIOS[rol]) return null;
    return {
      rol,
      usuario: usuarioDeRol(rol),
    };
  } catch {
    return null;
  }
}

/**
 * Sesión simulada.
 * El backend reemplazará esta lógica por autenticación JWT.
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(leer);
  const fijar = (rol: Rol) => {
    localStorage.setItem(CLAVE, rol);
    setSesion({
      rol,
      usuario: usuarioDeRol(rol),
    });
  };

  const actualizarUsuario = (cambios: Partial<UsuarioSesion>) => {
    setSesion((actual) => {
      if (!actual) return null;

      return {
        ...actual,
        usuario: {
          ...actual.usuario,
          ...cambios,
        },
      };
    });
  };

  const cerrarSesion = () => {
    localStorage.removeItem(CLAVE);
    setSesion(null);
  };

  return (
    <SesionContext.Provider
      value={{
        sesion,
        iniciarSesion: fijar,
        cambiarRol: fijar,
        actualizarUsuario,
        cerrarSesion,
      }}
    >
      {children}
    </SesionContext.Provider>
  );
}
