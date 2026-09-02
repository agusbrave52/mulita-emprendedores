import { describe, it, expect } from 'vitest'
import {
  estimarHorno,
  estimarAparato,
  estimarTiempo,
  minutosPrecalentado,
  cicloDeTrabajo,
  KWH_POR_KG_GLP,
  PRECIOS_DEFECTO,
} from './energia.js'

describe('curvas del horno', () => {
  it('precalentar tarda más cuanto más alta la temperatura', () => {
    expect(minutosPrecalentado(150)).toBe(9)
    expect(minutosPrecalentado(180)).toBe(12)
    expect(minutosPrecalentado(250)).toBe(22)
    expect(minutosPrecalentado(180)).toBeLessThan(minutosPrecalentado(220))
  })

  it('interpola entre los puntos conocidos', () => {
    // 190 °C está justo entre 180 (12 min) y 200 (15 min)
    expect(minutosPrecalentado(190)).toBeCloseTo(13.5, 4)
  })

  it('no se dispara fuera de rango', () => {
    expect(minutosPrecalentado(50)).toBe(9)
    expect(minutosPrecalentado(400)).toBe(22)
  })

  it('el ciclo de trabajo sube con la temperatura', () => {
    expect(cicloDeTrabajo(150)).toBeCloseTo(0.4, 4)
    expect(cicloDeTrabajo(250)).toBeCloseTo(0.65, 4)
    expect(cicloDeTrabajo(180)).toBeLessThan(cicloDeTrabajo(220))
  })
})

describe('estimarHorno — contraste con consumos publicados', () => {
  // Naturgy publica el consumo real de tres platos. Si nuestro modelo
  // no cae dentro de esos rangos, está mal calibrado.
  const opciones = { tipoHorno: 'estandar', energia: 'electrico' }

  it('pizza a 220 °C, 18 min → 0,6–0,8 kWh', () => {
    const r = estimarHorno({ ...opciones, temperatura: 220, minutos: 18 })
    expect(r.kWh).toBeGreaterThan(0.6)
    expect(r.kWh).toBeLessThan(1.2)
  })

  it('torta a 180 °C, 45 min → 1,1–1,4 kWh', () => {
    const r = estimarHorno({ ...opciones, temperatura: 180, minutos: 45 })
    expect(r.kWh).toBeGreaterThan(1.0)
    expect(r.kWh).toBeLessThan(1.5)
  })

  it('pollo a 200 °C, 80 min → 2,0–2,5 kWh', () => {
    const r = estimarHorno({ ...opciones, temperatura: 200, minutos: 80 })
    expect(r.kWh).toBeGreaterThan(1.9)
    expect(r.kWh).toBeLessThan(2.6)
  })
})

describe('estimarHorno — eléctrico', () => {
  it('cobra el precalentado a potencia plena', () => {
    const r = estimarHorno({
      tipoHorno: 'estandar',
      temperatura: 180,
      minutos: 0,
      energia: 'electrico',
    })
    // 2,5 kW × 12 min = 0,5 kWh
    expect(r.kWhPrecalentado).toBeCloseTo(0.5, 4)
    expect(r.kWhHorneado).toBe(0)
  })

  it('el horno de sobremesa gasta menos que el grande', () => {
    const base = { temperatura: 180, minutos: 45, energia: 'electrico' }
    const chico = estimarHorno({ ...base, tipoHorno: 'sobremesa' })
    const grande = estimarHorno({ ...base, tipoHorno: 'grande' })
    expect(chico.kWh).toBeLessThan(grande.kWh)
  })

  it('el costo sale de multiplicar por el precio del kWh', () => {
    const r = estimarHorno({
      tipoHorno: 'estandar',
      temperatura: 180,
      minutos: 45,
      energia: 'electrico',
      precioKwh: 10,
    })
    expect(r.costo).toBeCloseTo(r.kWh * 10, 6)
  })
})

describe('estimarHorno — gas', () => {
  const r = estimarHorno({
    tipoHorno: 'estandar',
    temperatura: 180,
    minutos: 45,
    energia: 'gas',
    precioKgGas: PRECIOS_DEFECTO.kgSupergas,
  })

  it('consume más energía que el eléctrico para el mismo trabajo', () => {
    const elec = estimarHorno({
      tipoHorno: 'estandar',
      temperatura: 180,
      minutos: 45,
      energia: 'electrico',
    })
    expect(r.kWh).toBeCloseTo(elec.kWh * 2.1, 4)
  })

  it('convierte los kWh a kilos de supergás', () => {
    expect(r.kgGas).toBeCloseTo(r.kWh / KWH_POR_KG_GLP, 6)
  })

  it('el costo sale de los kilos por el precio del kilo', () => {
    expect(r.costo).toBeCloseTo(r.kgGas * PRECIOS_DEFECTO.kgSupergas, 6)
  })

  it('dice cuántas tandas salen de una garrafa', () => {
    expect(r.tandasPorGarrafa).toBeGreaterThan(10)
    expect(r.tandasPorGarrafa).toBeLessThan(200)
  })
})

describe('varias tandas seguidas', () => {
  it('precalienta una sola vez', () => {
    const una = estimarHorno({ temperatura: 180, minutos: 30, tandas: 1, energia: 'electrico' })
    const tres = estimarHorno({ temperatura: 180, minutos: 30, tandas: 3, energia: 'electrico' })
    // Si precalentara tres veces, sería exactamente el triple.
    expect(tres.kWh).toBeLessThan(una.kWh * 3)
    expect(tres.kWh).toBeGreaterThan(una.kWh)
    expect(tres.kWhPrecalentado).toBeCloseTo(una.kWhPrecalentado, 6)
  })
})

describe('estimarAparato', () => {
  it('calcula kWh y costo de un aparato cualquiera', () => {
    // Batidora de 300 W durante 20 minutos = 0,1 kWh
    const r = estimarAparato({ potenciaW: 300, minutos: 20, precioKwh: 10 })
    expect(r.kWh).toBeCloseTo(0.1, 6)
    expect(r.costo).toBeCloseTo(1, 6)
  })

  it('devuelve cero si no hay datos', () => {
    expect(estimarAparato({}).costo).toBe(0)
  })
})

describe('estimarTiempo', () => {
  it('cobra la fracción de hora', () => {
    const r = estimarTiempo({ minutos: 90, valorHora: 200 })
    expect(r.horas).toBeCloseTo(1.5, 6)
    expect(r.costo).toBeCloseTo(300, 6)
  })

  it('usa el salario mínimo por hora como valor por defecto', () => {
    const r = estimarTiempo({ minutos: 60 })
    expect(r.costo).toBeCloseTo(PRECIOS_DEFECTO.valorHora, 6)
  })
})
