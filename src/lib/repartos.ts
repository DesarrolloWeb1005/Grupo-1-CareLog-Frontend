import { COMISION } from "./pagos";

export interface Reparto {
  brutoCuidador: number;
  comision: number;
  netoCuidador: number;
  familia: number;
  total: number;
  diferencia: number;
}

export function calcularReparto(
  bruto: number,
  porcentajeCuidador: number,
): Reparto {
  const centavos = Math.round(bruto * 100);
  if (!Number.isSafeInteger(centavos) || bruto < 0 || centavos / 100 !== bruto) {
    throw new Error("Monto inválido");
  }

  if (
    !Number.isFinite(porcentajeCuidador) ||
    porcentajeCuidador < 0 ||
    porcentajeCuidador > 100
  ) {
    throw new Error("El porcentaje debe estar entre 0 y 100");
  }

  const brutoCuidador = Math.round(centavos * (porcentajeCuidador / 100));
  const comision = Math.round(brutoCuidador * COMISION);
  const netoCuidador = brutoCuidador - comision;
  const familia = centavos - brutoCuidador;

  return {
    brutoCuidador: brutoCuidador / 100,
    comision: comision / 100,
    netoCuidador: netoCuidador / 100,
    familia: familia / 100,
    total: centavos / 100,
    diferencia: (centavos - netoCuidador - comision - familia) / 100,
  };
}
