export type MarcaTarjeta = "Visa" | "Mastercard";

export interface FormularioTarjeta {
  numero: string;
  nombre: string;
  vencimiento: string;
  cvv: string;
  predeterminada: boolean;
}

export type ErroresTarjeta = Partial<
  Record<"numero" | "nombre" | "vencimiento" | "cvv", string>
>;

export function soloDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

export function detectarMarca(numero: string): MarcaTarjeta | null {
  const n = soloDigitos(numero);

  if (/^4\d{12}(\d{3})?(\d{3})?$/.test(n)) {
    return "Visa";
  }

  const prefijo2 = Number(n.slice(0, 2));
  const prefijo4 = Number(n.slice(0, 4));

  if (
    n.length === 16 &&
    ((prefijo2 >= 51 && prefijo2 <= 55) ||
      (prefijo4 >= 2221 && prefijo4 <= 2720))
  ) {
    return "Mastercard";
  }

  return null;
}

export function pasaLuhn(numero: string): boolean {
  const n = soloDigitos(numero);

  if (!/^\d{13,19}$/.test(n)) return false;

  let suma = 0;
  let duplicar = false;

  for (let i = n.length - 1; i >= 0; i--) {
    let digito = Number(n[i]);

    if (duplicar) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }

    suma += digito;
    duplicar = !duplicar;
  }

  return suma % 10 === 0;
}

export function vencimientoValido(valor: string, hoy = new Date()): boolean {
  const coincidencia = /^(\d{2})\/(\d{2}|\d{4})$/.exec(valor.trim());

  if (!coincidencia) return false;

  const mes = Number(coincidencia[1]);
  const anioTexto = coincidencia[2];
  const anio =
    anioTexto.length === 2 ? 2000 + Number(anioTexto) : Number(anioTexto);

  if (mes < 1 || mes > 12) return false;

  const anioActual = hoy.getFullYear();
  const mesActual = hoy.getMonth() + 1;

  return anio > anioActual || (anio === anioActual && mes >= mesActual);
}

export function validarTarjeta(
  datos: FormularioTarjeta,
  hoy = new Date(),
): ErroresTarjeta {
  const errores: ErroresTarjeta = {};

  if (!detectarMarca(datos.numero) || !pasaLuhn(datos.numero)) {
    errores.numero = "Número de tarjeta no válido.";
  }

  if (datos.nombre.trim().length < 3) {
    errores.nombre = "Ingresá el nombre del titular.";
  }

  if (!vencimientoValido(datos.vencimiento, hoy)) {
    errores.vencimiento = "Usá MM/AA y una fecha no vencida.";
  }

  if (!/^\d{3}$/.test(datos.cvv)) {
    errores.cvv = "El CVV debe tener 3 dígitos.";
  }

  return errores;
}
