import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import {
  Avatar,
  Button,
  Card,
  Input,
  Label,
  PageHeader,
  useToast,
} from "../../components/ui";
import { useSesion } from "../../context/SesionContext";
import type { Rol } from "../../config/navegacion";
import { guardarPerfil, inicialesDe, leerPerfil } from "../../servicios/perfil";

const CAMPOS_POR_ROL: Record<
  Rol,
  {
    clave: string;
    etiqueta: string;
    icono: string;
    placeholder: string;
  }[]
> = {
  familia: [
    {
      clave: "direccion",
      etiqueta: "Dirección del domicilio",
      icono: "pin",
      placeholder: "Calle Robles 214",
    },
    {
      clave: "contacto",
      etiqueta: "Contacto de emergencia",
      icono: "phone",
      placeholder: "+504 9999-0000",
    },
  ],

  cuidador: [
    {
      clave: "especialidad",
      etiqueta: "Especialidad",
      icono: "award",
      placeholder: "Auxiliar de adultos mayores",
    },
    {
      clave: "zona",
      etiqueta: "Zona de trabajo",
      icono: "pin",
      placeholder: "Col. Palmira",
    },
  ],

  agencia: [
    {
      clave: "agencia",
      etiqueta: "Nombre de la agencia",
      icono: "users",
      placeholder: "Agencia Norte",
    },
    {
      clave: "licencia",
      etiqueta: "Número de licencia",
      icono: "shield",
      placeholder: "AG-0000",
    },
  ],
};

export function Perfil() {
  const navegar = useNavigate();
  const toast = useToast();
  const { sesion, actualizarUsuario, cerrarSesion } = useSesion();
  const { usuario, rol } = sesion!;
  const [perfil, setPerfil] = useState(() => leerPerfil(rol));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const guardar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nuevos: Record<string, string> = {};

    if (perfil.nombre.trim().length < 2) {
      nuevos.nombre = "Escribí tu nombre completo.";
    }

    if (!/^[+\d\s-]{7,}$/.test(perfil.telefono)) {
      nuevos.telefono = "Escribí un teléfono válido.";
    }

    setErrores(nuevos);

    if (Object.keys(nuevos).length > 0) {
      return;
    }

    setGuardando(true);

    try {
      const actualizado = guardarPerfil(rol, {
        nombre: perfil.nombre.trim(),
        telefono: perfil.telefono.trim(),
        extras: perfil.extras,
        recibeAvisos: perfil.recibeAvisos,
      });

      actualizarUsuario({
        nombre: actualizado.nombre,
        telefono: actualizado.telefono,
        iniciales: inicialesDe(actualizado.nombre),
      });

      setPerfil(actualizado);

      toast("Perfil guardado en este navegador", "check");
    } catch {
      toast("No se pudo guardar el perfil", "alert");
    } finally {
      setGuardando(false);
    }
  };

  const salir = () => {
    cerrarSesion();
    navegar("/login", { replace: true });
  };

  return (
    <>
      <PageHeader
        title="Mi perfil"
        actions={
          <Button icon="logout" variante="ghost" onClick={salir}>
            Cerrar sesión
          </Button>
        }
      />

      <Card hi>
        <div className="issue52-perfil-encabezado">
          <Avatar iniciales={inicialesDe(perfil.nombre)} size={64} />

          <div>
            <b style={{ fontSize: "1.2rem" }}>{perfil.nombre}</b>
            <div className="sub">{usuario.detalle}</div>
            <div className="sub">{usuario.correo}</div>
          </div>
        </div>

        <form onSubmit={guardar} noValidate className="issue52-perfil-form">
          <Label icon="user">Datos personales</Label>

          <Input
            icon="user"
            etiqueta="Nombre completo"
            value={perfil.nombre}
            error={errores.nombre}
            onChange={(e) => {
              setPerfil((actual) => ({
                ...actual,
                nombre: e.target.value,
              }));
            }}
          />

          <Input
            icon="mail"
            etiqueta="Correo electrónico"
            value={usuario.correo}
            readOnly
          />

          <p className="sub">
            El correo se muestra como dato de la cuenta y no se modifica desde
            esta pantalla.
          </p>

          <Input
            icon="phone"
            etiqueta="Teléfono"
            value={perfil.telefono}
            error={errores.telefono}
            onChange={(e) => {
              setPerfil((actual) => ({
                ...actual,
                telefono: e.target.value,
              }));
            }}
          />

          <Label icon="list">Información según tu rol</Label>

          {CAMPOS_POR_ROL[rol].map((campo) => (
            <Input
              key={campo.clave}
              icon={campo.icono}
              etiqueta={campo.etiqueta}
              placeholder={campo.placeholder}
              value={perfil.extras[campo.clave] ?? ""}
              onChange={(e) => {
                setPerfil((actual) => ({
                  ...actual,
                  extras: {
                    ...actual.extras,
                    [campo.clave]: e.target.value,
                  },
                }));
              }}
            />
          ))}

          <Label icon="bell">Preferencias de demostración</Label>

          <label className="issue52-perfil-check">
            <input
              type="checkbox"
              checked={perfil.recibeAvisos}
              onChange={(e) => {
                setPerfil((actual) => ({
                  ...actual,
                  recibeAvisos: e.target.checked,
                }));
              }}
            />
            Recibir avisos
          </label>

          <p className="sub">
            Esta preferencia se guarda localmente para probar los valores true y
            false.
          </p>

          <div className="issue52-perfil-acciones">
            <Button
              type="submit"
              variante="pri"
              icon="check"
              cargando={guardando}
            >
              Guardar cambios
            </Button>
          </div>
        </form>
      </Card>

      <Card style={{ marginTop: 16 }}>
        <Label icon="shield">Seguridad</Label>

        <p className="sub">
          Esta sesión es de demostración. El cambio real de contraseña estará
          disponible cuando se integre la autenticación del backend.
        </p>

        <Button icon="logout" onClick={salir}>
          Cerrar sesión
        </Button>
      </Card>
    </>
  );
}
