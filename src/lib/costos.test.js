import { describe, it, expect } from 'vitest'
import { precioPorUnidadBase, costoDeLinea, calcularReceta, precioParaGanancia } from './costos.js'

const harina = { cantidad: 1000, unidad: 'g', precio: 49 }   // 0.049 $/g
const aceite = { cantidad: 1, unidad: 'l', precio: 120 }     // 0.12 $/ml
const huevos = { cantidad: 12, unidad: 'unidad', precio: 180 } // 15 $/unidad

describe('precioPorUnidadBase', () => {
  it('calcula el precio por gramo', () => {
    expect(precioPorUnidadBase(harina)).toBeCloseTo(0.049, 6)
  })

  it('convierte litros a mililitros', () => {
    expect(precioPorUnidadBase(aceite)).toBeCloseTo(0.12, 6)
  })

  it('maneja unidades sueltas', () => {
    expect(precioPorUnidadBase(huevos)).toBeCloseTo(15, 6)
  })

  it('devuelve 0 si los datos son inválidos', () => {
    expect(precioPorUnidadBase({ cantidad: 0, unidad: 'g', precio: 49 })).toBe(0)
    expect(precioPorUnidadBase(null)).toBe(0)
  })
})

describe('costoDeLinea', () => {
  it('cobra solo lo usado', () => {
    expect(costoDeLinea({ cantidad: 500, unidad: 'g' }, harina)).toBeCloseTo(24.5, 6)
  })

  it('permite mezclar kg con g', () => {
    expect(costoDeLinea({ cantidad: 0.5, unidad: 'kg' }, harina)).toBeCloseTo(24.5, 6)
  })

  it('devuelve 0 si las unidades no son compatibles', () => {
    expect(costoDeLinea({ cantidad: 100, unidad: 'ml' }, harina)).toBe(0)
  })
})

describe('calcularReceta', () => {
  const catalogo = { harina, aceite, huevos }

  const receta = {
    ingredientes: [
      { ingredienteId: 'harina', cantidad: 1000, unidad: 'g' }, // 49
      { ingredienteId: 'aceite', cantidad: 100, unidad: 'ml' }, // 12
      { ingredienteId: 'huevos', cantidad: 2, unidad: 'unidad' }, // 30
    ],
    unidadesProducidas: 24,
    cantidadPorVenta: 3,
    precioPorVenta: 60,
  }

  const r = calcularReceta(receta, catalogo)

  it('suma el costo total', () => {
    expect(r.costoTotal).toBeCloseTo(91, 6)
  })

  it('calcula el costo por unidad', () => {
    expect(r.costoPorUnidad).toBeCloseTo(91 / 24, 6)
  })

  it('calcula ventas posibles y sobrantes', () => {
    expect(r.ventasPosibles).toBe(8)
    expect(r.sobrantes).toBe(0)
  })

  it('deja sobrantes cuando no divide exacto', () => {
    const s = calcularReceta({ ...receta, unidadesProducidas: 25 }, catalogo)
    expect(s.ventasPosibles).toBe(8)
    expect(s.sobrantes).toBe(1)
  })

  it('calcula ganancia por venta y total', () => {
    const costoPorVenta = (91 / 24) * 3
    expect(r.costoPorVenta).toBeCloseTo(costoPorVenta, 6)
    expect(r.gananciaPorVenta).toBeCloseTo(60 - costoPorVenta, 6)
    expect(r.gananciaTotal).toBeCloseTo((60 - costoPorVenta) * 8, 6)
  })

  it('calcula porcentaje sobre costo y margen sobre venta', () => {
    const costoPorVenta = (91 / 24) * 3 // 11.375
    expect(r.porcentajeSobreCosto).toBeCloseTo(((60 - costoPorVenta) / costoPorVenta) * 100, 4)
    expect(r.margenSobreVenta).toBeCloseTo(((60 - costoPorVenta) / 60) * 100, 4)
  })

  it('avisa cuando faltan datos', () => {
    const sinDatos = calcularReceta({ ...receta, unidadesProducidas: 0 }, catalogo)
    expect(sinDatos.faltanDatos).toBe(true)
    expect(sinDatos.costoPorUnidad).toBe(0)
  })

  it('avisa si se pierde plata', () => {
    const barato = calcularReceta({ ...receta, precioPorVenta: 5 }, catalogo)
    expect(barato.pierdePlata).toBe(true)
  })

  it('marca ingredientes que ya no existen', () => {
    const roto = calcularReceta(
      { ...receta, ingredientes: [{ ingredienteId: 'fantasma', cantidad: 10, unidad: 'g' }] },
      catalogo
    )
    expect(roto.hayIngredientesRotos).toBe(true)
    expect(roto.costoTotal).toBe(0)
  })

  it('no explota con una receta vacía', () => {
    const vacia = calcularReceta({}, {})
    expect(vacia.costoTotal).toBe(0)
    expect(vacia.ventasPosibles).toBe(0)
  })
})

describe('precioParaGanancia', () => {
  it('devuelve el precio para el porcentaje pedido', () => {
    expect(precioParaGanancia(100, 60)).toBeCloseTo(160, 6)
  })
})
