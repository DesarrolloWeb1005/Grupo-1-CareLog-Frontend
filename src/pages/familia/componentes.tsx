import { useNavigate } from 'react-router'
import { Avatar, DateBox, Flag, Icon, Meta, StateBadge } from '../../components/ui'
import { dinero, calcularPago } from '../../lib/pagos'
import { CATEGORIAS, type Cuidador, type Turno } from '../../mocks/turnos'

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

export function TarjetaTurno({ turno, cuidador }: { turno: Turno; cuidador?: Cuidador | null }) {
  const navegar = useNavigate()
  return (
    <button type="button" className="icard col" onClick={() => navegar(`/familia/turnos/${turno.id}`)}>
      <span className="row" style={{ width: '100%' }}>
        <DateBox dia={turno.diaSemana} numero={turno.dia} mes={turno.mes} />
        <span className="grow">
          <b>{turno.tipo}</b>
          <span className="sub" style={{ display: 'block' }}>{turno.para}</span>
        </span>
        <b>{dinero(calcularPago(turno).bruto)}</b>
      </span>
      <span className="row between" style={{ width: '100%' }}>
        <span className="meta" style={{ margin: 0 }}>
          <Meta icon="clock">{turno.inicio}–{turno.fin}</Meta>
          {cuidador && <Meta icon="user">{cuidador.nombre.split(' ')[0]}</Meta>}
        </span>
        <StateBadge estado={turno.estado} />
      </span>
    </button>
  )
}

export function TarjetaCuidador({ cuidador, conCertificaciones }: { cuidador: Cuidador; conCertificaciones?: boolean }) {
  const navegar = useNavigate()
  return (
    <button type="button" className="icard col center" onClick={() => navegar(`/familia/cuidadores/${cuidador.id}`)}>
      <span style={{ margin: '0 auto' }}><Avatar iniciales={cuidador.iniciales} size={60} /></span>
      <span>
        <b style={{ display: 'block' }}>{cuidador.nombre}</b>
        <span className="sub">{cuidador.rol}</span>
      </span>
      <span className="meta" style={{ justifyContent: 'center', margin: 0 }}>
        <Meta icon="cal">{cuidador.turnos} turnos</Meta>
        <Meta icon="clock">{cuidador.puntualidad}</Meta>
      </span>
      {conCertificaciones && (
        <span className="chips" style={{ justifyContent: 'center' }}>
          {cuidador.certificaciones.map((c) => <Flag key={c} tone="ok" icon="check">{c}</Flag>)}
        </span>
      )}
    </button>
  )
}
