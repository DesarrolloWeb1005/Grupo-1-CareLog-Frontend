import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface TemaValor {
  oscuro: boolean
  alternar: () => void
}
const TemaContext = createContext<TemaValor>({ oscuro: false, alternar: () => {} })
export const useTema = () => useContext(TemaContext)

const CLAVE = 'carelog.tema'

export function TemaProvider({ children }: { children: ReactNode }) {
  const [oscuro, setOscuro] = useState(() => localStorage.getItem(CLAVE) === 'oscuro')

  useEffect(() => {
    document.documentElement.dataset.theme = oscuro ? 'dark' : 'light'
    localStorage.setItem(CLAVE, oscuro ? 'oscuro' : 'claro')
  }, [oscuro])

  return <TemaContext.Provider value={{ oscuro, alternar: () => setOscuro((v) => !v) }}>{children}</TemaContext.Provider>
}
