/** Fecha civil actual en Honduras; no depende del huso horario del navegador. */
export function hoyHonduras(ahora = new Date()): Date {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Tegucigalpa",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ahora);

  const campo = (tipo: string) =>
    Number(partes.find((p) => p.type === tipo)!.value);
  return new Date(campo("year"), campo("month") - 1, campo("day"));
}

/** Convierte una fecha y hora local de Honduras (UTC-6) a ISO UTC. */
export function horarioHonduras(
  fecha: Date,
  hora: string,
  duracionHoras: number,
) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    throw new Error("Hora inválida");
  }

  if (
    !Number.isInteger(duracionHoras) ||
    duracionHoras < 1 ||
    duracionHoras > 12
  ) {
    throw new Error("Duración inválida");
  }
  const [h, m] = hora.split(":").map(Number);
  const inicio = new Date(
    Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), h + 6, m),
  );
  const fin = new Date(inicio.getTime() + duracionHoras * 3_600_000);
  const finalLocal = new Date(fin.getTime() - 6 * 3_600_000);
  const dos = (n: number) => String(n).padStart(2, "0");

  return {
    inicioISO: inicio.toISOString(),
    finISO: fin.toISOString(),
    horaFin: `${dos(finalLocal.getUTCHours())}:${dos(finalLocal.getUTCMinutes())}`,
  };
}
