import { Navigate, RouterProvider, createBrowserRouter } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { Login } from './pages/auth/Login'
import { Perfil } from './pages/comunes/Perfil'
import { Pendiente } from './pages/comunes/Pendiente'
import { KitUI } from './pages/comunes/KitUI'
import { Inicio } from './pages/familia/Inicio'
import { NuevoTurno } from './pages/familia/NuevoTurno'
import { Turnos } from './pages/familia/Turnos'
import { DetalleTurno } from './pages/familia/DetalleTurno'
import { QrTurno } from './pages/familia/QrTurno'
import { Cuidadores } from './pages/familia/Cuidadores'
import { PerfilCuidador } from './pages/familia/PerfilCuidador'
import { Pagos } from './pages/familia/Pagos'
import { Hoy } from './pages/cuidador/Hoy'
import { Buscar } from './pages/cuidador/Buscar'
import { Agenda } from './pages/cuidador/Agenda'
import { TurnoEnCurso } from './pages/cuidador/TurnoEnCurso'
import { Ganancias } from './pages/cuidador/Ganancias'
import { Certificaciones } from './pages/cuidador/Certificaciones'
import { Panel } from './pages/agencia/Panel'
import { Pendientes } from './pages/agencia/Pendientes'
import { EnVivo } from './pages/agencia/EnVivo'
import { SesionProvider, useSesion } from './context/SesionContext'
import { TemaProvider } from './context/TemaContext'
import { ToastProvider } from './components/ui'
import { INICIO_POR_ROL } from './config/navegacion'

function Raiz() {
  const { sesion } = useSesion()
  return <Navigate to={sesion ? INICIO_POR_ROL[sesion.rol] : '/login'} replace />
}

/** Rutas por rol. Las pantallas marcadas con `Pendiente` se construyen en las tareas J2–J6. */
const router = createBrowserRouter([
  { path: '/', element: <Raiz /> },
  { path: '/login', element: <Login /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/perfil', element: <Perfil /> },
      { path: '/_ui', element: <KitUI /> },

      { path: '/familia/inicio', element: <Inicio /> },
      { path: '/familia/nuevo-turno', element: <NuevoTurno /> },
      { path: '/familia/turnos', element: <Turnos /> },
      { path: '/familia/turnos/:id', element: <DetalleTurno /> },
      { path: '/familia/turnos/:id/qr', element: <QrTurno /> },
      { path: '/familia/cuidadores', element: <Cuidadores /> },
      { path: '/familia/cuidadores/:id', element: <PerfilCuidador /> },
      { path: '/familia/pagos', element: <Pagos /> },

      { path: '/cuidador/hoy', element: <Hoy /> },
      { path: '/cuidador/buscar', element: <Buscar /> },
      { path: '/cuidador/agenda', element: <Agenda /> },
      { path: '/cuidador/en-curso', element: <TurnoEnCurso /> },
      { path: '/cuidador/ganancias', element: <Ganancias /> },
      { path: '/cuidador/certificaciones', element: <Certificaciones /> },

      { path: '/agencia/panel', element: <Panel /> },
      { path: '/agencia/pendientes', element: <Pendientes /> },
      { path: '/agencia/en-vivo', element: <EnVivo /> },
      { path: '/agencia/equipo', element: <Pendiente titulo="Equipo" tarea="J6" /> },
      { path: '/agencia/libro-mayor', element: <Pendiente titulo="Libro mayor" tarea="J6" /> },
      { path: '/agencia/colas', element: <Pendiente titulo="Colas" tarea="J6" /> },
      { path: '/agencia/ajustes', element: <Pendiente titulo="Ajustes" tarea="J6" /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return (
    <TemaProvider>
      <SesionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SesionProvider>
    </TemaProvider>
  )
}
