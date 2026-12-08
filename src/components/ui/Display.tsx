import type { CSSProperties, ReactNode } from 'react'
import { Icon } from './Icon'
import {
  ETIQUETA_ESTADO,
  FLUJO,
  ICONO_ESTADO,
  esCancelado,
  indiceEstado,
  type EstadoTurno,
} from '../../lib/estados'

export type Tono = 'ok' | 'warn' | 'bad' | 'neu'

/* ---------- Tarjetas ---------- */
interface CardProps {
  children: ReactNode
  hi?: boolean
  tint?: boolean
  hero?: boolean
  className?: string
  style?: CSSProperties
  onClick?: () => void
}
export function Card({ children, hi, tint, hero, className = '', style, onClick }: CardProps) {
  const cls = ['card', hi && 'hi', tint && 'tint', hero && 'hero', onClick && 'click', className]
    .filter(Boolean)
    .join(' ')
  return (
    <div className={cls} style={style} onClick={onClick}>
      {children}
    </div>
  )
}

export function CardTitle({ icon, children, right }: { icon?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <h3 className="ct">
      {icon && <Icon name={icon} />}
      {children}
      {right && <span className="r">{right}</span>}
    </h3>
  )
}

/* ---------- Indicadores ---------- */
interface TileProps {
  icon: string
  value: ReactNode
  label: string
  tone?: Tono
  onClick?: () => void
}
export function Tile({ icon, value, label, tone = 'ok', onClick }: TileProps) {
  const inner = (
    <>
      <span className={`ti ${tone}`}>
        <Icon name={icon} size="l" />
      </span>
      <b>{value}</b>
      <span className="l">{label}</span>
    </>
  )
  return onClick ? (
    <button type="button" className="tile" onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className="tile static">{inner}</div>
  )
}

export function Stats({ children, cols3 }: { children: ReactNode; cols3?: boolean }) {
  return <div className={`stats ${cols3 ? 'c3' : ''}`}>{children}</div>
}

