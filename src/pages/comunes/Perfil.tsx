import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Avatar, Button, Card, Input, Label, PageHeader, useToast } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import { ErrorApi } from '../../lib/errores'
import { api } from '../../servicios/api'
import { datosUsuario, type UsuarioApi } from '../../servicios/sesion'
import type { Rol } from '../../config/navegacion'

type PerfilApi = Record<string, string | number | boolean | null>
type Campo = { clave: string; etiqueta: string; tipo?: 'numero' | 'booleano'; opcional?: boolean }

const CAMPOS: Record<Rol, Campo[]> = {
  familia: [
    { clave: 'NOMBRE_PACIENTE', etiqueta: 'Nombre de la persona que recibe cuidados' },
    { clave: 'DIRECCION', etiqueta: 'Dirección' },
    { clave: 'LATITUD', etiqueta: 'Latitud', tipo: 'numero' },
    { clave: 'LONGITUD', etiqueta: 'Longitud', tipo: 'numero' },
    { clave: 'NOTAS_ACCESO', etiqueta: 'Notas de acceso', opcional: true },
    { clave: 'REQUIERE_MEDICACION', etiqueta: 'Requiere medicación', tipo: 'booleano' },
  ],
  cuidador: [
    { clave: 'BIOGRAFIA', etiqueta: 'Biografía', opcional: true },
    { clave: 'TARIFA_BASE_HORA', etiqueta: 'Tarifa por hora', tipo: 'numero' },
    { clave: 'RADIO_MAX_KM', etiqueta: 'Radio máximo (km)', tipo: 'numero', opcional: true },
    { clave: 'PUEDE_ELEVAR_TRASLADAR', etiqueta: 'Puede elevar o trasladar', tipo: 'booleano' },
  ],
  agencia: [{ clave: 'CARGO', etiqueta: 'Cargo', opcional: true }],
}

async function leerPerfil(signal: AbortSignal) {
  return api<PerfilApi>('/profiles/me', { signal }).catch(error => {
    if (error instanceof ErrorApi && error.status === 404) return null
    throw error
  })
}

export function Perfil() {
  const navegar = useNavigate()
  const toast = useToast()
  const cliente = useQueryClient()
  const { sesion, cerrarSesion } = useSesion()
  const { usuario, rol } = sesion!
  const queryKey = ['perfil', usuario.id] as const
  const cuenta = useQuery({
    queryKey: ['usuario', usuario.id],
    queryFn: ({ signal }) => api<UsuarioApi>('/usuarios/me', { signal }),
  })
  const perfil = useQuery({ queryKey, queryFn: ({ signal }) => leerPerfil(signal) })
  const [cambios, setCambios] = useState<Record<string, string>>({})
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [general, setGeneral] = useState('')
  const datosCuenta = cuenta.data ? datosUsuario(cuenta.data) : usuario

  const guardar = useMutation({
    mutationFn: (body: PerfilApi) => api<PerfilApi>('/profiles/me', { method: 'PUT', body }),
    onSuccess: (resultado) => {
      cliente.setQueryData(queryKey, resultado)
      setCambios({})
      toast('Perfil guardado', 'check')
    },
    onError: (error) => {
      const detalles = error instanceof ErrorApi && error.detalles.length ? error.detalles : [error.message]
      const porCampo: Record<string, string> = {}
      const globales: string[] = []
      for (const mensaje of detalles) {
        const campos = CAMPOS[rol].filter(c => mensaje.includes(c.clave))
        if (!campos.length) globales.push(mensaje)
        campos.forEach(c => { porCampo[c.clave] = mensaje })
      }
      setErrores(porCampo)
      setGeneral(globales.join(' '))
    },
  })

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const body: PerfilApi = {}
    const nuevos: Record<string, string> = {}
    for (const campo of CAMPOS[rol]) {
      const valor = cambios[campo.clave]?.trim()
      if (valor === undefined) {
        if (!perfil.data && !campo.opcional) nuevos[campo.clave] = 'Completa este campo.'
        continue
      }
      if (!valor) {
        if (campo.opcional) body[campo.clave] = null
        else nuevos[campo.clave] = 'Completa este campo.'
      } else if (campo.tipo === 'numero') {
        const numero = Number(valor)
        if (!Number.isFinite(numero)) nuevos[campo.clave] = 'Escribe un número válido.'
        else body[campo.clave] = numero
      } else {
        body[campo.clave] = campo.tipo === 'booleano' ? valor === 'true' : valor
      }
    }
    setErrores(nuevos)
    setGeneral('')
    if (!Object.keys(nuevos).length && Object.keys(body).length) guardar.mutate(body)
  }

  const error = cuenta.error ?? perfil.error
  return (
    <>
      <PageHeader title="Mi perfil" actions={
        <Button icon="logout" variante="ghost" onClick={() => { cerrarSesion(); navegar('/login', { replace: true }) }}>
          Cerrar sesión
        </Button>
      } />
      {error && <Card><p role="alert">{error.message}</p><Button onClick={() => { void cuenta.refetch(); void perfil.refetch() }}>Reintentar</Button></Card>}
      {(cuenta.isPending || perfil.isPending) && <p role="status">Cargando perfil…</p>}
      {cuenta.isSuccess && perfil.isSuccess && (
        <Card hi>
          <div className="issue52-perfil-encabezado">
            <Avatar iniciales={datosCuenta.iniciales} size={64} />
            <div><b>{datosCuenta.nombre}</b><div className="sub">{datosCuenta.detalle}</div></div>
          </div>
          <form onSubmit={enviar} noValidate className="issue52-perfil-form">
            <Label icon="user">Datos de la cuenta</Label>
            <Input icon="mail" etiqueta="Correo electrónico" value={datosCuenta.correo} readOnly />
            {datosCuenta.telefono && <Input icon="phone" etiqueta="Teléfono" value={datosCuenta.telefono} readOnly />}
            <Label icon="list">Información según tu rol</Label>
            {!perfil.data && <p className="sub">Completa los campos para crear tu perfil.</p>}
            {CAMPOS[rol].map(campo => {
              const { clave, etiqueta, tipo } = campo
              const valor = cambios[clave] ?? String(perfil.data?.[clave] ?? '')
              const cambiar = (value: string) => setCambios(previos => ({ ...previos, [clave]: value }))
              return tipo === 'booleano' ? (
                <label key={clave}>
                  {etiqueta}
                  <select value={valor} onChange={e => cambiar(e.target.value)} aria-invalid={Boolean(errores[clave])}>
                    <option value="">Selecciona</option><option value="true">Sí</option><option value="false">No</option>
                  </select>
                  {errores[clave] && <span role="alert">{errores[clave]}</span>}
                </label>
              ) : (
                <div key={clave}>
                  <label htmlFor={clave}>{etiqueta}</label>
                  <Input id={clave} name={clave} etiqueta={etiqueta} value={valor} inputMode={tipo === 'numero' ? 'decimal' : undefined}
                    placeholder={etiqueta} onChange={e => cambiar(e.target.value)} error={errores[clave]} />
                </div>
              )
            })}
            {general && <p role="alert">{general}</p>}
            <Button type="submit" variante="pri" icon="check" cargando={guardar.isPending} disabled={guardar.isPending || !Object.keys(cambios).length}>
              Guardar cambios
            </Button>
          </form>
        </Card>
      )}
    </>
  )
}
