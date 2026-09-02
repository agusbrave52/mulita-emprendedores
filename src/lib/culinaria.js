// ============================================================
//  CALCULADORA CULINARIA — de volumen a peso
//
//  "Tengo 2 tazas de harina. ¿Cuántos gramos son?"
//
//  ------------------------------------------------------------
//  POR QUÉ ESTO GUARDA DENSIDADES Y NO "GRAMOS POR TAZA"
//  ------------------------------------------------------------
//  Porque "una taza" no es lo mismo en todos lados:
//
//      taza uruguaya / rioplatense   200 ml
//      taza estadounidense           236,6 ml
//      taza métrica                  250 ml
//
//  Guardando gramos-por-taza habría que elegir una y los demás
//  quedarían mal. Guardando la DENSIDAD (g/ml), el tamaño de la
//  taza es un dato aparte que elige quien cocina, y la cuenta
//  siempre cierra.
//
//  ------------------------------------------------------------
//  ⚠️ UN ERROR QUE ANDA DANDO VUELTAS EN LAS TABLAS DE ACÁ
//  ------------------------------------------------------------
//  Muchas tablas uruguayas dicen las dos cosas juntas:
//      "1 taza = 200 ml"  y  "1 taza de harina = 120 g"
//
//  Esas dos afirmaciones no pueden ser ciertas al mismo tiempo:
//  implican una densidad de 0,60 g/ml para la harina, cuando
//  medida en serio da 0,51. Lo que pasó es que copiaron el
//  gramaje de las tablas estadounidenses —donde la taza es de
//  236,6 ml— y le pusieron al lado el tamaño de taza local.
//  Sobreestima la harina en un 18%.
//
//  Por eso esta calculadora muestra SIEMPRE de qué taza está
//  hablando, y por eso el resultado puede no coincidir con una
//  tabla que hayas visto por ahí. La cuenta de acá es coherente.
//
//  ------------------------------------------------------------
//  DE DÓNDE SALEN LOS NÚMEROS
//  ------------------------------------------------------------
//  · SECOS Y HARINAS: de la tabla de King Arthur Baking, que es
//    la referencia práctica más usada en repostería, dividiendo
//    sus gramos por taza entre 236,588 ml.
//
//  · LÍQUIDOS: de la densidad física, NO de King Arthur. Ellos
//    usan el atajo estadounidense "1 taza = 8 onzas de peso",
//    que para el agua da 0,959 g/ml cuando la física dice 1,000.
//    En la miel su número coincide con la densidad real (1,42),
//    pero en agua y aceite no. Para líquidos gana la física.
//
//  ⚠️ Aun así TODO esto es aproximado, y no por descuido: la
//  misma taza de harina pesa distinto si la llenás con cuchara
//  o si la hundís en la bolsa (puede variar 20%). Por eso la
//  pantalla invita a pesar una vez y guardar TU equivalencia:
//  ese número le gana a cualquier tabla.
// ============================================================

/**
 * Unidades de volumen, con su equivalencia en mililitros.
 *
 * `corta` es para los desplegables, donde el ancho es poco y
 * "taza rioplatense (200 ml)" se ve cortado como "taza rioplatens".
 * `etiqueta` es la larga, para el texto del resultado, donde SÍ
 * conviene decir de qué taza estamos hablando.
 */
export const MEDIDAS_VOLUMEN = [
  { valor: 'ml', etiqueta: 'mililitros (ml)', corta: 'ml', ml: 1 },
  { valor: 'l', etiqueta: 'litros (l)', corta: 'litros', ml: 1000 },
  { valor: 'cucharadita', etiqueta: 'cucharadita (5 ml)', corta: 'cdita. (5 ml)', ml: 5 },
  { valor: 'cucharada', etiqueta: 'cucharada (15 ml)', corta: 'cda. (15 ml)', ml: 15 },
  { valor: 'pocillo', etiqueta: 'pocillo de café (50 ml)', corta: 'pocillo (50 ml)', ml: 50 },
  { valor: 'taza', etiqueta: 'taza rioplatense (200 ml)', corta: 'taza (200 ml)', ml: 200 },
  { valor: 'tazaUS', etiqueta: 'taza estadounidense (236,6 ml)', corta: 'taza EE.UU. (237 ml)', ml: 236.588 },
  { valor: 'tazaMetrica', etiqueta: 'taza métrica (250 ml)', corta: 'taza métr. (250 ml)', ml: 250 },
  { valor: 'vaso', etiqueta: 'vaso (250 ml)', corta: 'vaso (250 ml)', ml: 250 },
]

