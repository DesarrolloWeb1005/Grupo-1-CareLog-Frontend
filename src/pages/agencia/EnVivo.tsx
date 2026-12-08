import { useEffect, useMemo, useState } from 'react'
import { Bar, Button, Chip, Estado, IGrid, Meta, PageHeader, StateBadge, Icon } from '../../components/ui'
import { listarEnVivo } from '../../servicios/agencia'
import { useAsync } from '../../lib/useAsync'
import type { EstadoTurno } from '../../lib/estados'

const FILTROS: ['all' | EstadoTurno, string][] = [['all', 'Todos'], ['IN_PROGRESS', 'En curso'], ['CLAIMED', 'Asignado'], ['PUBLISHED', 'Sin cuidador']]
const colorRiesgo = (r: number) => (r > 75 ? 'var(--danger)' : r > 50 ? 'var(--warn)' : 'var(--acc)')
const textoRiesgo = (r: number) => (r > 75 ? 'var(--danger-text)' : r > 50 ? 'var(--warn-text)' : 'var(--text-2)')

/** Turnos del día con su riesgo, ordenados de mayor a menor. Se refresca cada 30 s. */
export function EnVivo() {
  const { datos, cargando, error, recargar } = useAsync(listarEnVivo)
  const [filtro, setFiltro] = useState<'all' | EstadoTurno>('all')

  useEffect(() => {
    const t = window.setInterval(recargar, 30000)
    return () => window.clearInterval(t)
  }, [recargar])

  const visibles = useMemo(
    () => (datos ?? []).filter((t) => filtro === 'all' || t.estado === filtro).sort((a, b) => b.riesgo - a.riesgo),
    [datos, filtro],
  )

  return (
    <>
      <PageHeader title="En vivo" actions={<div className="chips">{FILTROS.map(([k, l]) => <Chip key={k} activo={filtro === k} onClick={() => setFiltro(k)}>{l}</Chip>)}</div>} />
      {!datos && cargando ? <Estado tipo="cargando" /> : error && !datos ? (
        <Estado tipo="error" detalle={error} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />
      ) : visibles.length === 0 ? (
        <Estado tipo="vacio" titulo="No hay turnos con ese filtro" />
      ) : (
        <IGrid min={270}>
          {visibles.map((t) => (
            <div key={t.id} className="icard col">
              <span className="row" style={{ width: '100%' }}>
                <span className="ti ok"><Icon name={t.icono} size="l" /></span>
                <span className="grow"><b>{t.paciente}</b><span className="sub" style={{ display: 'block' }}>{t.id}</span></span>
                <StateBadge estado={t.estado} />
              </span>
              <span className="meta" style={{ margin: 0 }}><Meta icon="clock">{t.hora}</Meta><Meta icon="user">{t.cuidador}</Meta></span>
              <span className="row" style={{ width: '100%', gap: 8 }}>
                <span className="sub">Riesgo</span>
                <span className="grow"><Bar value={t.riesgo} color={colorRiesgo(t.riesgo)} /></span>
                <b style={{ fontSize: '.8125rem', color: textoRiesgo(t.riesgo) }}>{t.riesgo}</b>
              </span>
            </div>
          ))}
        </IGrid>
      )}
    </>
  )
}
