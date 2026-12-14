const zona = 'America/Tegucigalpa'
const formato = (opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-HN', { ...opciones, timeZone: zona })
const hora = formato({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const dia = formato({ day: 'numeric' })
const semana = formato({ weekday: 'short' })
const mes = formato({ month: 'short' })
const corta = formato({ weekday: 'short', day: 'numeric', month: 'short' })
const completa = formato({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const clave = new Intl.DateTimeFormat('en-CA', { timeZone: zona })

export const fechas = {
  hora: (iso: string) => hora.format(new Date(iso)),
  dia: (iso: string) => dia.format(new Date(iso)),
  diaSemana: (iso: string) => semana.format(new Date(iso)).replace('.', ''),
  mes: (iso: string) => mes.format(new Date(iso)).replace('.', ''),
  corta: (iso: string) => corta.format(new Date(iso)),
  completa: (iso: string) => completa.format(new Date(iso)),
  horario: (inicio: string, fin: string) => `${hora.format(new Date(inicio))}–${hora.format(new Date(fin))}`,
  /** AAAA-MM-DD en hora de Honduras, para agrupar por día. */
  clave: (fecha: string | number | Date) => clave.format(new Date(fecha)),
}

export const inicialesDeNombre = (nombre: string) =>
  nombre.trim().split(/\s+/).slice(0, 2).map(p => p.charAt(0).toUpperCase()).join('')

export const iconoDeTurno = (titulo: string) =>
  // El título puede ser la categoría sola o empezar con ella: "Enfermería: control de presión".
  Object.entries({ Enfermería: 'cross', Fisioterapia: 'activity', Nocturno: 'moon' }).find(([tipo]) => titulo.startsWith(tipo))?.[1] ?? 'heart'
