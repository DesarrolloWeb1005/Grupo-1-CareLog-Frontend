import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocation } from 'react-router'
import { Button, Card, Estado, Flag, Input, Note, PageHeader, Section, Tabs, Textarea, useToast } from '../../components/ui'
import { listarDisputas, listarRegistros, listarTurnosApi, type DisputaApi, type RegistroApi } from '../../servicios/consultas'
import { resolverDisputa, revisarRegistro, type Revision } from '../../servicios/pendientesApi'
import { useConsulta } from '../../lib/useConsulta'
import { listarIncidentes, pedirAclaracion, TIPOS_INCIDENTE } from '../../servicios/operaciones'
import { calcularReparto } from '../../lib/repartos'
import { dinero } from '../../lib/pagos'
import { fechas } from '../../lib/fechas'

type Filtro = 'all' | 'audit' | 'disp' | 'risk' | 'inc'

/** Bandeja de la agencia: registros por revisar, disputas abiertas y turnos en riesgo. */
export function Pendientes() {
  const inicial = (useLocation().state as { filtro?: Filtro } | null)?.filtro ?? 'all'
  const [filtro, setFiltro] = useState<Filtro>(inicial)
  const registros = useConsulta('agencia-registros', listarRegistros, 30_000)
  const disputas = useConsulta('agencia-disputas', listarDisputas, 30_000)
  const turnos = useConsulta('agencia-turnos', listarTurnosApi, 30_000)
  const incidentes = useConsulta('agencia-incidentes', listarIncidentes, 30_000)

  if (registros.isPending || disputas.isPending || turnos.isPending || incidentes.isPending) return <Estado tipo="cargando" />
  const error = registros.error ?? disputas.error ?? turnos.error ?? incidentes.error
  if (error) return <Estado tipo="error" detalle={error.message} accion={<Button sm icon="refresh" onClick={() => { void registros.refetch(); void disputas.refetch(); void turnos.refetch(); void incidentes.refetch() }}>Reintentar</Button>} />

  const riesgos = (turnos.data ?? []).filter(t => (t.RIESGO ?? 0) > 75 && ['PUBLISHED', 'CLAIMED'].includes(t.ESTADO))
  const ver = (tipo: Filtro) => filtro === 'all' || filtro === tipo
  const total = (ver('audit') ? registros.data!.length : 0) + (ver('disp') ? disputas.data!.length : 0) + (ver('risk') ? riesgos.length : 0) + (ver('inc') ? incidentes.data!.length : 0)

  return (
    <>
      <PageHeader title="Pendientes" />
      <Tabs valor={filtro} onChange={setFiltro} opciones={[
        { valor: 'all', etiqueta: 'Bandeja', icon: 'inbox' },
        { valor: 'audit', etiqueta: 'Auditorías', icon: 'shield' },
        { valor: 'disp', etiqueta: 'Disputas', icon: 'scale' },
        { valor: 'risk', etiqueta: 'Riesgo', icon: 'alert' },
        { valor: 'inc', etiqueta: 'Incidentes', icon: 'bolt' },
      ]} />
      {total === 0 && <Estado tipo="vacio" titulo="La bandeja está al día" />}

      {ver('audit') && registros.data!.length > 0 && <Section title="Registros de cuidado" icon="shield">
        {registros.data!.map(r => <Registro key={r.ID_REGISTRO} registro={r} />)}
      </Section>}
      {ver('disp') && disputas.data!.length > 0 && <Section title="Disputas" icon="scale">
        {disputas.data!.map(d => <Disputa key={d.ID_DISPUTA} disputa={d} />)}
      </Section>}
      {ver('inc') && incidentes.data!.length > 0 && <Section title="Incidentes" icon="bolt">
        {incidentes.data!.map(i => (
          <Card key={i.ID_INCIDENTE}>
            <div className="row wrap"><b className="grow">{TIPOS_INCIDENTE.find(t => t[0] === i.TIPO)?.[2] ?? i.TIPO} · {i.TITULO}</b>
              <Flag tone={i.GRAVEDAD === 'ALTA' ? 'bad' : i.GRAVEDAD === 'MEDIA' ? 'warn' : 'neu'} icon="alert">Gravedad {i.GRAVEDAD.toLowerCase()}</Flag></div>
            <p className="sub">{i.CUIDADOR} · {fechas.completa(i.FECHA_HORA)}</p>
            <p>{i.NOTA}</p>
          </Card>
        ))}
      </Section>}
      {ver('risk') && riesgos.length > 0 && <Section title="Riesgo alto" icon="alert">
        {riesgos.map(t => (
          <Card key={t.ID_TURNO}>
            <div className="row wrap"><b className="grow">{t.TITULO} · {t.PACIENTE}</b><Flag tone="bad" icon="alert">Riesgo {t.RIESGO}</Flag></div>
            <p className="sub">{fechas.completa(t.FECHA_HORA_INICIO)} · {t.CUIDADOR ?? 'Sin cuidador'}</p>
          </Card>
        ))}
      </Section>}
    </>
  )
}

function useResolver(mensaje: string) {
  const toast = useToast()
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (ejecutar: () => Promise<unknown>) => ejecutar(),
    onSuccess: () => {
      toast(mensaje, 'check')
      for (const clave of ['agencia-registros', 'agencia-disputas', 'agencia-turnos', 'agencia-resumen']) {
        void cliente.invalidateQueries({ queryKey: [clave] })
      }
    },
  })
}

