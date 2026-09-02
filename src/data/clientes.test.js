import { describe, it, expect } from 'vitest'
import {
  aporteAlSaldo,
  buscarFicha,
  claveCliente,
  clientesRecientes,
  fichaDeCliente,
  fichaSinPedido,
  nombreCanonico,
  nombresDeClientes,
  resumirClientes,
  saldoAplicable,
} from './clientes.js'
import { COBRADO, ENTREGADO, PENDIENTE, deudaDePedido, estadoDePago } from './pedidos.js'

// Molde de pedido: le rompemos una cosa por test.
const ped = (extra = {}) => ({
  id: 'p1',
  cliente: 'Luisina',
  items: [{ producto: 'Scones', recetaId: '', cantidad: 3, precioUnitario: 100 }],
  total: 300,
  estado: ENTREGADO,
  fechaEntrega: '2026-09-01',
  medioPago: 'efectivo',
  pagado: 300,
  dejarAFavor: false,
  saldoUsado: 0,
  nota: '',
  ...extra,
})

// ============================================================
//  Que dos formas de escribir el mismo nombre sean UN cliente
// ============================================================
describe('Un cliente es un nombre, escrito como sea', () => {
  it('ignora mayúsculas, tildes y espacios de sobra', () => {
    expect(claveCliente('Luisina')).toBe(claveCliente('  luisina '))
    expect(claveCliente('María')).toBe(claveCliente('maria'))
    expect(claveCliente('Ana  María')).toBe(claveCliente('ana maria'))
  })

  it('no confunde a dos personas distintas', () => {
    expect(claveCliente('Ana')).not.toBe(claveCliente('Ana María'))
  })

  it('un nombre vacío no es un cliente', () => {
    expect(claveCliente('   ')).toBe('')
  })

  // Este es EL test del pedido de Agustín: sin esto, escribir el nombre
  // distinto crea un cliente nuevo y la deuda se parte en dos.
  it('escribir "luisina" reusa la "Luisina" que ya existía', () => {
    expect(nombreCanonico('luisina', ['Luisina', 'Marcela'])).toBe('Luisina')
    expect(nombreCanonico('  MARCELA  ', ['Luisina', 'Marcela'])).toBe('Marcela')
  })

  it('un cliente nuevo conserva el nombre tal como se escribió', () => {
    expect(nombreCanonico('Rosita', ['Luisina'])).toBe('Rosita')
  })

  it('recorta los espacios del nombre nuevo', () => {
    expect(nombreCanonico('  Rosita  ', [])).toBe('Rosita')
  })
})

// ============================================================
//  Cuándo un pedido cuenta como deuda
// ============================================================
describe('La regla de la deuda', () => {
  it('entregado y sin pagar: te debe todo', () => {
    expect(deudaDePedido(ped({ estado: ENTREGADO, pagado: 0 }))).toBe(300)
  })

  it('entregado y pagado a medias: te debe el resto', () => {
    expect(deudaDePedido(ped({ estado: ENTREGADO, pagado: 200 }))).toBe(100)
  })

  // El más importante de todos. El botón de un toque marca cobrado sin
  // preguntar el monto: si esto contara, todos los clientes aparecerían
  // debiendo todo y la ficha no serviría para nada.
  it('🔴 COBRADO no debe nada, aunque nunca se haya escrito el monto', () => {
    expect(deudaDePedido(ped({ estado: COBRADO, pagado: 0 }))).toBe(0)
  })

  it('pendiente y sin pagar NO es deuda: ni lo hiciste todavía', () => {
    expect(deudaDePedido(ped({ estado: PENDIENTE, pagado: 0 }))).toBe(0)
  })

  it('pendiente con una seña que no alcanza SÍ es deuda', () => {
    expect(deudaDePedido(ped({ estado: PENDIENTE, pagado: 100 }))).toBe(200)
  })

  it('pagado justo: no debe nada', () => {
    expect(deudaDePedido(ped({ pagado: 300 }))).toBe(0)
  })

  it('pagado de más: tampoco debe nada', () => {
    expect(deudaDePedido(ped({ pagado: 400 }))).toBe(0)
  })
})

