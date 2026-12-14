import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Estado, Input, Note, PageHeader, StateBadge, Textarea } from '../../components/ui'
import { EscanerQr } from '../../components/EscanerQr'
import { ModalIncidente } from '../../components/ModalIncidente'
import { marcarTarea } from '../../servicios/operaciones'
import { useSesion } from '../../context/SesionContext'
import { distanciaMetros, type Coordenadas } from '../../lib/geo'
import { ubicacionActual } from '../../lib/ubicacion'
import type { TurnoCuidadorApi } from '../../servicios/turnosCuidador'
import { listarTurnosApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { cerrarTurno, confirmarLlegada, MAX_NOTA, mensajeVerificacion, RADIO_METROS, VENTANA_MINUTOS } from '../../servicios/turnoEnCurso'
import { exigirSesionVigente } from '../../servicios/api'

type Fase = 'entrada' | 'salida'

export function TurnoEnCurso() {
  const { sesion } = useSesion()
  const [params, setParams] = useSearchParams()
  const turnos = useConsulta('turnos-cuidador', listarTurnosApi)

  if (turnos.isPending) return <Estado tipo="cargando" />
  if (turnos.error) return <Estado tipo="error" detalle={turnos.error.message} />
  const activos = turnos.data.filter(t => ['CLAIMED', 'IN_PROGRESS'].includes(t.ESTADO))
  const id = params.get('turno') ?? activos.find(t => t.ESTADO === 'IN_PROGRESS')?.ID_TURNO ?? activos[0]?.ID_TURNO ?? ''
  const elegido = turnos.data.find(t => t.ID_TURNO === id)

  return (
    <>
      <PageHeader title="Turno en curso" />
      {activos.length > 1 && <Card><label>Turno <select value={id} onChange={e => setParams({ turno: e.target.value })}>
        {activos.map(t => <option key={t.ID_TURNO} value={t.ID_TURNO}>{t.TITULO} · {t.PACIENTE}</option>)}
      </select></label></Card>}
      {elegido
        ? <>
          <VerificarTurno key={id} id={id} guardado={elegido} usuario={sesion!.usuario.id} />
          <Tareas turno={elegido} onCambio={() => void turnos.refetch()} />
        </>
        : <Estado tipo="vacio" titulo="No tienes un turno por registrar" detalle="Toma un turno en Buscar turnos." />}
    </>
  )
}

function VerificarTurno({ id, guardado, usuario }: { id: string; guardado: TurnoCuidadorApi; usuario: string }) {
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const [confirmado, setConfirmado] = useState(guardado)
  const [fase, setFase] = useState<Fase>(guardado?.ESTADO === 'IN_PROGRESS' ? 'salida' : 'entrada')
  const [qr, setQr] = useState('')
  const [nota, setNota] = useState('')
  const [escaner, setEscaner] = useState(false)
  const [gps, setGps] = useState<Coordenadas | null>(null)
  const [ahora, setAhora] = useState(Date.now)
  const [incidente, setIncidente] = useState(false)
  const [resultado, setResultado] = useState<{ registroId: string; trabajoId: string } | null>(null)
  const domicilio: Coordenadas = { lat: Number(confirmado.LATITUD), lng: Number(confirmado.LONGITUD) }
  const fecha = confirmado.FECHA_HORA_INICIO
  const esperaGps = useMutation({
    mutationFn: ubicacionActual,
    onSuccess: setGps,
    onError: () => setGps(null),
  })
  const verificar = useMutation({
    mutationFn: async () => {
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
      } else setFase('salida')
      void cliente.invalidateQueries({ queryKey: ['turnos-cuidador', usuario] })
    },
  })

  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(reloj)
  }, [])

  const distancia = gps ? distanciaMetros(gps, domicilio) : null
  const minutos = (ahora - Date.parse(fecha)) / 60_000
  const impedimento = fase === 'entrada' && Math.abs(minutos) > VENTANA_MINUTOS ? 'Registra la llegada dentro de los 15 minutos antes o después del inicio.'
    : distancia === null ? 'Activa el GPS para comprobar tu ubicación.'
    : distancia > RADIO_METROS ? `Estás a ${Math.round(distancia)} m. El límite es 100 m.`
    : !qr.trim() ? `Escanea o pega el QR de ${fase}.`
    : fase === 'salida' && !nota.trim() ? 'Escribe la nota de cuidado.' : ''
  const terminado = !['CLAIMED', 'IN_PROGRESS'].includes(confirmado.ESTADO)

  return (
    <>
      <Card hi style={{ marginTop: 16 }}>
        <div className="row between"><b>{confirmado.TITULO} · {confirmado.PACIENTE}</b><StateBadge estado={confirmado.ESTADO} /></div>
        <p className="sub">{confirmado.DIRECCION}</p>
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
          {confirmado.ESTADO === 'IN_PROGRESS' && <Button variante="ghost" icon="alert" onClick={() => setIncidente(true)}>Reportar incidente</Button>}
        </>}
      </Card>
      {incidente && <ModalIncidente turnoId={id} turno={`${confirmado.TITULO} · ${confirmado.PACIENTE}`} onCerrar={() => setIncidente(false)} />}
      <EscanerQr abierto={escaner} titulo={`Escanear QR de ${fase}`} onCerrar={() => setEscaner(false)} onEscaneado={token => {
        setQr(token)
        verificar.reset()
        setEscaner(false)
      }} />
    </>
  )
}

/** Lista de tareas: se ve siempre y se marca mientras el turno está en curso. */
function Tareas({ turno, onCambio }: { turno: TurnoCuidadorApi; onCambio: () => void }) {
  const enCurso = turno.ESTADO === 'IN_PROGRESS'
  const marcar = useMutation({
    mutationFn: (t: { id: string; hecha: boolean }) => marcarTarea(turno.ID_TURNO, t.id, t.hecha),
    onSuccess: onCambio,
  })
  const faltan = turno.TAREAS.filter(t => t.OBLIGATORIA && !t.COMPLETADA).length
  if (!turno.TAREAS.length) return null

  return (
    <Card style={{ marginTop: 16 }}>
      <b>Tareas del turno</b>
      <p className="sub">{!enCurso ? 'Podrás marcarlas después de registrar tu llegada.' : faltan ? `Faltan ${faltan} obligatorias.` : 'Obligatorias completas.'}</p>
      {turno.TAREAS.map(t => (
        <label key={t.ID_TAREA} className="irow">
          <span className="grow">
            <input type="checkbox" checked={t.COMPLETADA} disabled={!enCurso || marcar.isPending}
              onChange={e => marcar.mutate({ id: t.ID_TAREA, hecha: e.target.checked })} /> {t.DESCRIPCION}
          </span>
          <span className="sub">{t.OBLIGATORIA ? 'Obligatoria' : 'Opcional'}</span>
        </label>
      ))}
      {marcar.error && <p role="alert">{marcar.error.message}</p>}
    </Card>
  )
}
