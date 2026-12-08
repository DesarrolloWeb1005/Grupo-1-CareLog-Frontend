import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Button, Icon, Input, IconDefs } from '../../components/ui'
import { INICIO_POR_ROL, ROLES, type Rol } from '../../config/navegacion'
import { useSesion } from '../../context/SesionContext'

type Errores = Partial<Record<'nombre' | 'correo' | 'clave', string>>

/**
 * Login y registro (plantilla `S.login`). Sesión simulada:
 * Steve (S1) conecta `POST /auth/login` y `POST /auth/register` (409 = correo duplicado).
 */
export function Login() {
  const { sesion, iniciarSesion } = useSesion()
  const navegar = useNavigate()
  const [rol, setRol] = useState<Rol>('familia')
  const [registro, setRegistro] = useState(false)
  const [verClave, setVerClave] = useState(false)
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [errores, setErrores] = useState<Errores>({})

  if (sesion) return <Navigate to={INICIO_POR_ROL[sesion.rol]} replace />

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const nuevos: Errores = {}
    if (registro && nombre.trim().length < 2) nuevos.nombre = 'Escribe tu nombre completo'
    if (!/^\S+@\S+\.\S+$/.test(correo)) nuevos.correo = 'Escribe un correo válido'
    if (clave.length < 8) nuevos.clave = 'La contraseña debe tener al menos 8 caracteres'
    setErrores(nuevos)
    if (Object.keys(nuevos).length) return
    iniciarSesion(rol)
    navegar(INICIO_POR_ROL[rol])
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
            <Input icon="user" etiqueta="Nombre completo" placeholder="Nombre completo" value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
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
              <button type="button" aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVerClave((v) => !v)} style={{ all: 'unset', cursor: 'pointer', display: 'grid' }}>
                <Icon name="eye" size="s" />
              </button>
            }
          />

          <div className="g g3" style={{ gap: 10, marginTop: 6 }} role="group" aria-label="Perfil">
            {(Object.keys(ROLES) as Rol[]).map((r) => (
              <button key={r} type="button" className="rolepick" aria-pressed={rol === r} onClick={() => setRol(r)}>
                <Icon name={ROLES[r].icono} size="xl" />
                {ROLES[r].etiqueta}
              </button>
            ))}
          </div>

          <Button variante="pri" block type="submit">
            {registro ? 'Crear cuenta' : 'Entrar'}
          </Button>
          <div className="row between sub">
            <Button variante="ghost" sm style={{ paddingLeft: 0 }}>
              ¿Olvidaste tu contraseña?
            </Button>
            <Button variante="ghost" sm onClick={() => { setRegistro((v) => !v); setErrores({}) }}>
              {registro ? 'Ya tengo cuenta' : 'Crear cuenta'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
