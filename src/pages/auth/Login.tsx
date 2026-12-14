import { useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { Button, Icon, Input, IconDefs } from '../../components/ui'
import { INICIO_POR_ROL, ROLES, type Rol } from '../../config/navegacion'
import { useSesion } from '../../context/SesionContext'
import { registrar } from '../../servicios/acceso'
import { ErrorApi } from '../../lib/errores'
import { useTema } from '../../context/TemaContext'

type Errores = Partial<Record<'nombre' | 'apellido' | 'correo' | 'clave' | 'general', string>>

export function Login() {
  const { sesion, iniciarSesion } = useSesion()
  const { oscuro, alternar } = useTema()
  const [params] = useSearchParams()
  const invitacion = params.get('invitacion') ?? undefined
  const [rol, setRol] = useState<Exclude<Rol, 'agencia'>>(invitacion ? 'cuidador' : 'familia')
  const [registro, setRegistro] = useState(Boolean(invitacion))
  const [verClave, setVerClave] = useState(false)
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [correo, setCorreo] = useState(params.get('correo') ?? '')
  const [clave, setClave] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const acceso = useMutation({
    mutationFn: async () => {
      if (registro) {
        await registrar({
          CORREO: correo.trim(), password: clave, ROL: rol === 'familia' ? 'CLIENTE' : 'CUIDADOR',
          PRIMER_NOMBRE: nombre.trim(), PRIMER_APELLIDO: apellido.trim(),
          TOKEN_INVITACION: rol === 'cuidador' ? invitacion : undefined,
        })
        setRegistro(false)
        setVerClave(false)
      }
      await iniciarSesion(correo.trim(), clave)
    },
    onError: (error) => {
      const status = error instanceof ErrorApi ? error.status : undefined
      if (status === 409) setErrores({ correo: 'El correo ya está registrado.' })
      else setErrores({ general: error.message })
    },
  })

  if (sesion) return <Navigate to={INICIO_POR_ROL[sesion.rol]} replace />

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores = {}
    if (acceso.isPending) return
    if (registro && !nombre.trim()) nuevos.nombre = 'Escribe tu primer nombre'
    if (registro && !apellido.trim()) nuevos.apellido = 'Escribe tu primer apellido'
    if (correo.trim().length > 100 || !/^\S+@\S+\.\S+$/.test(correo.trim())) nuevos.correo = 'Escribe un correo válido'
    if (registro && (Array.from(clave).length < 8 || new TextEncoder().encode(clave).length > 72)) {
      nuevos.clave = 'Usa al menos 8 caracteres y hasta 72 bytes.'
    } else if (!registro && !clave) {
      nuevos.clave = 'Escribe tu contraseña'
    }
    setErrores(nuevos)
    if (Object.keys(nuevos).length) return
    acceso.mutate()
  }

  return (
    <div className="login">
      <IconDefs />
      <div className="lhero">
        <div className="logo" style={{ padding: 0 }}>
          <span>
            <Icon name="activity" />
          </span>
          CareRelay
        </div>
        <div>
          <h2>Cada visita, verificada.</h2>
          <div className="row" style={{ gap: 28, marginTop: 28, color: '#CFE6F0' }}>
            {[
              ['pin', '100 m'],
              ['clock', '±15 min'],
              ['lock', '24 h'],
            ].map(([i, t]) => (
              <span key={t} className="row" style={{ gap: 8 }}>
                <Icon name={i} size="l" />
                <b style={{ color: '#fff' }}>{t}</b>
              </span>
            ))}
          </div>
        </div>
        <div />
        <div className="waves">
          <svg className="w1" viewBox="0 0 1200 160" preserveAspectRatio="none">
            <path d="M0 80 Q150 20 300 80 T600 80 T900 80 T1200 80 V160 H0z" />
          </svg>
          <svg className="w2" viewBox="0 0 1200 160" preserveAspectRatio="none">
            <path d="M0 100 Q150 50 300 100 T600 100 T900 100 T1200 100 V160 H0z" />
          </svg>
        </div>
      </div>

      <div className="lform">
        <form onSubmit={enviar} noValidate style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h1 style={{ fontFamily: 'var(--f-display)', fontWeight: 500, fontSize: '2.2rem', margin: '0 0 8px' }}>
            {registro ? 'Crea tu cuenta' : 'Hola de nuevo'}
          </h1>

          {registro && (
            <>
              <Input icon="user" etiqueta="Primer nombre" placeholder="Primer nombre" maxLength={30} value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
              <Input icon="user" etiqueta="Primer apellido" placeholder="Primer apellido" maxLength={30} value={apellido} onChange={(e) => setApellido(e.target.value)} error={errores.apellido} />
            </>
          )}
          <Input icon="mail" etiqueta="Correo" type="email" placeholder="correo@ejemplo.com" value={correo} onChange={(e) => setCorreo(e.target.value)} error={errores.correo} autoComplete="email" />
          <Input
            icon="lock"
            etiqueta="Contraseña"
            type={verClave ? 'text' : 'password'}
            placeholder="Contraseña"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            error={errores.clave}
            autoComplete={registro ? 'new-password' : 'current-password'}
            derecha={
              <button type="button" className="login-ver-clave" aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVerClave((v) => !v)}>
                <Icon name="eye" size="s" />
              </button>
            }
          />

          {registro && invitacion && <p className="sub">Te invitó una agencia: crea tu cuenta de cuidador y después completa tu perfil.</p>}
          {registro && !invitacion && <div className="row" style={{ gap: 10, marginTop: 6 }} role="group" aria-label="Perfil">
            {(['familia', 'cuidador'] as const).map((r) => (
              <button key={r} type="button" className="rolepick" aria-pressed={rol === r} onClick={() => setRol(r)}>
                <Icon name={ROLES[r].icono} size="xl" />
                {ROLES[r].etiqueta}
              </button>
            ))}
          </div>}

          {errores.general && <p role="alert" style={{ color: 'var(--danger-text)' }}>{errores.general}</p>}
          <Button variante="pri" block type="submit" cargando={acceso.isPending} disabled={acceso.isPending}>
            {registro ? 'Crear cuenta' : 'Entrar'}
          </Button>
          <div className="row between sub">
            <Button variante="ghost" sm icon={oscuro ? 'sun' : 'moon'} aria-pressed={oscuro} onClick={alternar}>
              Tema oscuro
            </Button>
            <Button variante="ghost" sm disabled={acceso.isPending} onClick={() => { setRegistro((v) => !v); setErrores({}) }}>
              {registro ? 'Ya tengo cuenta' : 'Crear cuenta'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
