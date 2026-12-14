import { useState } from 'react'
import { Bar, Button, Chip, Estado, IGrid, Meta, PageHeader, StateBadge, Icon } from '../../components/ui'
import { listarTurnosApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { colorRiesgo, textoRiesgo } from '../../lib/riesgo'
import { fechas, iconoDeTurno } from '../../lib/fechas'
import type { EstadoTurno } from '../../lib/estados'

const FILTROS: ['all' | EstadoTurno, string][] = [['all', 'Todos'], ['IN_PROGRESS', 'En curso'], ['CLAIMED', 'Asignado'], ['PUBLISHED', 'Sin cuidador'], ['COMPLETED', 'Completado']]

/** Todos los turnos, con o sin cuidador, los de mayor riesgo primero. Se refresca cada 30 s. */
export function EnVivo() {
  const consulta = useConsulta('agencia-turnos', listarTurnosApi, 30_000)
  const [filtro, setFiltro] = useState<'all' | EstadoTurno>('all')
  const visibles = (consulta.data ?? [])
    .filter(t => filtro === 'all' || t.ESTADO === filtro)
    .sort((a, b) => (b.RIESGO ?? -1) - (a.RIESGO ?? -1))

  return (
    <>
      <PageHeader title="En vivo" actions={<div className="chips">{FILTROS.map(([k, l]) => <Chip key={k} activo={filtro === k} onClick={() => setFiltro(k)}>{l}</Chip>)}</div>} />
      {consulta.isPending ? <Estado tipo="cargando" /> : consulta.error ? (
        <Estado tipo="error" detalle={consulta.error.message} accion={<Button sm icon="refresh" onClick={() => void consulta.refetch()}>Reintentar</Button>} />
      ) : visibles.length === 0 ? (
        <Estado tipo="vacio" titulo="No hay turnos con ese filtro" />
      ) : (
        <IGrid min={270}>
          {visibles.map(t => (
            <div key={t.ID_TURNO} className="icard col">
              <span className="row" style={{ width: '100%' }}>
                <span className="ti ok"><Icon name={iconoDeTurno(t.TITULO)} size="l" /></span>
                <span className="grow"><b>{t.PACIENTE}</b><span className="sub" style={{ display: 'block' }}>{t.TITULO}</span></span>
                <StateBadge estado={t.ESTADO} />
              </span>
              <span className="meta" style={{ margin: 0 }}><Meta icon="clock">{fechas.completa(t.FECHA_HORA_INICIO)}</Meta><Meta icon="user">{t.CUIDADOR ?? 'Sin cuidador'}</Meta></span>
              {t.RIESGO !== null && <span className="row" style={{ width: '100%', gap: 8 }}>
                <span className="sub">Riesgo</span>
                <span className="grow"><Bar value={t.RIESGO} color={colorRiesgo(t.RIESGO)} /></span>
                <b style={{ fontSize: '.8125rem', color: textoRiesgo(t.RIESGO) }}>{t.RIESGO}</b>
              </span>}
            </div>
          ))}
        </IGrid>
      )}
    </>
  )
}