function Registro({ registro: r }: { registro: RegistroApi }) {
  const [motivo, setMotivo] = useState('')
  const accion = useResolver('Revisión guardada')
  const [pregunta, setPregunta] = useState('')
  const consulta = useResolver('Pregunta enviada')
  const revisar = (estado: Revision) => accion.mutate(() => revisarRegistro(r.ID_REGISTRO, estado, motivo.trim()))
  return (
    <Card>
      <div className="row wrap"><b className="grow">{r.TITULO} · {r.PACIENTE}</b><b>{dinero(r.MONTO_RETENIDO)}</b></div>
      <p className="sub">{r.CUIDADOR} · {fechas.completa(r.FECHA_ENVIO)}</p>
      <p>“{r.ENTRADA_CRUDA}”</p>
      <div className="chips">
        {r.ANOMALIAS.map(a => <Flag key={a.DESCRIPCION} tone="bad" icon="alert">{a.DESCRIPCION} · {a.SEVERIDAD}</Flag>)}
        {r.TAREAS_SIN_MARCAR.map(t => <Flag key={t} tone="warn" icon="list">Sin marcar: {t}</Flag>)}
        {r.MEDICAMENTOS.map(m => <Flag key={m} icon="pill">{m}</Flag>)}
      </div>
      {r.ACLARACIONES.map(a => (
        <Note key={a.ID_ACLARACION} icon="pen">{a.PREGUNTA} — <b>{a.RESPUESTA ?? 'sin respuesta todavía'}</b></Note>
      ))}
      <Textarea etiqueta="Pregunta para el cuidador" rows={2} maxLength={300} value={pregunta} onChange={e => setPregunta(e.target.value)} placeholder="Pedir una aclaración al cuidador" />
      {consulta.error && <p role="alert">{consulta.error.message}</p>}
      <Button sm icon="send" disabled={!pregunta.trim() || consulta.isPending}
        onClick={() => consulta.mutate(async () => { await pedirAclaracion(r.ID_REGISTRO, pregunta.trim()); setPregunta('') })}>Pedir aclaración</Button>
      {r.REVISABLE && !r.PROCESADO && <Note icon="clock">Esta nota no tiene análisis de la IA (está apagada o falló): léela y decide. Si apruebas y no hay disputas, el cobro se hace 24 h después del cierre.</Note>}
      {!r.REVISABLE ? <Note tone="warn" icon="clock">La IA todavía no procesa esta nota; aún no se puede revisar.</Note> : <>
        <Textarea etiqueta="Motivo de la decisión" rows={2} maxLength={120} value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Motivo de la decisión" />
        {accion.error && <p role="alert">{accion.error.message}</p>}
        <div className="iact">
          <Button variante="danger" icon="x" disabled={!motivo.trim() || accion.isPending} onClick={() => revisar('RECHAZADA')}>Rechazar</Button>
          <Button variante="pri" icon="check" disabled={!motivo.trim() || accion.isPending} onClick={() => revisar('APROBADA')}>Aprobar</Button>
        </div>
      </>}
    </Card>
  )
}

function Disputa({ disputa: d }: { disputa: DisputaApi }) {
  const [porcentaje, setPorcentaje] = useState('50')
  const [resolucion, setResolucion] = useState('')
  const accion = useResolver('Disputa cerrada')
  const valor = Number(porcentaje)
  const valido = porcentaje.trim() !== '' && valor >= 0 && valor <= 100
  const reparto = valido ? calcularReparto(d.MONTO_RETENIDO, valor) : null

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!reparto || !resolucion.trim() || accion.isPending) return
    accion.mutate(() => resolverDisputa(d.ID_DISPUTA, reparto.familia, reparto.brutoCuidador, resolucion.trim()))
  }

  return (
    <Card>
      <div className="row wrap"><b className="grow">{d.TITULO}</b><b>{dinero(d.MONTO_RETENIDO)} retenidos</b></div>
      <p className="sub">Abrió {d.ABIERTA_POR} · {fechas.completa(d.FECHA_APERTURA)} · {d.CLIENTE} / {d.CUIDADOR ?? 'sin cuidador'}</p>
      <p>{d.MOTIVO}</p>
      <form className="issue50-form" onSubmit={enviar}>
        <label>Porcentaje para el cuidador <Input etiqueta="Porcentaje para el cuidador" type="number" min={0} max={100} value={porcentaje} onChange={e => setPorcentaje(e.target.value)} /></label>
        {reparto && <p className="sub">Cliente {dinero(reparto.familia)} · Cuidador {dinero(reparto.brutoCuidador)} (menos 10 % de comisión)</p>}
        <Textarea etiqueta="Resolución" rows={2} maxLength={200} value={resolucion} onChange={e => setResolucion(e.target.value)} placeholder="Explica la resolución" />
        {accion.error && <p role="alert">{accion.error.message}</p>}
        <Button type="submit" variante="pri" icon="scale" cargando={accion.isPending} disabled={!reparto || !resolucion.trim() || accion.isPending}>Resolver</Button>
      </form>
    </Card>
  )
}
