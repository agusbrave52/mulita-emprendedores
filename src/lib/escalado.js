// ============================================================
//  SIMULADOR DE ESCALADO DE RECETAS
// ============================================================
//  "La receta rinde 12 y me pidieron 30. ¿Cuánto necesito y
//   cuánto me cuesta?"
//
//  El método que usamos es el FACTOR DE CONVERSIÓN, que es el
//  estándar de la cocina profesional:
//
//      factor = rendimiento deseado ÷ rendimiento original
//
//  y se multiplica cada ingrediente por ese factor.
//
//  ⚠️ ESTO ES UNA SIMULACIÓN, NO UNA RECETA PROBADA.
//  No lo decimos por precaución legal: los propios manuales de
//  cocina lo dicen. El libro de gestión gastronómica de BC Campus
//  es explícito: "los ajustes finos que hay que hacer al convertir
//  una receta solo se aprenden con la experiencia, no hay reglas
//  fijas". Y la extensión universitaria de Oklahoma State agrega
//  que los alimentos son "sistemas que interactúan de forma
//  compleja", así que una tanda escalada "puede ser muy distinta
//  de la fórmula original".
//
//  Lo que SÍ escala bien es la PLATA. Por eso este módulo se
//  concentra en el costo, y sobre las cantidades avisa.
//
//  Fuentes en docs/15-ESCALADO.md
// ============================================================

import { calcularReceta } from './costos.js'

// ---------- Cómo se comporta cada "otro costo" al escalar ----------
//
// Este es el corazón del asunto y lo que un multiplicador ingenuo
// hace mal. Si escalás TODO por 2,5 le estás mintiendo a la persona
// sobre su ganancia.

/** Packaging, etiquetas: una bolsita por unidad. Escala igual que los ingredientes. */
export const PROPORCIONAL = 'proporcional'

/** Limpieza, alquiler de un molde: es el mismo gasto hagas 12 o 40. */
export const FIJO = 'fijo'

/** Gas y luz: el horno cobra por HORNEADA, no por scone.
 *  Si la tanda más grande entra en el mismo horneado, el costo es EL MISMO.
 *  Si no entra, salta de golpe al doble. Es un escalón, no una rampa. */
export const POR_TANDA = 'porTanda'

export const MODOS = [PROPORCIONAL, FIJO, POR_TANDA]

export const ETIQUETA_MODO = {
  [PROPORCIONAL]: 'Por unidad',
  [FIJO]: 'Siempre igual',
  [POR_TANDA]: 'Por horneada',
}

export const EXPLICACION_MODO = {
  [PROPORCIONAL]: 'Crece igual que la receta. Ej: bolsitas, etiquetas.',
  [FIJO]: 'Es el mismo gasto hagas poco o mucho. Ej: limpieza.',
  [POR_TANDA]: 'Cambia solo si tenés que hornear otra vez. Ej: gas, luz.',
}

/**
 * Minúsculas y SIN tildes.
 * Hace falta de verdad: "Supergás" no contiene "supergas", y acá la
 * gente escribe con tilde, sin tilde y como le sale.
 */
function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

// Palabras que nos dejan adivinar el modo. Es solo una sugerencia:
// la persona lo puede cambiar, y en pantalla se ve cuál quedó.
// Van sin tilde porque se comparan contra el texto ya normalizado.
const PISTAS_POR_TANDA = ['gas', 'luz', 'horno', 'hornead', 'electricidad', 'energia']
const PISTAS_FIJO = ['limpieza', 'lavado', 'alquiler', 'molde', 'fijo', 'internet', 'delantal']

/** Modo sugerido para un costo, mirando cómo se llama. */
export function modoSugerido(concepto) {
  const c = normalizar(concepto)
  if (PISTAS_POR_TANDA.some((p) => c.includes(p))) return POR_TANDA
  if (PISTAS_FIJO.some((p) => c.includes(p))) return FIJO
  return PROPORCIONAL
}

