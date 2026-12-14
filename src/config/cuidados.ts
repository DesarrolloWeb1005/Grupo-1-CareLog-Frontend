export const CATEGORIAS: [string, string][] = [
  ['Adulto mayor', 'heart'],
  ['Enfermería', 'cross'],
  ['Fisioterapia', 'activity'],
  ['Nocturno', 'moon'],
]

export const TARIFA_POR_TIPO: Record<string, number> = {
  'Adulto mayor': 150,
  Enfermería: 200,
  Fisioterapia: 220,
  Nocturno: 180,
}

export const TAREAS: Record<string, [string, string]> = {
  bath: ['bath', 'Baño'],
  food: ['food', 'Comida'],
  pill: ['pill', 'Medicina'],
  walk: ['walk', 'Caminar'],
}
