import { describe, it, expect } from 'vitest'
import {
  cerrarCaja,
  cuentaDelPedido,
  diaDe,
  enRango,
  mejorYPeorDia,
  porDia,
  rangoDePeriodo,
} from './caja.js'
import { calcularReceta } from './costos.js'

// ------------------------------------------------------------
//  El escenario: una receta de scones con números redondos
//
//  Tanda de 24 scones. Ingredientes $240, gas $48, mi tiempo $120.
//  Bolsitas de 3 → 8 ventas por tanda.
//
//  Por venta (bolsita de 3):
//    reponer  240/24*3 = $30
//    gastos    48/24*3 = $6
//    trabajo  120/24*3 = $15
//    costo total       = $51
//  Vendida a $100 → ganancia $49 por bolsita.
// ------------------------------------------------------------

const catalogo = {
  harina: { cantidad: 1000, unidad: 'g', precio: 240 },
}

const scones = {
  id: 'scones',
  titulo: 'Scones de queso',
  ingredientes: [{ ingredienteId: 'harina', nombre: 'Harina', cantidad: 1000, unidad: 'g' }],
  otrosCostos: [
    { concepto: 'Gas', monto: 48 },
    { concepto: 'Mi tiempo', monto: 120 },
  ],
  unidadesProducidas: 24,
  cantidadPorVenta: 3,
  precioPorVenta: 100,
}

const recetas = [scones]

const ped = (extra = {}) => ({
  id: 'p1',
  cliente: 'Luisina',
  items: [{ producto: 'Scones de queso', recetaId: 'scones', cantidad: 2, precioUnitario: 100 }],
  total: 200,
  estado: 'cobrado',
  fechaEntrega: '2026-09-02',
  pagado: 200,
  dejarAFavor: false,
  saldoUsado: 0,
  ...extra,
})

// ============================================================
//  La receta se abre bien en tres partes
// ============================================================
describe('El costo de una venta, abierto en tres', () => {
  const c = calcularReceta(scones, catalogo)

  it('reponer, gastos y trabajo salen como se espera', () => {
    expect(c.ingredientesPorVenta).toBeCloseTo(30, 6)
    expect(c.gastosPorVenta).toBeCloseTo(6, 6)
    expect(c.tiempoPorVenta).toBeCloseTo(15, 6)
  })

  // Si esto se rompe, el cierre del día pierde o inventa plata.
  it('🔴 las tres partes suman exactamente el costo de la venta', () => {
    expect(c.ingredientesPorVenta + c.gastosPorVenta + c.tiempoPorVenta).toBeCloseTo(
      c.costoPorVenta,
      6
    )
  })

  it('"Mi tiempo" se reconoce como trabajo y el gas no', () => {
    expect(c.costoTiempo).toBe(120)
    expect(c.costoGastos).toBe(48)
    expect(c.costoTiempo + c.costoGastos).toBe(c.costoOtros)
  })
})