// ---------- Ingredientes que avisan ----------

// También sin tilde: se comparan contra texto normalizado.
const LEUDANTES = [
  'levadura', 'polvo de hornear', 'polvo para hornear', 'bicarbonato',
  'leudante', 'royal', 'masa madre',
]
const CONDIMENTOS = [
  'sal', 'pimienta', 'comino', 'oregano', 'aji', 'picante',
  'nuez moscada', 'canela', 'clavo', 'jengibre', 'curry', 'pimenton',
  'esencia', 'vainilla', 'ralladura', 'condimento', 'especias',
]

const contiene = (nombre, lista) => {
  const n = normalizar(nombre)
  return lista.some((p) => n.includes(p))
}

// ---------- El factor ----------

/** factor = rendimiento deseado ÷ rendimiento original */
export function factorConversion(unidadesDeseadas, unidadesOriginales) {
  const deseadas = Number(unidadesDeseadas)
  const originales = Number(unidadesOriginales)
  if (!Number.isFinite(deseadas) || deseadas <= 0) return 0
  if (!Number.isFinite(originales) || originales <= 0) return 0
  return deseadas / originales
}

/** Cuántas horneadas hacen falta para N unidades. */
export function tandasNecesarias(unidades, unidadesPorTanda) {
  const u = Number(unidades)
  const porTanda = Number(unidadesPorTanda)
  if (!Number.isFinite(u) || u <= 0) return 0
  if (!Number.isFinite(porTanda) || porTanda <= 0) return 1
  return Math.ceil(u / porTanda)
}

/**
 * Redondea una cantidad a algo que se pueda medir de verdad en una cocina.
 * 333,3333 g no le sirve a nadie; 333 g sí.
 */
export function redondearCantidad(valor) {
  const n = Number(valor)
  if (!Number.isFinite(n) || n === 0) return 0
  const abs = Math.abs(n)
  if (abs >= 100) return Math.round(n)
  if (abs >= 10) return Math.round(n * 10) / 10
  if (abs >= 1) return Math.round(n * 100) / 100
  return Math.round(n * 1000) / 1000
}

/**
 * Escala una receta y devuelve una receta nueva, lista para pasarle
 * a calcularReceta(). No toca la original.
 *
 * @param receta                  la receta guardada
 * @param opciones.unidadesDeseadas  cuántas unidades quiero
 * @param opciones.modos          { [indiceDelCosto]: PROPORCIONAL|FIJO|POR_TANDA }
 * @param opciones.unidadesPorTanda cuántas unidades entran en una horneada
 */
export function escalarReceta(receta, opciones = {}) {
  const originales = Math.max(0, Number(receta?.unidadesProducidas) || 0)
  const deseadas = Math.max(0, Number(opciones.unidadesDeseadas) || 0)
  const factor = factorConversion(deseadas, originales)

  // Por defecto suponemos que la receta original es UNA horneada.
  const porTanda = Number(opciones.unidadesPorTanda) > 0
    ? Number(opciones.unidadesPorTanda)
    : originales

  const tandasOriginales = tandasNecesarias(originales, porTanda)
  const tandasNuevas = tandasNecesarias(deseadas, porTanda)
  const factorTandas = tandasOriginales > 0 ? tandasNuevas / tandasOriginales : 0

  const ingredientes = (receta?.ingredientes ?? []).map((linea) => ({
    ...linea,
    cantidad: redondearCantidad((Number(linea.cantidad) || 0) * factor),
    cantidadOriginal: Number(linea.cantidad) || 0,
  }))

  const otrosCostos = (receta?.otrosCostos ?? []).map((costo, i) => {
    const modo = opciones.modos?.[i] ?? modoSugerido(costo?.concepto)
    const monto = Math.max(0, Number(costo?.monto) || 0)
    const multiplicador =
      modo === FIJO ? 1 : modo === POR_TANDA ? factorTandas : factor
    return {
      ...costo,
      modo,
      montoOriginal: monto,
      monto: Math.round(monto * multiplicador * 100) / 100,
    }
  })

  return {
    ...receta,
    ingredientes,
    otrosCostos,
    unidadesProducidas: deseadas,
    // El tamaño de la venta no cambia: si vendías bolsitas de 3, siguen siendo de 3.
    cantidadPorVenta: receta?.cantidadPorVenta ?? 0,
    precioPorVenta: receta?.precioPorVenta ?? 0,
    // Datos del escalado, para mostrarlos
    _escalado: { factor, porTanda, tandasOriginales, tandasNuevas, factorTandas },
  }
}

