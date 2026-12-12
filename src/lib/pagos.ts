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
  const base = tarifa * horas;
  const bruto = base + bono;
  const comision = +(bruto * COMISION).toFixed(2);

  return {
    base,
    bruto,
    comision,
    neto: +(bruto - comision).toFixed(2),
  };
}

export function calcularPenalizacion(bruto: number): number {
  return +(bruto * PENALIZACION).toFixed(2);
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
