import { useCallback, useEffect, useRef, useState } from 'react'

interface Reconocimiento {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}
type Constructor = new () => Reconocimiento

/** Dictado por voz con la Web Speech API (donde el navegador la soporte). */
export function useDictado(alTexto: (texto: string) => void) {
  const [grabando, setGrabando] = useState(false)
  const ref = useRef<Reconocimiento | null>(null)
  const w = window as unknown as { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor }
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  const soportado = !!Ctor

  const detener = useCallback(() => {
    ref.current?.stop()
    setGrabando(false)
  }, [])

  const iniciar = useCallback(() => {
    if (!Ctor) return
    const r = new Ctor()
    r.lang = 'es-ES'
    r.continuous = true
    r.interimResults = false
    r.onresult = (e) => {
      let texto = ''
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) texto += e.results[i][0].transcript
      if (texto) alTexto(texto.trim())
    }
    r.onend = () => setGrabando(false)
    r.onerror = () => setGrabando(false)
    ref.current = r
    r.start()
    setGrabando(true)
  }, [Ctor, alTexto])

  useEffect(() => () => ref.current?.stop(), [])

  return { grabando, soportado, iniciar, detener }
}
