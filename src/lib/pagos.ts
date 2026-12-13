import type { EstadoTurno } from "./estados";

export const COMISION = 0.1;
export const PENALIZACION = 0.1;

export interface EntradaPago {
  tarifa: number;
  horas: number;
  bono?: number;
}

export interface Pago {
  base: number;
  bruto: number;
  comision: number;
  neto: number;
}

export function calcularPago({ tarifa, horas, bono = 0 }: EntradaPago): Pago {
  const centavosTarifa = Math.round(tarifa * 100);
  const centesimasHoras = Math.round(horas * 100);
  const base = Math.round((centavosTarifa * centesimasHoras) / 100);
  const bruto = base + Math.round(bono * 100);
  const comision = Math.round(bruto * COMISION);

  return {
    base: base / 100,
    bruto: bruto / 100,
    comision: comision / 100,
    neto: (bruto - comision) / 100,
  };
}

export function calcularPenalizacion(bruto: number): number {
  return Math.round(Math.round(bruto * 100) * PENALIZACION) / 100;
}

export function condicionCancelacion(estado: EstadoTurno, inicioISO: string | undefined, ahora: number) {
  if (estado === 'DRAFT') return 'sin-costo';
  const inicio = Date.parse(inicioISO ?? '');
  if (!Number.isFinite(inicio)) return 'por-confirmar';
  if (estado === 'CLAIMED') return inicio <= ahora ? 'iniciada' : 'penalizacion';
  if (estado === 'PUBLISHED') return inicio - ahora <= 24 * 60 * 60 * 1000 ? 'penalizacion' : 'sin-costo';
  return 'por-confirmar';
}

const formateadorHNL = new Intl.NumberFormat("es-HN", {
  style: "currency",
  currency: "HNL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function dinero(n: number): string {
  return formateadorHNL.format(Number(n));
}