// ============================================================
//  El saldo a favor y cómo se gasta
// ============================================================
describe('Saldo a favor', () => {
  it('pagó de más y se lo dejó anotado: queda a favor', () => {
    const a = aporteAlSaldo(ped({ pagado: 400, dejarAFavor: true }))
    expect(a.aFavor).toBe(100)
    expect(a.deuda).toBe(0)
  })

  it('pagó de más y se lo devolviste: NO queda a favor, es vuelto', () => {
    const a = aporteAlSaldo(ped({ pagado: 400, dejarAFavor: false }))
    expect(a.aFavor).toBe(0)
  })

  it('el saldo usado baja lo que tiene que pagar hoy', () => {
    const pago = estadoDePago({ total: 300, pagado: 0, saldoUsado: 100 })
    expect(pago.aPagar).toBe(200)
    expect(pago.debe).toBe(200)
    expect(pago.saldoUsado).toBe(100)
  })

  it('con el saldo cubriendo todo, no pone nada y no debe nada', () => {
    const pago = estadoDePago({ total: 300, pagado: 0, saldoUsado: 300 })
    expect(pago.aPagar).toBe(0)
    expect(pago.debe).toBe(0)
  })

  it('no se puede usar más saldo que lo que sale el pedido', () => {
    const pago = estadoDePago({ total: 300, pagado: 0, saldoUsado: 500 })
    expect(pago.saldoUsado).toBe(300)
    expect(pago.aPagar).toBe(0)
  })

  it('saldoAplicable corta en el total del pedido', () => {
    expect(saldoAplicable(500, 300)).toBe(300)
    expect(saldoAplicable(120, 300)).toBe(120)
    expect(saldoAplicable(0, 300)).toBe(0)
    expect(saldoAplicable(-50, 300)).toBe(0)
  })
})

// ============================================================
//  La ficha: un número con signo
// ============================================================
describe('Ficha de cliente', () => {
  it('sin pedidos está en cero', () => {
    const f = fichaDeCliente('Rosita', [])
    expect(f.saldo).toBe(0)
    expect(f.alDia).toBe(true)
    expect(f.cantidad).toBe(0)
  })

  it('un pedido entregado sin pagar: te debe', () => {
    const f = fichaDeCliente('Luisina', [ped({ pagado: 0 })])
    expect(f.leDebe).toBe(300)
    expect(f.tieneAFavor).toBe(0)
    expect(f.saldo).toBe(-300)
    expect(f.alDia).toBe(false)
  })

  it('un pedido con vuelto dejado a favor: tiene a favor', () => {
    const f = fichaDeCliente('Luisina', [ped({ pagado: 400, dejarAFavor: true })])
    expect(f.tieneAFavor).toBe(100)
    expect(f.saldo).toBe(100)
  })

  // La razón de que el saldo sea UN número: nadie debe $300 y tiene
  // $120 a favor al mismo tiempo. Debe $180.
  it('🔴 deuda y saldo a favor se compensan en un solo número', () => {
    const f = fichaDeCliente('Luisina', [
      ped({ id: 'a', pagado: 0, total: 300 }), // debe 300
      ped({ id: 'b', total: 200, pagado: 320, dejarAFavor: true }), // a favor 120
    ])
    expect(f.saldo).toBe(-180)
    expect(f.leDebe).toBe(180)
    expect(f.tieneAFavor).toBe(0)
  })

  it('gastar el saldo lo deja en cero, no anotado para siempre', () => {
    const f = fichaDeCliente('Luisina', [
      ped({ id: 'a', total: 200, pagado: 320, dejarAFavor: true }), // +120
      ped({ id: 'b', total: 300, pagado: 180, saldoUsado: 120, estado: COBRADO }), // −120
    ])
    expect(f.saldo).toBe(0)
    expect(f.alDia).toBe(true)
  })

  it('suma cuánto te compró en total', () => {
    const f = fichaDeCliente('Luisina', [
      ped({ id: 'a', total: 300, estado: COBRADO }),
      ped({ id: 'b', total: 500, estado: COBRADO }),
    ])
    expect(f.comprado).toBe(800)
    expect(f.cantidad).toBe(2)
  })

  it('guarda la fecha del pedido más nuevo', () => {
    const f = fichaDeCliente('Luisina', [
      ped({ id: 'a', fechaEntrega: '2026-08-01' }),
      ped({ id: 'b', fechaEntrega: '2026-09-15' }),
    ])
    expect(f.ultima).toBe('2026-09-15')
  })

  it('sin fecha de entrega usa cuándo se anotó', () => {
    const f = fichaDeCliente('Luisina', [
      ped({ id: 'a', fechaEntrega: '', creadoEn: new Date(2026, 7, 20) }),
    ])
    expect(f.ultima).toBe('2026-08-20')
  })
})

