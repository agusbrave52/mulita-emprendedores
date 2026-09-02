import { describe, expect, it } from 'vitest'
import {
  FIJO,
  POR_TANDA,
  PROPORCIONAL,
  avisosDeEscalado,
  escalarReceta,
  factorConversion,
  modoSugerido,
  redondearCantidad,
  simularEscalado,
  tandasNecesarias,
} from './escalado.js'

// Receta de referencia: 12 scones, 500 g de harina, $40 de gas, $60 de bolsitas.
const receta = {
  titulo: 'Scones de queso',
  unidadesProducidas: 12,
  cantidadPorVenta: 3,
  precioPorVenta: 180,
  ingredientes: [
    { ingredienteId: 'harina', nombre: 'Harina 000', cantidad: 500, unidad: 'g' },
    { ingredienteId: 'levadura', nombre: 'Levadura seca', cantidad: 7, unidad: 'g' },
    { ingredienteId: 'sal', nombre: 'Sal fina', cantidad: 5, unidad: 'g' },
  ],
  otrosCostos: [
    { concepto: 'Gas del horno', monto: 40 },
    { concepto: 'Bolsitas', monto: 60 },
    { concepto: 'Limpieza', monto: 30 },
  ],
}

const catalogo = {
  harina: { cantidad: 1000, unidad: 'g', precio: 62 },
  levadura: { cantidad: 500, unidad: 'g', precio: 180 },
  sal: { cantidad: 1000, unidad: 'g', precio: 35 },
}

describe('factorConversion', () => {
  it('12 → 30 da 2,5', () => {
    expect(factorConversion(30, 12)).toBeCloseTo(2.5)
  })

  it('achicar da menos de 1', () => {
    expect(factorConversion(6, 12)).toBe(0.5)
  })

  it('devuelve 0 si falta el rendimiento original (no divide por cero)', () => {
    expect(factorConversion(30, 0)).toBe(0)
    expect(factorConversion(30, undefined)).toBe(0)
  })

  it('devuelve 0 con valores absurdos en vez de romper', () => {
    expect(factorConversion(-5, 12)).toBe(0)
    expect(factorConversion('hola', 12)).toBe(0)
  })
})

describe('tandasNecesarias', () => {
  it('30 unidades con horno de 12 son 3 horneadas, no 2,5', () => {
    expect(tandasNecesarias(30, 12)).toBe(3)
  })

  it('24 con horno de 12 son exactamente 2', () => {
    expect(tandasNecesarias(24, 12)).toBe(2)
  })

  it('13 con horno de 12 ya son 2 (por una unidad)', () => {
    expect(tandasNecesarias(13, 12)).toBe(2)
  })
})

describe('redondearCantidad', () => {
  it('deja números de cocina, no decimales infinitos', () => {
    expect(redondearCantidad(1250.0000001)).toBe(1250)
    expect(redondearCantidad(17.5)).toBe(17.5)
    expect(redondearCantidad(2.333333)).toBe(2.33)
    expect(redondearCantidad(0.166666)).toBe(0.167)
  })

  it('aguanta basura', () => {
    expect(redondearCantidad('x')).toBe(0)
    expect(redondearCantidad(null)).toBe(0)
  })
})

describe('modoSugerido', () => {
  it('reconoce gas y luz como costo por horneada', () => {
    expect(modoSugerido('Gas del horno')).toBe(POR_TANDA)
    expect(modoSugerido('Luz')).toBe(POR_TANDA)
    expect(modoSugerido('Supergás')).toBe(POR_TANDA)
  })

  it('reconoce la limpieza como costo fijo', () => {
    expect(modoSugerido('Limpieza')).toBe(FIJO)
    expect(modoSugerido('Alquiler del molde')).toBe(FIJO)
  })

  it('ante la duda, proporcional', () => {
    expect(modoSugerido('Bolsitas')).toBe(PROPORCIONAL)
    expect(modoSugerido('Mi tiempo')).toBe(PROPORCIONAL)
    expect(modoSugerido('')).toBe(PROPORCIONAL)
  })
})

describe('escalarReceta — ingredientes', () => {
  it('multiplica cada ingrediente por el factor', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 24 })
    expect(e.ingredientes[0].cantidad).toBe(1000) // 500 × 2
    expect(e.ingredientes[1].cantidad).toBe(14) // 7 × 2
  })

  it('guarda la cantidad original para poder mostrarla al lado', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 24 })
    expect(e.ingredientes[0].cantidadOriginal).toBe(500)
  })

  it('con factor 2,5 redondea a algo medible', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 30 })
    expect(e.ingredientes[0].cantidad).toBe(1250)
    expect(e.ingredientes[1].cantidad).toBe(17.5)
  })

  it('NO toca la receta original', () => {
    escalarReceta(receta, { unidadesDeseadas: 30 })
    expect(receta.ingredientes[0].cantidad).toBe(500)
    expect(receta.unidadesProducidas).toBe(12)
  })

  it('el tamaño de la venta no cambia al escalar', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 36 })
    expect(e.cantidadPorVenta).toBe(3)
    expect(e.precioPorVenta).toBe(180)
  })
})

