import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router'
import { Dock } from './Dock'
import { CampanaAvisos } from './CampanaAvisos'
import { Icon, IconDefs } from '../ui'
import { useSesion } from '../../context/SesionContext'
import { useTema } from '../../context/TemaContext'

/** Estructura común: dock lateral (barra inferior en móvil), barra superior y contenido. */
export function AppLayout() {
  const { sesion } = useSesion()
  const { oscuro, alternar } = useTema()
  const [expandido, setExpandido] = useState(() => localStorage.getItem('carelog.dock') === '1')

  useEffect(() => {
    document.body.classList.toggle('expanded', expandido)
    return () => document.body.classList.remove('expanded')
  }, [expandido])

  // Steve (S1): este guard pasa a validar el token del API y el rol de la ruta.
  if (!sesion) return <Navigate to="/login" replace />

  const alternarDock = (v?: boolean) => setExpandido((e) => (v === undefined ? !e : v))

  return (
    <div className="app">
      <IconDefs />
      <Dock expandido={expandido} onAlternar={alternarDock} />
      <div className="main">
        <div className="top">
          <div className="topin">
            <button
              type="button"
              className="ib tside"
              aria-label={expandido ? 'Contraer menú' : 'Expandir menú'}
              onClick={() => alternarDock()}
            >
              <Icon name="menu" />
            </button>
            <label className="search">
              <Icon name="search" size="s" />
              <input placeholder="Buscar turnos, cuidadores…" aria-label="Buscar" />
            </label>
            <span className="grow" />
            <button
              type="button"
              className="ib"
              aria-label={oscuro ? 'Modo claro' : 'Modo oscuro'}
              aria-pressed={oscuro}
              onClick={alternar}
            >
              <Icon name="moon" />
            </button>
            <CampanaAvisos />
          </div>
        </div>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
