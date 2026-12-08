import { Navigate, RouterProvider, createBrowserRouter } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { Login } from './pages/auth/Login'
import { Perfil } from './pages/comunes/Perfil'
import { Pendiente } from './pages/comunes/Pendiente'
import { KitUI } from './pages/comunes/KitUI'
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

      { path: '/familia/inicio', element: <Pendiente titulo="Inicio" tarea="J2" /> },
      { path: '/familia/nuevo-turno', element: <Pendiente titulo="Nuevo turno" tarea="J2" /> },
      { path: '/familia/turnos', element: <Pendiente titulo="Turnos" tarea="J2" /> },
      { path: '/familia/cuidadores', element: <Pendiente titulo="Cuidadores" tarea="J2" /> },
      { path: '/familia/pagos', element: <Pendiente titulo="Pagos" tarea="J2" /> },

      { path: '/cuidador/hoy', element: <Pendiente titulo="Hoy" tarea="J3" /> },
      { path: '/cuidador/buscar', element: <Pendiente titulo="Buscar turnos" tarea="J3" /> },
      { path: '/cuidador/agenda', element: <Pendiente titulo="Agenda" tarea="J3" /> },
      { path: '/cuidador/en-curso', element: <Pendiente titulo="Turno en curso" tarea="J4" /> },
      { path: '/cuidador/ganancias', element: <Pendiente titulo="Ganancias" tarea="J4" /> },
      { path: '/cuidador/certificaciones', element: <Pendiente titulo="Certificaciones" tarea="J4" /> },

      { path: '/agencia/panel', element: <Pendiente titulo="Panel" tarea="J5" /> },
      { path: '/agencia/pendientes', element: <Pendiente titulo="Pendientes" tarea="J5" /> },
      { path: '/agencia/en-vivo', element: <Pendiente titulo="En vivo" tarea="J5" /> },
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