describe('escalarReceta — otros costos (lo que un multiplicador ingenuo hace mal)', () => {
  it('las bolsitas SÍ se multiplican', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 24 })
    const bolsitas = e.otrosCostos.find((o) => o.concepto === 'Bolsitas')
    expect(bolsitas.monto).toBe(120) // 60 × 2
  })

  it('la limpieza NO se multiplica', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 24 })
    const limpieza = e.otrosCostos.find((o) => o.concepto === 'Limpieza')
    expect(limpieza.monto).toBe(30)
  })

  it('🔑 el gas se duplica al pasar de 1 a 2 horneadas', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 24, unidadesPorTanda: 12 })
    const gas = e.otrosCostos.find((o) => o.concepto === 'Gas del horno')
    expect(gas.monto).toBe(80)
  })

  it('🔑 el gas NO cambia si la tanda más grande entra en la misma horneada', () => {
    // El horno aguanta 20; paso de 12 a 18 → sigue siendo UNA horneada.
    const e = escalarReceta(receta, { unidadesDeseadas: 18, unidadesPorTanda: 20 })
    const gas = e.otrosCostos.find((o) => o.concepto === 'Gas del horno')
    expect(gas.monto).toBe(40)
  })

  it('🔑 30 unidades con horno de 12 son 3 horneadas: el gas se triplica, no ×2,5', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 30, unidadesPorTanda: 12 })
    const gas = e.otrosCostos.find((o) => o.concepto === 'Gas del horno')
    expect(gas.monto).toBe(120) // 40 × 3, NO 40 × 2,5 = 100
  })

  it('el modo se puede forzar a mano', () => {
    const e = escalarReceta(receta, { unidadesDeseadas: 24, modos: { 0: FIJO } })
    expect(e.otrosCostos[0].monto).toBe(40)
    expect(e.otrosCostos[0].modo).toBe(FIJO)
  })
})

describe('simularEscalado — los números que ve la persona', () => {
  it('duplicar la tanda baja el costo por unidad (porque la limpieza no se duplica)', () => {
    const sim = simularEscalado(receta, catalogo, {
      unidadesDeseadas: 24,
      unidadesPorTanda: 24, // entra todo en una horneada
    })
    expect(sim.resultado.costoPorUnidad).toBeLessThan(sim.original.costoPorUnidad)
  })

  it('mantiene el original al lado para poder comparar', () => {
    const sim = simularEscalado(receta, catalogo, { unidadesDeseadas: 24 })
    expect(sim.original.unidadesProducidas).toBe(12)
    expect(sim.resultado.unidadesProducidas).toBe(24)
  })

  it('calcula bien las ventas posibles de la tanda grande', () => {
    const sim = simularEscalado(receta, catalogo, { unidadesDeseadas: 30 })
    expect(sim.resultado.ventasPosibles).toBe(10) // 30 / 3
  })

  it('el costo de ingredientes sí escala proporcional', () => {
    const sim = simularEscalado(receta, catalogo, { unidadesDeseadas: 24 })
    expect(sim.resultado.costoIngredientes).toBeCloseTo(sim.original.costoIngredientes * 2, 1)
  })

  it('con factor 1 no cambia nada', () => {
    const sim = simularEscalado(receta, catalogo, { unidadesDeseadas: 12 })
    expect(sim.resultado.costoTotal).toBeCloseTo(sim.original.costoTotal, 2)
    expect(sim.avisos).toHaveLength(0)
  })
})

describe('avisos — que sean honestos y pertinentes', () => {
  it('sin escalado no molesta con carteles', () => {
    expect(avisosDeEscalado(receta, 1)).toHaveLength(0)
  })

  it('al duplicar avisa que el tiempo de horno no se multiplica', () => {
    const avisos = avisosDeEscalado(receta, 2)
    expect(avisos.map((a) => a.clave)).toContain('tiempo')
  })

  it('detecta la levadura y avisa', () => {
    const avisos = avisosDeEscalado(receta, 2)
    expect(avisos.map((a) => a.clave)).toContain('leudantes')
  })

  it('detecta la sal y avisa sobre los condimentos', () => {
    const avisos = avisosDeEscalado(receta, 2)
    expect(avisos.map((a) => a.clave)).toContain('condimentos')
  })

  it('NO avisa de condimentos si la receta no tiene', () => {
    const sinSal = {
      ...receta,
      ingredientes: [{ nombre: 'Harina 000', cantidad: 500, unidad: 'g' }],
    }
    expect(avisosDeEscalado(sinSal, 2).map((a) => a.clave)).not.toContain('condimentos')
  })

  it('al multiplicar por 3 o más avisa del cambio de preparación', () => {
    expect(avisosDeEscalado(receta, 3).map((a) => a.clave)).toContain('volumen')
  })

  it('al achicar avisa del problema del medio huevo', () => {
    const avisos = avisosDeEscalado(receta, 0.5)
    expect(avisos.map((a) => a.clave)).toContain('achicar')
    expect(avisos.map((a) => a.clave)).not.toContain('tiempo')
  })
})
