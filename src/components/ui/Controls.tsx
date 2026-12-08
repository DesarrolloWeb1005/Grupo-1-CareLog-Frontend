import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Icon } from './Icon'

/* ---------- Botón ---------- */
type Variante = 'pri' | 'acc' | 'danger' | 'ghost' | 'dsolid'
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  sm?: boolean
  block?: boolean
  icon?: string
  cargando?: boolean
}
export function Button({ variante, sm, block, icon, cargando, children, className = '', ...rest }: ButtonProps) {
  const cls = ['btn', variante, sm && 'sm', block && 'block', className].filter(Boolean).join(' ')
  return (
    <button type="button" className={cls} disabled={rest.disabled || cargando} {...rest}>
      {cargando ? <span className="spin" /> : icon ? <Icon name={icon} size="s" /> : null}
      {children}
    </button>
  )
}

/* ---------- Chips ---------- */
export function Chip({
  activo,
  onClick,
  icon,
  children,
}: {
  activo: boolean
  onClick: () => void
  icon?: string
  children: ReactNode
}) {
  return (
    <button type="button" className="chip" aria-pressed={activo} onClick={onClick}>
      {icon && <Icon name={icon} size="s" />}
      {children}
    </button>
  )
}

export function Chips<T extends string>({
  opciones,
  valor,
  onChange,
}: {
  opciones: { valor: T; etiqueta: string; icon?: string }[]
  valor: T
  onChange: (v: T) => void
}) {
  return (
    <div className="chips" role="group">
      {opciones.map((o) => (
        <Chip key={o.valor} activo={valor === o.valor} icon={o.icon} onClick={() => onChange(o.valor)}>
          {o.etiqueta}
        </Chip>
      ))}
    </div>
  )
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({
  opciones,
  valor,
  onChange,
}: {
  opciones: { valor: T; etiqueta: string; icon?: string }[]
  valor: T
  onChange: (v: T) => void
}) {
  return (
    <div className="tabs" role="tablist">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="tab"
          aria-selected={valor === o.valor}
          aria-pressed={valor === o.valor}
          onClick={() => onChange(o.valor)}
        >
          {o.icon && <Icon name={o.icon} size="s" />}
          {o.etiqueta}
        </button>
      ))}
    </div>
  )
}

/* ---------- Switch y stepper numérico ---------- */
export function Switch({ activo, onChange, etiqueta }: { activo: boolean; onChange: (v: boolean) => void; etiqueta: string }) {
  return (
    <button
      type="button"
      className="switch"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={() => onChange(!activo)}
    />
  )
}

export function NumberStepper({
  valor,
  onChange,
  min = 1,
  max = 24,
  sufijo = '',
  etiqueta,
}: {
  valor: number
  onChange: (v: number) => void
  min?: number
  max?: number
  sufijo?: string
  etiqueta: string
}) {
  return (
    <div className="stepper" role="group" aria-label={etiqueta}>
      <button type="button" aria-label="Disminuir" onClick={() => onChange(Math.max(min, valor - 1))}>
        <Icon name="minus" />
      </button>
      <span aria-live="polite">
        {valor}
        {sufijo}
      </span>
      <button type="button" aria-label="Aumentar" onClick={() => onChange(Math.min(max, valor + 1))}>
        <Icon name="plus" />
      </button>
    </div>
  )
}

/* ---------- Campos ---------- */
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: string
  etiqueta: string
  error?: string
  derecha?: ReactNode
}
export function Input({ icon, etiqueta, error, derecha, ...rest }: InputProps) {
  const id = useId()
  return (
    <div>
      <span className="inp">
        {icon && <Icon name={icon} size="s" />}
        <input id={id} aria-label={etiqueta} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...rest} />
        {derecha}
      </span>
      {error && (
        <div id={`${id}-e`} className="sub" style={{ color: 'var(--danger-text)', marginTop: 4 }}>
          {error}
        </div>
      )}
    </div>
  )
}

export function Textarea({ etiqueta, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { etiqueta: string }) {
  return <textarea className="ta" aria-label={etiqueta} {...rest} />
}

/** Etiqueta de grupo de campos (mayúsculas pequeñas). */
export function Label({ icon, children }: { icon?: string; children: ReactNode }) {
  return (
    <div className="lab">
      {icon && <Icon name={icon} size="s" />}
      {children}
    </div>
  )
}
