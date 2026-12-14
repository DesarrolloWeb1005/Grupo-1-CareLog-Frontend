import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Avatar, Icon } from '../ui'
import { useSesion } from '../../context/SesionContext'
import { useQuery } from '@tanstack/react-query'
import { resumenAgencia } from '../../servicios/consultas'
import { NAV, esGrupo, type EntradaNav } from '../../config/navegacion'

const CLAVE_EXPANDIDO = 'carelog.dock'

/** Barra lateral flotante: contraída (iconos) o expandida (iconos + etiquetas). */
export function Dock({ expandido, onAlternar }: { expandido: boolean; onAlternar: (v?: boolean) => void }) {
  const { sesion, cerrarSesion } = useSesion()
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const navRef = useRef<HTMLElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({})
  const [tip, setTip] = useState<{ texto: string; y: number; x: number } | null>(null)

  const rol = sesion!.rol
  const resumen = useQuery({
    queryKey: ['agencia-resumen', sesion?.usuario.id], queryFn: ({ signal }) => resumenAgencia(signal),
    enabled: sesion?.rol === 'agencia', refetchInterval: 30_000,
  })
  const contadores = { pendientes: (resumen.data?.AUDITORIAS ?? 0) + (resumen.data?.DISPUTAS ?? 0) }
  const grupoActivo = (items: EntradaNav[]) => items.some((i) => pathname.startsWith(i.ruta))

  const posicionarPill = () => {
    const pill = pillRef.current
    const activo = navRef.current?.querySelector<HTMLElement>('.nb.on')
    if (!pill) return
    if (!activo || !activo.offsetParent || activo.closest('.subnav:not(.open)')) {
      pill.style.opacity = '0'
      return
    }
    pill.style.opacity = '1'
    pill.style.transform = `translateY(${activo.offsetTop}px)`
  }

  useLayoutEffect(() => {
    posicionarPill()
    const t = window.setTimeout(posicionarPill, 340)
    return () => window.clearTimeout(t)
  }, [pathname, expandido, abiertos, rol])

  useEffect(() => {
    localStorage.setItem(CLAVE_EXPANDIDO, expandido ? '1' : '0')
  }, [expandido])

  const mostrarTip = (e: React.MouseEvent<HTMLElement>, texto: string) => {
    if (expandido) return
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ texto, y: r.top + r.height / 2, x: r.right + 12 })
  }
  const tipProps = (texto: string) => ({
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => mostrarTip(e, texto),
    onMouseLeave: () => setTip(null),
    onFocus: (e: React.FocusEvent<HTMLElement>) =>
      mostrarTip(e as unknown as React.MouseEvent<HTMLElement>, texto),
    onBlur: () => setTip(null),
  })

  const boton = (e: EntradaNav) => {
    const activo = pathname.startsWith(e.ruta)
    const cuenta = e.contador ? contadores[e.contador] : 0
    return (
      <button
        key={e.ruta}
        type="button"
        className={`nb ${activo ? 'on' : ''}`}
        aria-label={e.etiqueta}
        aria-current={activo ? 'page' : undefined}
        onClick={() => navegar(e.ruta)}
        {...tipProps(e.etiqueta)}
      >
        <span className="ic">
          <Icon name={e.icono} />
        </span>
        <span className="lbl">{e.etiqueta}</span>
        {cuenta > 0 && <span className="cnt">{cuenta}</span>}
      </button>
    )
  }

  return (
    <>
      <aside className="side">
        <div className="logo">
          <span>
            <Icon name="activity" />
          </span>
          <b className="lbl">CareRelay</b>
        </div>

        <div className="navwrap">
          <nav className="nav" ref={navRef} aria-label="Secciones">
            <span className="pill" ref={pillRef} />
            {NAV[rol].map((item) => {
              if (!esGrupo(item)) return boton(item)
              const abierto = abiertos[item.grupo] ?? grupoActivo(item.items)
              return (
                <div key={item.grupo}>
                  <div className="sep" />
                  <button
                    type="button"
                    className={`nb grp ${abierto ? 'open' : ''}`}
                    aria-expanded={abierto}
                    aria-label={item.grupo}
                    onClick={() => {
                      if (!expandido) onAlternar(true)
                      setAbiertos((a) => ({ ...a, [item.grupo]: expandido ? !abierto : true }))
                    }}
                    {...tipProps(item.grupo)}
                  >
                    <span className="ic">
                      <Icon name={item.icono} />
                    </span>
                    <span className="lbl">{item.grupo}</span>
                    <span className="car lbl">
                      <Icon name="chev" size="s" />
                    </span>
                  </button>
                  <div className={`subnav ${abierto ? 'open' : ''}`}>
                    <div>{item.items.map((i) => boton(i))}</div>
                  </div>
                </div>
              )
            })}
          </nav>
        </div>

        <button
          type="button"
          className="dtoggle"
          aria-label={expandido ? 'Contraer menú' : 'Expandir menú'}
          aria-expanded={expandido}
          onClick={() => onAlternar()}
        >
          <span className="ic">
            <Icon name="chev" />
          </span>
          <span className="lbl">Contraer</span>
        </button>

        <div className="me">
          <button
            type="button"
            className="me-perfil"
            aria-label={`Abrir perfil de ${sesion!.usuario.nombre}`}
            aria-current={pathname === '/perfil' ? 'page' : undefined}
            title="Mi perfil"
            onClick={() => navegar('/perfil')}
          >
            <Avatar
              iniciales={sesion!.usuario.iniciales}
              size={38}
            />

            <span className="grow lbl">
              <b
                style={{
                  display: 'block',
                  color: '#fff',
                  fontSize: '.9rem',
                }}
              >
                {sesion!.usuario.nombre}
              </b>

              <span
                style={{
                  display: 'block',
                  fontSize: '.75rem',
                  color: '#9FC3D3',
                }}
              >
                {sesion!.usuario.detalle}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              cerrarSesion()
              navegar('/login')
            }}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <div id="tip" className={tip ? 'on' : ''} style={tip ? { top: tip.y - 16, left: tip.x } : undefined} aria-hidden="true">
        {tip?.texto}
      </div>
    </>
  )
}
