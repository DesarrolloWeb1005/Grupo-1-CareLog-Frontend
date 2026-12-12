import type { Turno } from "../mocks/turnos";

const VEINTICUATRO_HORAS = 24 * 60 * 60 * 1000;

export function puedeLiberarPago(
  turno: Pick<Turno, "estado" | "auditoria" | "finISO">,
  ahora = new Date(),
): boolean {
  if (turno.estado !== "COMPLETED" || turno.auditoria || !turno.finISO) {
    return false;
  }

  const fechaCierre = Date.parse(turno.finISO);

  return (
    Number.isFinite(fechaCierre) &&
    ahora.getTime() - fechaCierre >= VEINTICUATRO_HORAS
  );
}
