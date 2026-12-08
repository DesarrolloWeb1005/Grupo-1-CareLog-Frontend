import { ICONS } from './iconData'

/** Máscaras SVG compartidas por los iconos con recortes. Se monta una sola vez en el layout. */
export function IconDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {Object.entries(ICONS)
          .filter(([, v]) => v.c)
          .map(([k, v]) => (
            <mask key={k} id={`mk-${k}`} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
              <rect width="24" height="24" fill="#fff" />
              <g dangerouslySetInnerHTML={{ __html: v.c! }} />
            </mask>
          ))}
      </defs>
    </svg>
  )
}

export type IconName = string
type Size = 's' | 'l' | 'xl'

export function Icon({ name, size, className = '' }: { name: IconName; size?: Size; className?: string }) {
  const def = ICONS[name] ?? {}
  return (
    <svg className={`i ${size ?? ''} ${className}`.trim()} viewBox="0 0 24 24" aria-hidden="true">
      {def.b && (
        <g mask={def.c ? `url(#mk-${name})` : undefined} dangerouslySetInnerHTML={{ __html: def.b }} />
      )}
      {def.e && <g dangerouslySetInnerHTML={{ __html: def.e }} />}
    </svg>
  )
}
