/** Error del API con su código HTTP y los detalles de validación. */
export class ErrorApi extends Error {
  status: number
  readonly detalles: string[]

  constructor(status: number, mensaje: string, detalles: string[] = []) {
    super(mensaje)
    this.status = status
    this.detalles = detalles
  }
}

/** Mensajes al reclamar un turno (`POST /shifts/claim`). */
export function mensajeReclamo(e: unknown): string {
  if (e instanceof ErrorApi) {
    if (e.status === 403) return 'No cumples la elegibilidad. Revisa tu perfil, las certificaciones y el radio de atención.'
    if (e.status === 409) return `El turno no se pudo reclamar. ${e.message}`
  }
  return e instanceof Error ? e.message : 'No se pudo reclamar el turno'
}
