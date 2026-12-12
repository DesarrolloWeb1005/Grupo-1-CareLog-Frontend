import { COMISION } from "./pagos";

export function desglosarRetiro(monto: number) {
  const comision = +(monto * COMISION).toFixed(2);
  const neto = +(monto - comision).toFixed(2);

  return { monto, comision, neto };
}

export function validarRetiro(
  monto: number,
  disponible: number,
  cuenta: string,
): string | null {
  if (!Number.isFinite(monto) || monto <= 0) {
    return "Ingresá un monto mayor que cero.";
  }

  if (Math.round(monto * 100) / 100 !== monto) {
    return "El monto puede tener hasta dos decimales.";
  }

  if (monto > disponible) {
    return "El monto supera tu saldo disponible.";
  }

  const cuentaLimpia = cuenta.replace(/[\s-]/g, "");

  if (!/^\d{8,20}$/.test(cuentaLimpia)) {
    return "Ingresá una cuenta de 8 a 20 dígitos.";
  }

  return null;
}
