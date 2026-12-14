import { Navigate, Outlet, RouterProvider, createBrowserRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppLayout } from './components/layout/AppLayout'
import { Login } from './pages/auth/Login'
import { Perfil } from './pages/comunes/Perfil'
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
import { Equipo } from './pages/agencia/Equipo'
import { LibroMayor } from './pages/agencia/LibroMayor'
import { Colas } from './pages/agencia/Colas'
import { Ajustes } from './pages/agencia/Ajustes'
import { SesionProvider, useSesion } from './context/SesionContext'
import { TemaProvider } from './context/TemaContext'
import { ToastProvider } from './components/ui'
import { INICIO_POR_ROL, type Rol } from './config/navegacion'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
})

function Raiz() {
  const { sesion } = useSesion()
  return <Navigate to={sesion ? INICIO_POR_ROL[sesion.rol] : '/login'} replace />
}

function RequiereRol({ rol }: { rol: Rol }) {
  const { sesion } = useSesion()
  if (!sesion) return <Navigate to="/login" replace />
  if (sesion.rol !== rol) return <Navigate to={INICIO_POR_ROL[sesion.rol]} replace />
  return <Outlet />
}

/** Rutas por rol. */
const router = createBrowserRouter([
  { path: '/', element: <Raiz /> },
  { path: '/login', element: <Login /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/perfil', element: <Perfil /> },
      { path: '/_ui', element: <KitUI /> },

      { element: <RequiereRol rol="familia" />, children: [
      { path: '/familia/inicio', element: <Inicio /> },
      { path: '/familia/nuevo-turno', element: <NuevoTurno /> },
      { path: '/familia/turnos', element: <Turnos /> },
      { path: '/familia/turnos/:id', element: <DetalleTurno /> },
      { path: '/familia/turnos/:id/qr', element: <QrTurno /> },
      { path: '/familia/cuidadores', element: <Cuidadores /> },
      { path: '/familia/cuidadores/:id', element: <PerfilCuidador /> },
      { path: '/familia/pagos', element: <Pagos /> },
      ] },

      { element: <RequiereRol rol="cuidador" />, children: [
      { path: '/cuidador/hoy', element: <Hoy /> },
      { path: '/cuidador/buscar', element: <Buscar /> },
      { path: '/cuidador/agenda', element: <Agenda /> },
      { path: '/cuidador/en-curso', element: <TurnoEnCurso /> },
      { path: '/cuidador/ganancias', element: <Ganancias /> },
      { path: '/cuidador/certificaciones', element: <Certificaciones /> },
      ] },

      { element: <RequiereRol rol="agencia" />, children: [
      { path: '/agencia/panel', element: <Panel /> },
      { path: '/agencia/pendientes', element: <Pendientes /> },
      { path: '/agencia/en-vivo', element: <EnVivo /> },
      { path: '/agencia/equipo', element: <Equipo /> },
      { path: '/agencia/libro-mayor', element: <LibroMayor /> },
      { path: '/agencia/colas', element: <Colas /> },
      { path: '/agencia/ajustes', element: <Ajustes /> },
      ] },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return (
    <TemaProvider>
      <QueryClientProvider client={queryClient}>
        <SesionProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </SesionProvider>
      </QueryClientProvider>
    </TemaProvider>
  )
}