/* ---------- Secciones y rejillas ---------- */
export function Section({
  title,
  icon,
  action,
  children,
}: {
  title: string
  icon?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="sec">
      <div className="sh">
        <h2>
          {icon && <Icon name={icon} />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function IGrid({ children, min = 260 }: { children: ReactNode; min?: number }) {
  return (
    <div className="igrid" style={{ '--min': `${min}px` } as CSSProperties}>
      {children}
    </div>
  )
}

/** Tarjeta de elemento (pendiente, cuidador, turno…). Si no recibe `onClick` queda deshabilitada. */
export function IconCard({
  icon,
  tone = 'ok',
  title,
  sub,
  onClick,
  right,
}: {
  icon: string
  tone?: Tono
  title: string
  sub?: string
  onClick?: () => void
  right?: ReactNode
}) {
  return (
    <button type="button" className="icard" onClick={onClick} disabled={!onClick}>
      <span className={`ti ${tone}`}>
        <Icon name={icon} size="l" />
      </span>
      <span className="grow">
        <b>{title}</b>
        {sub && (
          <span className="sub" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      {right ?? (onClick ? <Icon name="chev" size="s" /> : null)}
    </button>
  )
}

/* ---------- Estado, etiquetas, datos ---------- */
export function Flag({ tone = 'neu', icon, children }: { tone?: Tono; icon?: string; children: ReactNode }) {
  return (
    <span className={`flag ${tone}`}>
      {icon && <Icon name={icon} />}
      {children}
    </span>
  )
}

/** Dato corto con icono (hora, lugar…). */
export function Meta({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <span className="mc">
      <Icon name={icon} size="s" />
      {children}
    </span>
  )
}

export function StateBadge({ estado }: { estado: EstadoTurno }) {
  const idx = indiceEstado(estado)
  const cls = estado === 'SETTLED' ? 'ok' : estado === 'CANCELLED_WITH_PENALTY' ? 'pen' : ''
  return (
    <span className={`state ${cls}`}>
      <span className="pips">
        {FLUJO.map((f, i) => (
          <i key={f} className={`${i <= idx ? 'f' : ''}${estado === 'IN_PROGRESS' && i === idx ? ' live' : ''}`} />
        ))}
      </span>
      {ETIQUETA_ESTADO[estado]}
    </span>
  )
}

/** Línea de tiempo del turno. `horas` muestra la hora bajo cada paso ya recorrido. */
export function Steps({ estado, horas = {} }: { estado: EstadoTurno; horas?: Partial<Record<string, string>> }) {
  const cancelado = esCancelado(estado)
  const corte = estado === 'CANCELLED_NO_FEE' ? 1 : 2
  const idx = FLUJO.indexOf(estado as (typeof FLUJO)[number])
  return (
    <div className="steps">
      {FLUJO.map((f, i) => {
        const c = cancelado ? (i < corte ? 'done' : i === corte ? 'cut' : '') : i < idx ? 'done' : i === idx ? 'cur' : ''
        return (
          <div key={f} className={`s ${c}`}>
            <span className="c">
              <Icon name={c === 'cut' ? 'x' : ICONO_ESTADO[f]} />
            </span>
            <b>{c === 'cut' ? 'Cancelado' : ETIQUETA_ESTADO[f]}</b>
            <span className="sub">{(c === 'done' || c === 'cur') && horas[f] ? horas[f] : ''}</span>
          </div>
        )
      })}
    </div>
  )
}

export function Note({
  tone,
  icon,
  children,
}: {
  tone?: 'warn' | 'bad' | 'ok'
  icon?: string
  children: ReactNode
}) {
  return (
    <div className={`note ${tone ?? ''}`}>
      {icon && <Icon name={icon} size="s" />}
      <div className="grow">{children}</div>
    </div>
  )
}

export function Bar({ value, color = 'var(--acc)' }: { value: number; color?: string }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  )
}

export function Avatar({ iniciales, size = 44 }: { iniciales: string; size?: number }) {
  return (
    <span className="av" style={{ width: size, height: size, fontSize: size > 50 ? '1.15rem' : '.8rem' }}>
      {iniciales}
    </span>
  )
}

export function DateBox({ dia, numero, mes }: { dia: string; numero: string; mes: string }) {
  return (
    <span className="datebox">
      <span>{dia}</span>
      <b>{numero}</b>
      <span>{mes}</span>
    </span>
  )
}

/** Encabezado de pantalla: título + acciones. */
export function PageHeader({ title, actions }: { title: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ph">
      <h1>{title}</h1>
      <div className="row">{actions}</div>
    </div>
  )
}

/** Estados de carga / vacío / error uniformes. */
export function Estado({
  tipo,
  titulo,
  detalle,
  accion,
}: {
  tipo: 'vacio' | 'error' | 'cargando'
  titulo?: string
  detalle?: string
  accion?: ReactNode
}) {
  const icono = tipo === 'error' ? 'alert' : tipo === 'cargando' ? 'clock' : 'inbox'
  const tono = tipo === 'error' ? 'bad' : 'neu'
  const textoPorDefecto =
    tipo === 'error' ? 'Algo salió mal' : tipo === 'cargando' ? 'Cargando…' : 'Nada por aquí todavía'
  return (
    <Card style={{ textAlign: 'center', padding: 36 }}>
      <span className={`ti ${tono}`} style={{ display: 'inline-grid' }}>
        {tipo === 'cargando' ? <span className="spin" /> : <Icon name={icono} size="xl" />}
      </span>
      <b style={{ display: 'block', marginTop: 10 }}>{titulo ?? textoPorDefecto}</b>
      {detalle && <div className="sub">{detalle}</div>}
      {accion && <div style={{ marginTop: 14 }}>{accion}</div>}
    </Card>
  )
}
