// ============================================================
//  ESTIMADOR DE COSTOS DE ENERGÍA Y TIEMPO
// ============================================================
//  Todo lo de acá son ESTIMACIONES, no mediciones de tu casa.
//  Cada número tiene su fuente anotada. Los precios los puede
//  cambiar el usuario: se desactualizan solos.
//
//  Datos verificados el 27 de agosto de 2026.
// ============================================================

export const FUENTES = [
  {
    dato: 'Tarifa eléctrica UTE, Residencial Simple',
    valor: '$8,452/kWh sin IVA (tramo 101–600 kWh/mes)',
    url: 'https://www.ute.com.uy/sites/default/files/docs/Pliego%20Tarifario%20Enero%202026.pdf',
    nota: 'Pliego vigente desde el 01/01/2026. El pliego aclara que los precios no incluyen IVA.',
  },
  {
    dato: 'Supergás (GLP)',
    valor: '$93,56 por kg, impuestos incluidos',
    url: 'https://www.ancap.com.uy/10564/1/historico-precios-combustibles.html',
    nota: 'Precio regulado vigente desde el 01/08/2026. Garrafa de 13 kg = $1.216,28.',
  },
  {
    dato: 'Poder calorífico del supergás',
    valor: '1,0933 tep por tonelada = 12,7 kWh por kg',
    url: 'https://www.gub.uy/instituto-nacional-estadistica/comunicacion/publicaciones/anuario-estadistico-nacional-2025-vol-102/45-energia/452-factores',
    nota: 'Factor oficial INE / Dirección Nacional de Energía (MIEM).',
  },
  {
    dato: 'Un horno a gas necesita ~2,1 veces más energía que uno eléctrico',
    valor: 'Ratio 2,14 para el mismo ciclo normalizado',
    url: 'https://webgate.ec.europa.eu/reqs2/public/v2/requirement/auxi/eu/32014R0066_energcook_annex_2.pdf',
    nota: 'Reglamento (UE) 66/2014. Coincide con el dato de LBNL de 12% de eficiencia en eléctrico vs 6% en gas.',
  },
  {
    dato: 'Tiempos de precalentamiento',
    valor: '12–15 min a 175 °C, +5 min por cada 55 °C más',
    url: 'https://www.whirlpool.com/blog/kitchen/how-long-to-preheat-an-oven.html',
    nota: 'Whirlpool (fabricante). Durante el precalentado el horno va a máxima potencia.',
  },
  {
    dato: 'Consumo real por horneada',
    valor: 'Pizza 220 °C ≈ 0,6–0,8 kWh · Torta 180 °C ≈ 1,1–1,4 kWh · Pollo 200 °C ≈ 2,0–2,5 kWh',
    url: 'https://www.naturgy.es/hogar/blog/cuanto_consume_un_horno',
    nota: 'Contra esta tabla calibramos el ciclo de trabajo. Es una distribuidora de energía, no un laboratorio.',
  },
  {
    dato: 'Salario Mínimo Nacional',
    valor: '$25.383 por mes desde el 01/07/2026 = $126,92 la hora',
    url: 'https://www.gub.uy/ministerio-trabajo-seguridad-social/comunicacion/noticias/salario-minimo-nacional-24572-desde-1o-enero-2026',
    nota: 'El decreto indica dividir por 200 para obtener el valor hora.',
  },
]

// ------------------------------------------------------------
//  Precios por defecto (editables por el usuario)
// ------------------------------------------------------------

export const PRECIOS_DEFECTO = {
  // Tramo 101–600 kWh/mes ($8,452) + IVA 22% = $10,31. Es el tramo
  // donde cae la mayoría de los hogares.
  kwh: 10.31,
  // Supergás con impuestos incluidos.
  kgSupergas: 93.56,
  // Salario mínimo mensual / 200 horas.
  valorHora: 126.92,
}

export const KG_POR_GARRAFA = 13
export const KWH_POR_KG_GLP = 12.7
// Cuánta energía de más necesita un horno a gas para el mismo trabajo.
export const FACTOR_GAS = 2.1

export const TIPOS_HORNO = [
  { valor: 'sobremesa', etiqueta: 'De sobremesa (30–45 L)', kW: 1.5 },
  { valor: 'estandar', etiqueta: 'De cocina, común', kW: 2.5 },
  { valor: 'grande', etiqueta: 'Grande o multifunción', kW: 3.0 },
]

export const TEMPERATURAS = [150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250]

// ------------------------------------------------------------
//  Curvas
// ------------------------------------------------------------

// Minutos de precalentamiento hasta cada temperatura (Whirlpool).
const PRECALENTADO = [
  [150, 9],
  [180, 12],
  [200, 15],
  [220, 18],
  [250, 22],
]

// Ciclo de trabajo: qué porcentaje del tiempo está prendida la
// resistencia DESPUÉS de precalentar. Calibrado contra los consumos
// por receta de Naturgy. Es la parte más floja del modelo: nadie
// publica mediciones de esto, así que elegimos valores altos para
// no quedarnos cortos con el costo.
const CICLO = [
  [150, 0.4],
  [180, 0.5],
  [200, 0.53],
  [220, 0.55],
  [250, 0.65],
]