export const MEDIDAS_PESO = [
  { valor: 'g', etiqueta: 'gramos (g)', g: 1 },
  { valor: 'kg', etiqueta: 'kilos (kg)', g: 1000 },
]

const VOL = Object.fromEntries(MEDIDAS_VOLUMEN.map((m) => [m.valor, m]))
const PESO = Object.fromEntries(MEDIDAS_PESO.map((m) => [m.valor, m]))

/**
 * Densidades en g/ml.
 *
 * `fuente` dice de dónde sale cada una, para poder revisarlas:
 *   'ka'    → King Arthur Baking, gramos por taza ÷ 236,588 ml
 *   'fisica'→ densidad física del material
 */
export const INGREDIENTES_DENSIDAD = [
  // ---------- Harinas y secos ----------
  { nombre: 'Harina 000', densidad: 0.507, grupo: 'Harinas y secos', fuente: 'ka' },
  { nombre: 'Harina 0000', densidad: 0.507, grupo: 'Harinas y secos', fuente: 'ka' },
  { nombre: 'Harina integral', densidad: 0.507, grupo: 'Harinas y secos', fuente: 'ka' },
  { nombre: 'Almidón de maíz', densidad: 0.473, grupo: 'Harinas y secos', fuente: 'ka' },
  { nombre: 'Avena arrollada', densidad: 0.478, grupo: 'Harinas y secos', fuente: 'ka' },
  { nombre: 'Pan rallado', densidad: 0.478, grupo: 'Harinas y secos', fuente: 'ka' },
  { nombre: 'Arroz', densidad: 0.85, grupo: 'Harinas y secos', fuente: 'fisica' },

  // ---------- Leudantes ----------
  // Poquita cantidad, mucho efecto: acá el decimal importa.
  { nombre: 'Levadura seca', densidad: 0.622, grupo: 'Leudantes', fuente: 'sobre' },
  { nombre: 'Polvo de hornear', densidad: 0.8, grupo: 'Leudantes', fuente: 'ka' },
  { nombre: 'Bicarbonato de sodio', densidad: 1.2, grupo: 'Leudantes', fuente: 'ka' },

  // ---------- Azúcares ----------
  { nombre: 'Azúcar', densidad: 0.837, grupo: 'Azúcares', fuente: 'ka' },
  { nombre: 'Azúcar impalpable', densidad: 0.478, grupo: 'Azúcares', fuente: 'ka' },
  { nombre: 'Azúcar rubia (compacta)', densidad: 0.9, grupo: 'Azúcares', fuente: 'ka' },
  { nombre: 'Miel', densidad: 1.42, grupo: 'Azúcares', fuente: 'fisica' },
  { nombre: 'Dulce de leche', densidad: 1.27, grupo: 'Azúcares', fuente: 'estimada' },

  // ---------- Líquidos y grasas ----------
  { nombre: 'Agua', densidad: 1.0, grupo: 'Líquidos y grasas', fuente: 'fisica' },
  { nombre: 'Leche', densidad: 1.03, grupo: 'Líquidos y grasas', fuente: 'fisica' },
  { nombre: 'Crema de leche', densidad: 1.01, grupo: 'Líquidos y grasas', fuente: 'fisica' },
  { nombre: 'Yogur natural', densidad: 1.03, grupo: 'Líquidos y grasas', fuente: 'fisica' },
  { nombre: 'Aceite', densidad: 0.92, grupo: 'Líquidos y grasas', fuente: 'fisica' },
  { nombre: 'Manteca', densidad: 0.959, grupo: 'Líquidos y grasas', fuente: 'ka' },

  // ---------- Otros ----------
  { nombre: 'Cacao amargo', densidad: 0.355, grupo: 'Otros', fuente: 'ka' },
  { nombre: 'Coco rallado', densidad: 0.359, grupo: 'Otros', fuente: 'ka' },
  { nombre: 'Chocolate cobertura', densidad: 0.719, grupo: 'Otros', fuente: 'ka' },
  { nombre: 'Chips de chocolate', densidad: 0.719, grupo: 'Otros', fuente: 'ka' },
  { nombre: 'Queso rallado', densidad: 0.423, grupo: 'Otros', fuente: 'ka' },
  { nombre: 'Sal fina', densidad: 1.2, grupo: 'Otros', fuente: 'ka' },
  { nombre: 'Esencia de vainilla', densidad: 0.933, grupo: 'Otros', fuente: 'ka' },
  { nombre: 'Salsa de tomate', densidad: 0.967, grupo: 'Otros', fuente: 'ka' },
]

