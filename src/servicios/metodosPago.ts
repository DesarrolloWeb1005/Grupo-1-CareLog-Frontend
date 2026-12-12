import {
  detectarMarca,
  soloDigitos,
  validarTarjeta,
  type FormularioTarjeta,
  type MarcaTarjeta,
} from "../lib/tarjetas";

export interface MetodoPago {
  id: string;
  marca: MarcaTarjeta;
  ultimos4: string;
  predeterminada: boolean;
}

const CLAVE = "carelog.metodosPago";

const INICIALES: MetodoPago[] = [
  {
    id: "demo-4417",
    marca: "Visa",
    ultimos4: "4417",
    predeterminada: true,
  },
];

export function listarMetodosPago(): MetodoPago[] {
  try {
    const guardados = localStorage.getItem(CLAVE);

    if (guardados === null) {
      return INICIALES.map((m) => ({ ...m }));
    }

    const datos: unknown = JSON.parse(guardados);

    if (!Array.isArray(datos)) return [];

    return datos.filter(
      (m): m is MetodoPago =>
        typeof m === "object" &&
        m !== null &&
        typeof m.id === "string" &&
        (m.marca === "Visa" || m.marca === "Mastercard") &&
        typeof m.ultimos4 === "string" &&
        /^\d{4}$/.test(m.ultimos4) &&
        typeof m.predeterminada === "boolean",
    );
  } catch {
    return INICIALES.map((m) => ({ ...m }));
  }
}

function persistir(metodos: MetodoPago[]): void {
  // ÚNICAMENTE se guardan marca, últimos 4 dígitos,
  // identificador y preferencia. Nunca PAN, CVV o vencimiento.
  localStorage.setItem(CLAVE, JSON.stringify(metodos));
}

export function metodoPredeterminado(): MetodoPago | null {
  return listarMetodosPago().find((m) => m.predeterminada) ?? null;
}

export function registrarMetodoPago(datos: FormularioTarjeta): MetodoPago {
  const errores = validarTarjeta(datos);

  if (Object.keys(errores).length > 0) {
    throw new Error("Revisá los datos de la tarjeta.");
  }

  const marca = detectarMarca(datos.numero);
  if (!marca) throw new Error("Marca de tarjeta no admitida.");

  const actuales = listarMetodosPago();
  const predeterminada = datos.predeterminada || actuales.length === 0;
  const nuevo: MetodoPago = {
    id: `${Date.now()}-${actuales.length}`,
    marca,
    ultimos4: soloDigitos(datos.numero).slice(-4),
    predeterminada,
  };

  persistir([
    ...actuales.map((m) => ({
      ...m,
      predeterminada: predeterminada ? false : m.predeterminada,
    })),
    nuevo,
  ]);

  return nuevo;
}

export function elegirMetodoPredeterminado(id: string): void {
  const metodos = listarMetodosPago();

  if (!metodos.some((m) => m.id === id)) {
    throw new Error("Método de pago no encontrado.");
  }

  persistir(
    metodos.map((m) => ({
      ...m,
      predeterminada: m.id === id,
    })),
  );
}