/**
 * Simula: escala y calcula, y devuelve también el cálculo original
 * al lado para poder comparar.
 */
export function simularEscalado(receta, catalogo = {}, opciones = {}) {
  const escalada = escalarReceta(receta, opciones)
  return {
    factor: escalada._escalado.factor,
    tandas: escalada._escalado,
    escalada,
    original: calcularReceta(receta, catalogo),
    resultado: calcularReceta(escalada, catalogo),
    avisos: avisosDeEscalado(receta, escalada._escalado.factor),
  }
}

/**
 * Los avisos que corresponden a ESTE escalado concreto.
 *
 * No es una advertencia genérica pegada abajo: cada aviso aparece
 * solo cuando aplica, y dice qué mirar. Un cartel que sale siempre
 * se vuelve invisible a la tercera vez.
 */
export function avisosDeEscalado(receta, factor) {
  const avisos = []
  if (!factor || factor === 1) return avisos

  const nombres = (receta?.ingredientes ?? []).map((l) => l.nombre)
  const agranda = factor > 1

  if (agranda && factor >= 2) {
    avisos.push({
      clave: 'tiempo',
      titulo: 'El tiempo de horno NO se multiplica',
      texto:
        'Es el error más común. El horneado depende del grosor en la asadera, ' +
        'no de cuánto hacés en total. Si repartís la masa en más asaderas con el ' +
        'mismo grosor, el tiempo es parecido. Si la ponés más gruesa, cambia todo.',
    })
  }

  if (contiene(nombres.join(' '), LEUDANTES)) {
    avisos.push({
      clave: 'leudantes',
      titulo: agranda ? 'Ojo con la levadura y el polvo de hornear' : 'Ojo al achicar los leudantes',
      texto: agranda
        ? 'Los leudantes no siempre acompañan la multiplicación: una masa más grande ' +
          'guarda más calor y puede levar más rápido. Mirá la masa, no el reloj.'
        : 'En cantidades chicas, media cucharadita de más o de menos se nota muchísimo. ' +
          'Conviene pesar en vez de usar cucharas.',
    })
  }

  if (contiene(nombres.join(' '), CONDIMENTOS) && agranda && factor >= 2) {
    avisos.push({
      clave: 'condimentos',
      titulo: 'La sal y los condimentos, con cuidado',
      texto:
        'Los manuales de cocina profesional avisan que duplicar o triplicar los ' +
        'condimentos puede arruinar el plato: el sabor no crece de forma pareja. ' +
        'Poné un poco menos de lo que dice la cuenta y probá antes de sumar.',
    })
  }

  if (factor >= 3) {
    avisos.push({
      clave: 'volumen',
      titulo: 'Un salto grande cambia la preparación',
      texto:
        'Multiplicar por ' + (Math.round(factor * 10) / 10).toString().replace('.', ',') +
        ' no es solo más cantidad: una masa más grande se mezcla distinto, ' +
        'toma otro punto y se calienta de otra manera. Si podés, subí de a poco ' +
        '(primero el doble, después más) y anotá qué te funcionó.',
    })
  }

  if (!agranda) {
    avisos.push({
      clave: 'achicar',
      titulo: 'Achicar tiene su propia trampa',
      texto:
        'Cosas como "un huevo" no se parten bien al medio. Batí el huevo entero ' +
        'y pesá la parte que necesitás.',
    })
  }

  return avisos
}