// ============================================================
//  Un pedido
// ============================================================
describe('La cuenta de un pedido', () => {
  it('dos bolsitas: $200 vendidos, $60 a reponer, $98 de ganancia', () => {
    const c = cuentaDelPedido(ped(), recetas, catalogo)
    expect(c.vendido).toBe(200)
    expect(c.reponer).toBe(60)
    expect(c.gastos).toBe(12)
    expect(c.trabajo).toBe(30)
    expect(c.ganancia).toBe(98)
  })

  it('🔴 las cuatro partes suman lo vendido', () => {
    const c = cuentaDelPedido(ped(), recetas, catalogo)
    expect(c.reponer + c.gastos + c.trabajo + c.ganancia).toBeCloseTo(c.vendido, 6)
  })

  it('un producto escrito a mano se cuenta aparte, sin inventarle costo', () => {
    const c = cuentaDelPedido(
      ped({
        items: [{ producto: 'Torta de cumpleaños', recetaId: '', cantidad: 1, precioUnitario: 900 }],
        total: 900,
      }),
      recetas,
      catalogo
    )
    expect(c.vendido).toBe(900)
    expect(c.sinReceta).toBe(900)
    expect(c.reponer).toBe(0)
    // Y sobre todo: NO lo cuenta como ganancia.
    expect(c.ganancia).toBe(0)
  })

  it('mezcla de receta y producto suelto: separa las dos cosas', () => {
    const c = cuentaDelPedido(
      ped({
        items: [
          { producto: 'Scones', recetaId: 'scones', cantidad: 2, precioUnitario: 100 },
          { producto: 'Torta', recetaId: '', cantidad: 1, precioUnitario: 900 },
        ],
        total: 1100,
      }),
      recetas,
      catalogo
    )
    expect(c.vendido).toBe(1100)
    expect(c.conCosto).toBe(200)
    expect(c.sinReceta).toBe(900)
    expect(c.ganancia).toBe(98)
  })

  it('una receta sin rinde cargado no aporta costo inventado', () => {
    const rota = [{ ...scones, id: 'rota', unidadesProducidas: 0, cantidadPorVenta: 0 }]
    const c = cuentaDelPedido(
      ped({ items: [{ producto: 'X', recetaId: 'rota', cantidad: 2, precioUnitario: 100 }] }),
      rota,
      catalogo
    )
    expect(c.sinReceta).toBe(200)
    expect(c.ganancia).toBe(0)
  })

  it('separa lo cobrado de lo que te deben', () => {
    const c = cuentaDelPedido(ped({ estado: 'entregado', pagado: 50 }), recetas, catalogo)
    expect(c.vendido).toBe(200)
    expect(c.cobrado).toBe(50)
    expect(c.deben).toBe(150)
  })

  it('lo entregado y sin pagar sigue costando la mercadería', () => {
    // Esto importa: aunque no te haya pagado, la harina ya se fue.
    const c = cuentaDelPedido(ped({ estado: 'entregado', pagado: 0 }), recetas, catalogo)
    expect(c.cobrado).toBe(0)
    expect(c.reponer).toBe(60)
  })
})

// ============================================================
//  El cierre
// ============================================================
describe('Cierre del día', () => {
  const pedidos = [
    ped({ id: 'a', fechaEntrega: '2026-09-02' }),
    ped({ id: 'b', fechaEntrega: '2026-09-02', estado: 'entregado', pagado: 0 }),
    ped({ id: 'c', fechaEntrega: '2026-09-01' }),
    ped({ id: 'd', fechaEntrega: '2026-09-02', estado: 'pendiente', pagado: 0 }),
  ]

  it('suma solo el día pedido', () => {
    const c = cerrarCaja(pedidos, recetas, catalogo, { desde: '2026-09-02', hasta: '2026-09-02' })
    expect(c.cantidad).toBe(2)
    expect(c.vendido).toBe(400)
  })

  // Un pedido que ni hiciste no es plata del día.
  it('🔴 los pendientes NO entran en el cierre', () => {
    const c = cerrarCaja(pedidos, recetas, catalogo, { desde: '2026-09-02', hasta: '2026-09-02' })
    expect(c.lineas.some((l) => l.pedido.id === 'd')).toBe(false)
  })

  it('reparte la plata en las cuatro partes', () => {
    const c = cerrarCaja(pedidos, recetas, catalogo, { desde: '2026-09-02', hasta: '2026-09-02' })
    expect(c.reponer).toBe(120)
    expect(c.gastos).toBe(24)
    expect(c.trabajo).toBe(60)
    expect(c.ganancia).toBe(196)
    expect(c.reponer + c.gastos + c.trabajo + c.ganancia).toBeCloseTo(c.vendido, 6)
  })

  it('cobrado y deben se llevan por separado', () => {
    const c = cerrarCaja(pedidos, recetas, catalogo, { desde: '2026-09-02', hasta: '2026-09-02' })
    expect(c.cobrado).toBe(200)
    expect(c.deben).toBe(200)
  })

  it('sin rango, cuenta todo', () => {
    expect(cerrarCaja(pedidos, recetas, catalogo).cantidad).toBe(3)
  })

  it('un día sin nada no explota', () => {
    const c = cerrarCaja(pedidos, recetas, catalogo, { desde: '2020-01-01', hasta: '2020-01-01' })
    expect(c.cantidad).toBe(0)
    expect(c.ganancia).toBe(0)
    expect(c.cobertura).toBe(100)
  })

  it('avisa qué parte de lo vendido tiene costo conocido', () => {
    const c = cerrarCaja(
      [ped({ items: [{ producto: 'X', recetaId: '', cantidad: 1, precioUnitario: 200 }] })],
      recetas,
      catalogo
    )
    expect(c.cobertura).toBe(0)
    expect(c.hayProductosSinReceta).toBe(true)
  })
})

