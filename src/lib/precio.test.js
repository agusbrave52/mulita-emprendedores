import { describe, it, expect } from 'vitest'
import {
  SOBRE_COSTO,
  SOBRE_VENTA,
  margenesDe,
  pasoDeRedondeo,
  precioParaMargen,
  precioPorUnidad,
  redondearPrecio,
  sugerirPrecio,
} from './precio.js'

// ============================================================
//  El ejemplo del comentario del archivo, hecho test
// ============================================================
describe('La trampa del "50%"', () => {
  it('50% sobre el costo: cuesta $100, cobro $150', () => {
    expect(precioParaMargen(100, 50, SOBRE_COSTO)).toBe(150)
  })

  it('50% de lo que cobro: cuesta $100, cobro $200', () => {
    expect(precioParaMargen(100, 50, SOBRE_VENTA)).toBe(200)
  })

  // El mismo número, el doble de ganancia. Es LA razón de que la
  // pantalla muestre los dos.
  it('🔴 el mismo porcentaje da el doble de ganancia según qué signifique', () => {
    const a = margenesDe(100, precioParaMargen(100, 50, SOBRE_COSTO))
    const b = margenesDe(100, precioParaMargen(100, 50, SOBRE_VENTA))
    expect(a.ganancia).toBe(50)
    expect(b.ganancia).toBe(100)
  })
})

describe('precioParaMargen', () => {
  it('0% es vender al costo', () => {
    expect(precioParaMargen(250, 0, SOBRE_COSTO)).toBe(250)
    expect(precioParaMargen(250, 0, SOBRE_VENTA)).toBe(250)
  })

  it('100% sobre el costo es el doble', () => {
    expect(precioParaMargen(250, 100, SOBRE_COSTO)).toBe(500)
  })

  it('80% de lo que cobro: cuesta $100, cobro $500', () => {
    expect(precioParaMargen(100, 80, SOBRE_VENTA)).toBe(500)
  })

  it('🔴 el 100% del precio no puede ser ganancia: no hay respuesta', () => {
    expect(precioParaMargen(100, 100, SOBRE_VENTA)).toBe(null)
    expect(precioParaMargen(100, 140, SOBRE_VENTA)).toBe(null)
  })

  it('sin costo no hay precio que calcular', () => {
    expect(precioParaMargen(0, 50, SOBRE_COSTO)).toBe(null)
    expect(precioParaMargen(null, 50, SOBRE_COSTO)).toBe(null)
  })

  it('un porcentaje que no es número devuelve null y no NaN', () => {
    expect(precioParaMargen(100, 'mucho', SOBRE_COSTO)).toBe(null)
    expect(precioParaMargen(100, '', SOBRE_COSTO)).toBe(null)
  })

  it('redondea a dos decimales, sin colas de coma flotante', () => {
    expect(precioParaMargen(33.33, 30, SOBRE_COSTO)).toBe(43.33)
  })
})

// ============================================================
//  Ida y vuelta: lo que se calcula tiene que dar el % pedido
// ============================================================
describe('Ida y vuelta', () => {
  for (const p of [20, 45, 60, 100, 200]) {
    it(`sobre el costo al ${p}% vuelve a dar ${p}%`, () => {
      const precio = precioParaMargen(137, p, SOBRE_COSTO)
      expect(margenesDe(137, precio).sobreCosto).toBeCloseTo(p, 1)
    })
  }

  for (const p of [20, 45, 60, 90]) {
    it(`sobre la venta al ${p}% vuelve a dar ${p}%`, () => {
      const precio = precioParaMargen(137, p, SOBRE_VENTA)
      expect(margenesDe(137, precio).sobreVenta).toBeCloseTo(p, 1)
    })
  }
})

describe('margenesDe', () => {
  it('cuesta $100, cobro $150', () => {
    expect(margenesDe(100, 150)).toEqual({ ganancia: 50, sobreCosto: 50, sobreVenta: 33.33 })
  })

  it('vender por debajo del costo da ganancia y porcentajes negativos', () => {
    const m = margenesDe(100, 80)
    expect(m.ganancia).toBe(-20)
    expect(m.sobreCosto).toBe(-20)
    expect(m.sobreVenta).toBe(-25)
  })

  it('sin precio no explota', () => {
    expect(margenesDe(100, 0)).toEqual({ ganancia: -100, sobreCosto: -100, sobreVenta: 0 })
  })
})

// ============================================================
//  Redondeo: siempre para arriba
// ============================================================
describe('Precio de cartel', () => {
  it('el paso crece con el precio', () => {
    expect(pasoDeRedondeo(80)).toBe(5)
    expect(pasoDeRedondeo(383)).toBe(10)
    expect(pasoDeRedondeo(1500)).toBe(50)
    expect(pasoDeRedondeo(3800)).toBe(100)
  })

  // Para abajo se comería justo la ganancia que se acaba de calcular.
  it('🔴 redondea SIEMPRE para arriba', () => {
    expect(redondearPrecio(383.33)).toBe(390)
    expect(redondearPrecio(381)).toBe(390)
    expect(redondearPrecio(82.1)).toBe(85)
  })

  it('un precio ya redondo se queda igual', () => {
    expect(redondearPrecio(390)).toBe(390)
    expect(redondearPrecio(100)).toBe(100)
  })

  it('cero se queda en cero', () => {
    expect(redondearPrecio(0)).toBe(0)
    expect(redondearPrecio(-10)).toBe(0)
  })
})

// ============================================================
//  Lo que consume la pantalla
// ============================================================
describe('sugerirPrecio', () => {
  it('da el exacto, el redondeado y los dos porcentajes de cada uno', () => {
    const s = sugerirPrecio(255.55, 50, SOBRE_COSTO)
    expect(s.posible).toBe(true)
    expect(s.exacto).toBe(383.33)
    expect(s.redondeado).toBe(390)
    expect(s.conExacto.ganancia).toBe(127.78)
    expect(s.conRedondeado.ganancia).toBe(134.45)
  })

  // Redondear no es un detalle cosmético: son casi $7 por venta.
  it('redondear deja MÁS ganancia, nunca menos', () => {
    const s = sugerirPrecio(255.55, 50, SOBRE_COSTO)
    expect(s.conRedondeado.ganancia).toBeGreaterThan(s.conExacto.ganancia)
  })

  it('cuando no hay respuesta, explica por qué en castellano', () => {
    const s = sugerirPrecio(100, 100, SOBRE_VENTA)
    expect(s.posible).toBe(false)
    expect(s.exacto).toBe(null)
    expect(s.motivo).toContain('gratis')
  })

  it('sin costo cargado avisa que falta el costo', () => {
    const s = sugerirPrecio(0, 50, SOBRE_COSTO)
    expect(s.posible).toBe(false)
    expect(s.motivo).toContain('costo')
  })
})

describe('precioPorUnidad', () => {
  it('la bolsita de 3 a $390 son $130 cada uno', () => {
    expect(precioPorUnidad(390, 3)).toBe(130)
  })

  it('sin cantidad por venta devuelve 0 y no infinito', () => {
    expect(precioPorUnidad(390, 0)).toBe(0)
  })
})
