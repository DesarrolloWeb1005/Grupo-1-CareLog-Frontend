/** Validación local de la tarjeta. El número y el código nunca salen del navegador. */
const soloDigitos = (valor: string) => valor.replace(/\D/g, '')

export const formatearNumero = (valor: string) => soloDigitos(valor).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ')

export function formatearVence(valor: string) {
  const d = soloDigitos(valor).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

/** Algoritmo de Luhn: detecta números mal escritos. */
function luhn(numero: string) {
  let suma = 0
  for (let i = 0; i < numero.length; i++) {
    let n = Number(numero[numero.length - 1 - i])
    if (i % 2 === 1) n = n * 2 > 9 ? n * 2 - 9 : n * 2
    suma += n
  }
  return suma % 10 === 0
}

export function validarTarjeta({ numero, vence, cvv }: { numero: string; vence: string; cvv: string }, hoy = new Date()) {
  const n = soloDigitos(numero)
  if (n.length < 13 || n.length > 19 || !luhn(n)) return 'Revisa el número de la tarjeta.'
  const fecha = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(vence)
  if (!fecha) return 'Escribe el vencimiento como MM/AA.'
  // Vale hasta el último día del mes indicado.
  if (new Date(2000 + Number(fecha[2]), Number(fecha[1])) <= hoy) return 'La tarjeta está vencida.'
  if (!/^\d{3,4}$/.test(cvv)) return 'El código de seguridad tiene 3 o 4 dígitos.'
  return ''
}

/** Tarjeta de prueba que el proveedor simulado rechaza al retener el dinero. */
const RECHAZADA = '4000000000000002'

/** Token del proveedor simulado: es lo único, junto a los últimos 4, que se envía. */
export function tokenizar(numero: string) {
  const azar = crypto.randomUUID().replaceAll('-', '')
  return `${soloDigitos(numero) === RECHAZADA ? 'tok_decline' : 'tok_sim'}_${azar}`
}