// ============================================================
//  La lista de clientes
// ============================================================
describe('Lista de clientes', () => {
  const pedidos = [
    ped({ id: '1', cliente: 'Luisina', total: 300, pagado: 0, estado: ENTREGADO }),
    ped({ id: '2', cliente: 'luisina', total: 200, estado: COBRADO, pagado: 200 }),
    ped({ id: '3', cliente: 'Marcela', total: 200, pagado: 320, dejarAFavor: true }),
    ped({ id: '4', cliente: 'Ana', total: 500, estado: COBRADO, pagado: 500 }),
    ped({ id: '5', cliente: '   ', total: 100 }),
  ]

  it('junta las dos formas de escribir "Luisina" en una sola ficha', () => {
    const fichas = resumirClientes(pedidos)
    const luisina = buscarFicha(fichas, 'LUISINA')
    expect(luisina.cantidad).toBe(2)
    expect(luisina.comprado).toBe(500)
  })

  it('ignora los pedidos sin cliente', () => {
    expect(resumirClientes(pedidos)).toHaveLength(3)
  })

  // La feria del sábado no es una clienta.
  it('🔴 las ventas sueltas no arman ficha, ni con nombre escrito', () => {
    const conVenta = [
      ...pedidos,
      ped({ id: 'v1', tipo: 'venta', cliente: '', total: 400, estado: COBRADO, pagado: 400 }),
      ped({ id: 'v2', tipo: 'venta', cliente: 'Mostrador', total: 400, pagado: 0 }),
    ]
    const fichas = resumirClientes(conVenta)
    expect(fichas).toHaveLength(3)
    expect(buscarFicha(fichas, 'Mostrador')).toBe(null)
  })

  it('primero los que te deben, después los que tienen a favor, después el resto', () => {
    const fichas = resumirClientes(pedidos)
    expect(fichas.map((f) => f.nombre)).toEqual(['Luisina', 'Marcela', 'Ana'])
  })

  it('entre dos que te deben, primero la deuda más grande', () => {
    const fichas = resumirClientes([
      ped({ id: 'a', cliente: 'Chica', total: 80, pagado: 0, estado: ENTREGADO }),
      ped({ id: 'b', cliente: 'Grande', total: 3000, pagado: 0, estado: ENTREGADO }),
    ])
    expect(fichas.map((f) => f.nombre)).toEqual(['Grande', 'Chica'])
  })

  it('buscarFicha devuelve null si nunca le vendiste', () => {
    expect(buscarFicha(resumirClientes(pedidos), 'Rosita')).toBe(null)
    expect(buscarFicha(resumirClientes(pedidos), '')).toBe(null)
  })

  it('los nombres salen como ella los escribió la primera vez', () => {
    expect(nombresDeClientes(resumirClientes(pedidos))).toContain('Luisina')
  })

  it('los recientes vienen por fecha, no por cuánto compraron', () => {
    const recientes = clientesRecientes(
      [
        ped({ id: 'a', cliente: 'Vieja', total: 9000, fechaEntrega: '2026-01-01' }),
        ped({ id: 'b', cliente: 'Nueva', total: 100, fechaEntrega: '2026-09-20' }),
      ],
      2
    )
    expect(recientes[0].nombre).toBe('Nueva')
  })

  it('los recientes respetan el tope', () => {
    const muchos = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((c, i) =>
      ped({ id: c, cliente: c, fechaEntrega: `2026-09-0${i + 1}` })
    )
    expect(clientesRecientes(muchos, 6)).toHaveLength(6)
  })
})

// ============================================================
//  Editar un pedido no puede contar su propia plata dos veces
// ============================================================
describe('Al editar un pedido, su saldo no se cuenta a sí mismo', () => {
  const pedidos = [
    ped({ id: 'viejo', cliente: 'Luisina', total: 200, pagado: 320, dejarAFavor: true }),
    ped({ id: 'actual', cliente: 'Luisina', total: 300, pagado: 0, estado: ENTREGADO }),
  ]

  it('🔴 el saldo previo excluye el pedido que se está editando', () => {
    // Mirando los dos, Luisina debe 180. Pero mientras edito "actual",
    // lo que traía de antes era +120 a favor.
    expect(fichaDeCliente('Luisina', pedidos).saldo).toBe(-180)
    expect(fichaSinPedido(pedidos, 'Luisina', 'actual').saldo).toBe(120)
  })

  it('para un pedido nuevo (sin id) mira todo lo anterior', () => {
    expect(fichaSinPedido(pedidos, 'Luisina', undefined).saldo).toBe(-180)
  })

  it('un cliente nuevo arranca en cero', () => {
    expect(fichaSinPedido(pedidos, 'Rosita', undefined).saldo).toBe(0)
  })
})