/**
 * Ingredientes de la app que NO tienen densidad, a propósito.
 *
 * No se miden por volumen: nadie pide "una taza de pollo". Están
 * acá para que quede claro que la ausencia es una decisión y no un
 * olvido, y para que el test de cobertura no los reclame.
 */
export const SIN_DENSIDAD = {
  Huevos: 'se cuentan por unidad (1 huevo mediano ≈ 50 g)',
  'Queso muzzarella': 'viene en trozo, se pesa',
  Pollo: 'se pesa',
  Jamón: 'se pesa',
  Cebolla: 'se pesa o se cuenta',
}

export const GRUPOS_DENSIDAD = [...new Set(INGREDIENTES_DENSIDAD.map((i) => i.grupo))]

export const TEXTO_FUENTE = {
  ka: 'medido en repostería (King Arthur)',
  fisica: 'densidad física del material',
  sobre: 'del sobre estándar de 7 g',
  // Se dice que es estimada porque lo es. Es el único valor de la
  // tabla que no sale de una medición: se dedujo por parecido con la
  // leche condensada. Si hay uno para calibrar con la balanza, es este.
  estimada: 'estimada — conviene que la peses vos',
}

export function buscarIngrediente(nombre) {
  const n = String(nombre ?? '').trim().toLowerCase()
  return INGREDIENTES_DENSIDAD.find((i) => i.nombre.toLowerCase() === n) ?? null
}

/**
 * Número o null.
 *
 * Ojo con Number(''): devuelve 0, no NaN. Sin este filtro, un campo
 * vacío mostraría "0 g" como si fuera un resultado, en vez de no
 * mostrar nada.
 */
function aNumero(v) {
  if (v === null || v === undefined) return null
  if (typeof v === 'string' && v.trim() === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Pasa una cantidad de volumen a mililitros. */
export function aMl(cantidad, medida) {
  const m = VOL[medida]
  const c = aNumero(cantidad)
  if (!m || c === null || c < 0) return null
  return c * m.ml
}

/**
 * El cálculo del medio: volumen × densidad = peso.
 *
 * @returns { ml, gramos, valor, unidad } o null si falta algo.
 *          `valor` viene en la unidad de peso pedida; `gramos`
 *          siempre en gramos, que es lo que guarda la app.
 */
export function volumenAPeso({ cantidad, medida, densidad, unidadPeso = 'g' }) {
  const ml = aMl(cantidad, medida)
  const d = aNumero(densidad)
  const up = PESO[unidadPeso]
  if (ml === null || d === null || d <= 0 || !up) return null

  const gramos = ml * d
  return { ml, gramos, valor: gramos / up.g, unidad: unidadPeso }
}

/** Y el camino de vuelta: tengo 500 g, ¿cuántas tazas son? */
export function pesoAVolumen({ cantidad, unidadPeso = 'g', densidad, medida = 'taza' }) {
  const c = aNumero(cantidad)
  const d = aNumero(densidad)
  const up = PESO[unidadPeso]
  const m = VOL[medida]
  if (c === null || c < 0 || d === null || d <= 0 || !up || !m) return null

  const gramos = c * up.g
  const ml = gramos / d
  return { gramos, ml, valor: ml / m.ml, medida }
}

/**
 * Redondeo para la cocina.
 *
 * 102,4 g no le sirve a nadie: la balanza de casa muestra gramos
 * enteros. Pero 0,8 g de levadura sí necesita el decimal, así que
 * el redondeo se afloja cuando el número es chico.
 */
export function redondearPeso(gramos) {
  const n = Number(gramos)
  if (!Number.isFinite(n)) return 0
  const abs = Math.abs(n)
  if (abs >= 100) return Math.round(n)
  if (abs >= 10) return Math.round(n * 10) / 10
  return Math.round(n * 100) / 100
}

/** Cómo se nombra la medida al guardarla como equivalencia. */
export function nombreDeMedida(cantidad, medida) {
  const m = VOL[medida]
  if (!m) return String(medida)
  const c = Number(cantidad) || 0
  const base = m.etiqueta.replace(/\s*\([^)]*\)\s*$/, '') // saca el "(200 ml)"
  if (c === 1) return `1 ${base}`
  return `${c} ${base}`
}
