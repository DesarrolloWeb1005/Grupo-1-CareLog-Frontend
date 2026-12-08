import { useState, type FormEvent } from 'react'
import { Avatar, Button, Card, Input, Label, PageHeader, useToast } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import type { Rol } from '../../config/navegacion'

const CAMPOS_POR_ROL: Record<Rol, { clave: string; etiqueta: string; icono: string; placeholder: string }[]> = {
  familia: [
    { clave: 'direccion', etiqueta: 'Dirección del domicilio', icono: 'pin', placeholder: 'Calle Robles 214' },
    { clave: 'contacto', etiqueta: 'Contacto de emergencia', icono: 'phone', placeholder: '+504 9999-0000' },
  ],
  cuidador: [
    { clave: 'especialidad', etiqueta: 'Especialidad', icono: 'award', placeholder: 'Auxiliar de adultos mayores' },
    { clave: 'zona', etiqueta: 'Zona de trabajo', icono: 'pin', placeholder: 'Col. Palmira' },
  ],
  agencia: [
    { clave: 'agencia', etiqueta: 'Nombre de la agencia', icono: 'users', placeholder: 'Agencia Norte' },
    { clave: 'licencia', etiqueta: 'Número de licencia', icono: 'shield', placeholder: 'AG-0000' },
  ],
}

/**
 * Perfil: ver y editar. Los campos cambian según el rol. Datos simulados.
 * Steve (S1): `GET /usuarios/me`, `GET /profiles/me`, `PUT /profiles/me`.
 */
export function Perfil() {
  const { sesion } = useSesion()
  const toast = useToast()
  const { usuario, rol } = sesion!
  const [nombre, setNombre] = useState(usuario.nombre)
  const [telefono, setTelefono] = useState(usuario.telefono)
  const [extra, setExtra] = useState<Record<string, string>>({})
  const [errores, setErrores] = useState<Record<string, string>>({})

  const guardar = (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Record<string, string> = {}
    if (nombre.trim().length < 2) nuevos.nombre = 'Escribe tu nombre'
    if (!/^[+\d\s-]{7,}$/.test(telefono)) nuevos.telefono = 'Escribe un teléfono válido'
    setErrores(nuevos)
    if (Object.keys(nuevos).length === 0) toast('Perfil guardado')
  }

  return (
    <>
      <PageHeader title="Mi perfil" />
      <Card hi>
        <div className="row" style={{ gap: 16, marginBottom: 18 }}>
          <Avatar iniciales={usuario.iniciales} size={64} />
          <div>
            <b style={{ fontSize: '1.15rem' }}>{nombre}</b>
            <div className="sub">
              {usuario.detalle} · {usuario.correo}
            </div>
          </div>
        </div>

        <form onSubmit={guardar} noValidate style={{ display: 'grid', gap: 14 }}>
          <Label icon="user">Datos personales</Label>
          <Input icon="user" etiqueta="Nombre completo" value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
          <Input icon="mail" etiqueta="Correo" value={usuario.correo} readOnly />
          <Input icon="phone" etiqueta="Teléfono" value={telefono} onChange={(e) => setTelefono(e.target.value)} error={errores.telefono} />

          <Label icon="list">Según tu rol</Label>
          {CAMPOS_POR_ROL[rol].map((c) => (
            <Input key={c.clave} icon={c.icono} etiqueta={c.etiqueta} placeholder={c.placeholder} value={extra[c.clave] ?? ''} onChange={(e) => setExtra((x) => ({ ...x, [c.clave]: e.target.value }))} />
          ))}

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variante="pri" type="submit" icon="check">
              Guardar cambios
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