// ============================================================
//  Los períodos
// ============================================================
describe('Períodos', () => {
  it('hoy es un solo día', () => {
    expect(rangoDePeriodo('hoy', '2026-09-02')).toEqual({
      desde: '2026-09-02',
      hasta: '2026-09-02',
    })
  })

  it('todo no tiene límites', () => {
    expect(rangoDePeriodo('todo', '2026-09-02')).toEqual({ desde: '', hasta: '' })
  })

  it('el mes va del 1 al último día', () => {
    expect(rangoDePeriodo('mes', '2026-09-15')).toEqual({
      desde: '2026-09-01',
      hasta: '2026-09-30',
    })
  })

  it('febrero de un año bisiesto termina el 29', () => {
    expect(rangoDePeriodo('mes', '2028-02-10').hasta).toBe('2028-02-29')
  })

  it('la semana arranca el lunes', () => {
    // 2026-09-02 es miércoles.
    expect(rangoDePeriodo('semana', '2026-09-02')).toEqual({
      desde: '2026-08-31',
      hasta: '2026-09-06',
    })
  })

  // getDay() da 0 el domingo: sin corregirlo, el domingo se tomaría a
  // sí mismo como lunes y el cierre de la semana daría un solo día.
  it('🔴 el domingo pertenece a la semana que ya arrancó', () => {
    // 2026-09-06 es domingo.
    expect(rangoDePeriodo('semana', '2026-09-06')).toEqual({
      desde: '2026-08-31',
      hasta: '2026-09-06',
    })
  })

  it('el lunes es el primer día de su propia semana', () => {
    expect(rangoDePeriodo('semana', '2026-08-31').desde).toBe('2026-08-31')
  })

  it('enRango es inclusivo en las dos puntas', () => {
    const r = { desde: '2026-09-01', hasta: '2026-09-30' }
    expect(enRango('2026-09-01', r)).toBe(true)
    expect(enRango('2026-09-30', r)).toBe(true)
    expect(enRango('2026-08-31', r)).toBe(false)
    expect(enRango('', r)).toBe(false)
  })
})

describe('El día de un pedido', () => {
  it('usa la fecha de entrega', () => {
    expect(diaDe(ped({ fechaEntrega: '2026-09-02' }))).toBe('2026-09-02')
  })

  it('sin fecha de entrega, usa cuándo se anotó, en hora local', () => {
    expect(diaDe(ped({ fechaEntrega: '', creadoEn: new Date(2026, 8, 2) }))).toBe('2026-09-02')
  })
})

// ============================================================
//  El registro largo
// ============================================================
describe('Registro día por día', () => {
  const pedidos = [
    ped({ id: 'a', fechaEntrega: '2026-09-01' }),
    ped({ id: 'b', fechaEntrega: '2026-09-02' }),
    ped({ id: 'c', fechaEntrega: '2026-09-02' }),
  ]

  it('agrupa por día, del más nuevo al más viejo', () => {
    const dias = porDia(pedidos, recetas, catalogo)
    expect(dias.map((d) => d.dia)).toEqual(['2026-09-02', '2026-09-01'])
    expect(dias[0].cantidad).toBe(2)
  })

  it('cada día trae su propio reparto', () => {
    const dias = porDia(pedidos, recetas, catalogo)
    expect(dias[0].vendido).toBe(400)
    expect(dias[1].vendido).toBe(200)
  })

  it('compara el mejor con el peor', () => {
    const c = mejorYPeorDia(porDia(pedidos, recetas, catalogo))
    expect(c.mejor.dia).toBe('2026-09-02')
    expect(c.peor.dia).toBe('2026-09-01')
  })

  it('con un solo día no compara nada', () => {
    expect(mejorYPeorDia(porDia([ped()], recetas, catalogo))).toBe(null)
  })
})
