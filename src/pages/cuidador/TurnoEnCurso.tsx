import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Estado, Input, Note, PageHeader, StateBadge, Textarea } from '../../components/ui'
import { EscanerQr } from '../../components/EscanerQr'
import { useSesion } from '../../context/SesionContext'
import { distanciaMetros, type Coordenadas } from '../../lib/geo'
import { ubicacionActual } from '../../lib/ubicacion'
import { consultarTurnoCuidador, consultarTurnosCuidador, esIdTurno, type TurnoCuidadorApi } from '../../servicios/turnosCuidador'
import { cerrarTurno, confirmarLlegada, MAX_NOTA, mensajeVerificacion, RADIO_METROS, VENTANA_MINUTOS } from '../../servicios/turnoEnCurso'
import { exigirSesionVigente } from '../../servicios/api'

type Fase = 'entrada' | 'salida'

function coordenadas(latitud: string, longitud: string): Coordenadas | null {
  const lat = Number(latitud)
  const lng = Number(longitud)
  return latitud.trim() && longitud.trim() && Number.isFinite(lat) && Number.isFinite(lng)
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}

export function TurnoEnCurso() {
  const { sesion } = useSesion()
  const [params, setParams] = useSearchParams()
  const usuario = sesion!.usuario.id
  const turnos = useQuery({ queryKey: ['turnos-cuidador', usuario], queryFn: ({ signal }) => consultarTurnosCuidador(signal) })
  const activos = (turnos.data ?? []).filter(t => ['CLAIMED', 'IN_PROGRESS'].includes(t.ESTADO))
  const id = params.get('turno') ?? activos[0]?.ID_TURNO ?? ''
  const [consulta, setConsulta] = useState(id)
  const vigente = useQuery({
    queryKey: ['turno-cuidador', usuario, id],
    enabled: esIdTurno(id),
    queryFn: ({ signal }) => consultarTurnoCuidador(id, signal),
  })

  return (
    <>
      <PageHeader title="Turno en curso" />
      <Card>
        {turnos.isError && <p role="alert">{turnos.error.message}</p>}
        {activos.length > 0 && <label>Turnos asignados <select
          value={activos.some(t => t.ID_TURNO === id) ? id : ''}
          onChange={e => { setConsulta(e.target.value); setParams({ turno: e.target.value }) }}
        >
          <option value="" disabled>Elige un turno</option>
          {activos.map(t => <option key={t.ID_TURNO} value={t.ID_TURNO}>{t.TITULO} · {t.ID_TURNO}</option>)}
        </select></label>}
        <form onSubmit={e => { e.preventDefault(); if (esIdTurno(consulta.trim())) setParams({ turno: consulta.trim() }) }}>
          <p className="sub">Puedes abrir un turno por el ID que devolvió el reclamo si no aparece en el selector.</p>
          <div className="row">
            <Input etiqueta="ID del turno" placeholder="UUID del turno" value={consulta} onChange={e => setConsulta(e.target.value)} />
            <Button type="submit" disabled={!esIdTurno(consulta.trim())}>Abrir turno</Button>
          </div>
        </form>
      </Card>
      {esIdTurno(id) && vigente.isPending && <Estado tipo="cargando" />}
      {vigente.isError && <Estado tipo="error" detalle={vigente.error.message} />}
      {vigente.data && <VerificarTurno key={id} id={id} guardado={vigente.data} usuario={usuario} />}
      {!esIdTurno(id) && <Estado tipo="vacio" titulo="Selecciona un turno para registrar la visita" />}
    </>
  )
}