/** Interpola linealmente en una tabla [[x, y], …] ordenada por x. */
function interpolar(tabla, x) {
  const v = Number(x)
  if (!Number.isFinite(v)) return tabla[0][1]
  if (v <= tabla[0][0]) return tabla[0][1]
  if (v >= tabla.at(-1)[0]) return tabla.at(-1)[1]
  for (let i = 0; i < tabla.length - 1; i++) {
    const [x1, y1] = tabla[i]
    const [x2, y2] = tabla[i + 1]
    if (v >= x1 && v <= x2) return y1 + ((v - x1) * (y2 - y1)) / (x2 - x1)
  }
  return tabla.at(-1)[1]
}

export const minutosPrecalentado = (temp) => interpolar(PRECALENTADO, temp)
export const cicloDeTrabajo = (temp) => interpolar(CICLO, temp)

// ------------------------------------------------------------
//  Estimaciones
// ------------------------------------------------------------

/**
 * Estima lo que cuesta usar el horno para una tanda.
 *
 * Modelo de dos fases:
 *   1. Precalentar: el horno va a máxima potencia todo el tiempo.
 *   2. Hornear: el termostato lo prende y apaga (ciclo de trabajo).
 *
 * Para el horno a gas partimos de la misma energía útil y la
 * multiplicamos por 2,1, que es lo que la norma europea reconoce
 * que un horno a gas necesita de más.
 *
 * @param {Object} p
 * @param {string} p.tipoHorno    'sobremesa' | 'estandar' | 'grande'
 * @param {number} p.temperatura  °C
 * @param {number} p.minutos      minutos de horneado (sin contar el precalentado)
 * @param {string} p.energia      'electrico' | 'gas'
 * @param {number} p.precioKwh
 * @param {number} p.precioKgGas
 * @param {number} [p.tandas]     cuántas veces usás el horno seguidas
 */
export function estimarHorno({
  tipoHorno = 'estandar',
  temperatura = 180,
  minutos = 30,
  energia = 'gas',
  precioKwh = PRECIOS_DEFECTO.kwh,
  precioKgGas = PRECIOS_DEFECTO.kgSupergas,
  tandas = 1,
} = {}) {
  const horno = TIPOS_HORNO.find((h) => h.valor === tipoHorno) ?? TIPOS_HORNO[1]
  const temp = Math.max(50, Math.min(300, Number(temperatura) || 180))
  const minHorneado = Math.max(0, Number(minutos) || 0)
  const cantidadTandas = Math.max(1, Number(tandas) || 1)

  const minPre = minutosPrecalentado(temp)
  const ciclo = cicloDeTrabajo(temp)

  // Solo se precalienta una vez: entre tanda y tanda el horno ya está caliente.
  const kWhPrecalentado = horno.kW * (minPre / 60)
  const kWhHorneado = horno.kW * ciclo * ((minHorneado * cantidadTandas) / 60)
  const kWhElectrico = kWhPrecalentado + kWhHorneado

  if (energia === 'electrico') {
    const costo = kWhElectrico * (Number(precioKwh) || 0)
    return {
      energia: 'electrico',
      potenciaKw: horno.kW,
      minutosPrecalentado: minPre,
      ciclo,
      kWh: kWhElectrico,
      kWhPrecalentado,
      kWhHorneado,
      kgGas: 0,
      costo,
    }
  }

  const kWhEntradaGas = kWhElectrico * FACTOR_GAS
  const kgGas = kWhEntradaGas / KWH_POR_KG_GLP
  const costo = kgGas * (Number(precioKgGas) || 0)

  return {
    energia: 'gas',
    potenciaKw: horno.kW,
    minutosPrecalentado: minPre,
    ciclo,
    kWh: kWhEntradaGas,
    kWhPrecalentado,
    kWhHorneado,
    kgGas,
    // Cuántas tandas como esta salen de una garrafa de 13 kg.
    tandasPorGarrafa: kgGas > 0 ? Math.floor(KG_POR_GARRAFA / kgGas) : 0,
    costo,
  }
}

/** Cualquier otro aparato eléctrico: batidora, amasadora, freidora… */
export function estimarAparato({ potenciaW = 0, minutos = 0, precioKwh = PRECIOS_DEFECTO.kwh } = {}) {
  const kWh = ((Number(potenciaW) || 0) / 1000) * ((Number(minutos) || 0) / 60)
  return { kWh, costo: kWh * (Number(precioKwh) || 0) }
}

/** Cuánto vale tu tiempo en esta tanda. */
export function estimarTiempo({ minutos = 0, valorHora = PRECIOS_DEFECTO.valorHora } = {}) {
  const horas = (Number(minutos) || 0) / 60
  return { horas, costo: horas * (Number(valorHora) || 0) }
}

// ------------------------------------------------------------
//  Preferencias del usuario, guardadas en este dispositivo
// ------------------------------------------------------------

const CLAVE = 'mulita:energia:v1'

export function leerPreferencias() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) || '{}')
    return { ...PRECIOS_DEFECTO, tipoHorno: 'estandar', energia: 'gas', ...guardado }
  } catch {
    return { ...PRECIOS_DEFECTO, tipoHorno: 'estandar', energia: 'gas' }
  }
}

export function guardarPreferencias(prefs) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(prefs))
  } catch {
    /* modo incógnito o almacenamiento lleno: no es grave */
  }
}
