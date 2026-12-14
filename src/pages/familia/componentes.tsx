import { useNavigate } from 'react-router'
import { DateBox, Icon, Meta, StateBadge } from '../../components/ui'
import { dinero, calcularPago } from '../../lib/pagos'
import { CATEGORIAS } from '../../config/cuidados'
import type { Turno } from '../../mocks/turnos'

/** Fila de categorías de cuidado (Adulto mayor, Enfermería…). */
export function Categorias({ valor, onElegir, pequeno }: { valor?: string; onElegir: (c: string) => void; pequeno?: boolean }) {
  return (
    <div className={`cats ${pequeno ? 'sm' : ''}`}>
      {CATEGORIAS.map(([etiqueta, icono]) => (
        <button key={etiqueta} type="button" className="cat" aria-pressed={valor === etiqueta} onClick={() => onElegir(etiqueta)}>
          <span className="ico">
            <Icon name={icono} size={pequeno ? 'l' : 'xl'} />
          </span>
          {etiqueta}
        </button>
      ))}
    </div>
  )
}

export function TarjetaTurno({ turno }: { turno: Turno }) {
  const navegar = useNavigate()
  return (
    <button type="button" className="icard col" onClick={() => navegar(`/familia/turnos/${turno.id}`)}>
      <span className="row" style={{ width: '100%' }}>
        <DateBox dia={turno.diaSemana} numero={turno.dia} mes={turno.mes} />
        <span className="grow">
          <b>{turno.tipo}</b>
        </span>
        <b>{dinero(calcularPago(turno).bruto)}</b>
      </span>
      <span className="row between" style={{ width: '100%' }}>
        <span className="meta" style={{ margin: 0 }}>
          <Meta icon="clock">{turno.inicio}–{turno.fin}</Meta>
        </span>
        <StateBadge estado={turno.estado} />
      </span>
    </button>
  )
}