function VerificarTurno({ id, guardado, usuario }: { id: string; guardado: TurnoCuidadorApi; usuario: string }) {
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const [confirmado, setConfirmado] = useState(guardado)
  const fase: Fase = confirmado.ESTADO === 'IN_PROGRESS' ? 'salida' : 'entrada'
  const [qr, setQr] = useState('')
  const [nota, setNota] = useState('')
  const [escaner, setEscaner] = useState(false)
  const [gps, setGps] = useState<Coordenadas | null>(null)
  const [ahora, setAhora] = useState(Date.now)
  const [resultado, setResultado] = useState<{ registroId: string; trabajoId: string } | null>(null)
  const domicilio = coordenadas(String(confirmado.LATITUD), String(confirmado.LONGITUD))
  const fecha = confirmado.FECHA_HORA_INICIO
  const esperaGps = useMutation({
    mutationFn: ubicacionActual,
    onSuccess: setGps,
    onError: () => setGps(null),
  })
  const verificar = useMutation({
    mutationFn: async () => {
      if (!domicilio) throw new Error('Completa las coordenadas del domicilio.')
      const posicion = await ubicacionActual()
      exigirSesionVigente(sesion)
      setGps(posicion)
      const distancia = distanciaMetros(posicion, domicilio)
      const datos = { id, ubicacion: posicion, distancia, qrToken: qr }
      if (fase === 'entrada') {
        const minutos = (Date.now() - Date.parse(fecha)) / 60_000
        return { turno: await confirmarLlegada({ ...datos, minutos }) }
      }
      return cerrarTurno({ ...datos, nota })
    },
    onSuccess: respuesta => {
      setConfirmado(respuesta.turno)
      setQr('')
      if ('registroId' in respuesta && respuesta.registroId) {
        setResultado({ registroId: respuesta.registroId, trabajoId: respuesta.trabajoId })
      }
      void cliente.invalidateQueries({ queryKey: ['agenda-cuidador', usuario] })
      void cliente.invalidateQueries({ queryKey: ['turnos-cuidador', usuario] })
      void cliente.invalidateQueries({ queryKey: ['turno-cuidador', usuario, id] })
    },
  })

  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(reloj)
  }, [])

  const distancia = gps && domicilio ? distanciaMetros(gps, domicilio) : null
  const minutos = (ahora - Date.parse(fecha)) / 60_000
  const impedimento = !domicilio ? 'Indica las coordenadas del domicilio.'
    : fase === 'entrada' && !Number.isFinite(minutos) ? 'Indica la hora de inicio del turno.'
    : fase === 'entrada' && Math.abs(minutos) > VENTANA_MINUTOS ? 'Registra la llegada dentro de los 15 minutos antes o después del inicio.'
    : distancia === null ? 'Activa el GPS para comprobar tu ubicación.'
    : distancia > RADIO_METROS ? `Estás a ${Math.round(distancia)} m. El límite es 100 m.`
    : !qr.trim() ? `Escanea o pega el QR de ${fase}.`
    : fase === 'salida' && !nota.trim() ? 'Escribe la nota de cuidado.' : ''
  const terminado = !['CLAIMED', 'IN_PROGRESS'].includes(confirmado.ESTADO)

  return (
    <>
      <Card hi style={{ marginTop: 16 }}>
        <div className="row between"><b>{confirmado.TITULO}</b><StateBadge estado={confirmado.ESTADO} /></div>
        {confirmado.DIRECCION && <p className="sub">{confirmado.DIRECCION}</p>}
        {resultado && (
          <Note tone="ok">
            <div>Visita cerrada. La tarea de IA quedó en cola.</div>
            <div>ID del registro <code>{resultado.registroId}</code></div>
            <div>ID del trabajo de IA <code>{resultado.trabajoId}</code></div>
          </Note>
        )}
        {!terminado && <>
          <div className="row" style={{ margin: '12px 0' }}>
            <Button icon="pin" cargando={esperaGps.isPending} disabled={esperaGps.isPending || verificar.isPending} onClick={() => esperaGps.mutate()}>Obtener ubicación GPS</Button>
            {distancia !== null && <span>{Math.round(distancia)} m del domicilio</span>}
          </div>
          {esperaGps.error && <p role="alert">{esperaGps.error.message}</p>}
          <div className="row">
            <Button icon="qr" disabled={verificar.isPending} onClick={() => setEscaner(true)}>Escanear QR de {fase}</Button>
            <Input etiqueta={`Token QR de ${fase}`} placeholder="Pega el token del QR" value={qr} maxLength={512}
              disabled={verificar.isPending} onChange={e => { setQr(e.target.value); verificar.reset() }} />
          </div>
          {fase === 'salida' && <label>Nota de cuidado
            <Textarea etiqueta="Nota de cuidado" rows={4} value={nota} maxLength={MAX_NOTA} disabled={verificar.isPending} onChange={e => setNota(e.target.value)} />
          </label>}
          {impedimento && <p className="sub" role="status">{impedimento}</p>}
          {verificar.error && <p role="alert">{mensajeVerificacion(verificar.error)}</p>}
          <Button variante="pri" cargando={verificar.isPending} disabled={Boolean(impedimento) || verificar.isPending}
            onClick={() => verificar.mutate()}>{fase === 'entrada' ? 'Confirmar llegada' : 'Cerrar turno'}</Button>
        </>}
      </Card>
      <EscanerQr abierto={escaner} titulo={`Escanear QR de ${fase}`} onCerrar={() => setEscaner(false)} onEscaneado={token => {
        setQr(token)
        verificar.reset()
        setEscaner(false)
      }} />
    </>
  )
}
