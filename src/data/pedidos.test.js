import { describe, expect, it } from 'vitest'
import {
  clientesDePedidos,
  estaAtrasado,
  estadoDePago,
  filtrarPedidos,
  hoyISO,
  itemsDe,
  mesesConPedidos,
  nombreDeMes,
  ordenarPedidos,
  productosDePedidos,
  resumenItems,
  resumirPedidos,
  totalDeItems,
} from './pedidos.js'

// Set de prueba compartido por los filtros y los órdenes.
const P = [
  {
    id: 'a', cliente: 'Luisina', estado: 'pendiente', fechaEntrega: '2026-09-20',
    total: 1020, pagado: 0, nota: 'Sin nueces',
    items: [{ producto: 'Scones de queso', cantidad: 3, precioUnitario: 180 },
            { producto: 'Brownies', cantidad: 4, precioUnitario: 120 }],
  },
  {
    id: 'b', cliente: 'Marcela', estado: 'entregado', fechaEntrega: '2026-09-05',
    total: 450, pagado: 200, nota: '',
    items: [{ producto: 'Brownies', cantidad: 3, precioUnitario: 150 }],
  },
  {
    id: 'c', cliente: 'Ana', estado: 'cobrado', fechaEntrega: '2026-08-28',
    total: 2400, pagado: 2400, nota: 'Para el cumpleaños',
    items: [{ producto: 'Torta', cantidad: 1, precioUnitario: 2400 }],
  },
  {
    id: 'd', cliente: 'Luisina', estado: 'pendiente', fechaEntrega: '2026-09-01',
    total: 300, pagado: 0, nota: '',
    items: [{ producto: 'Scones de queso', cantidad: 2, precioUnitario: 150 }],
  },
  {
    id: 'e', cliente: 'Vecina', estado: 'pendiente', fechaEntrega: '2026-09-10',
    total: 600, pagado: 0, nota: '',
    items: [{ producto: 'Alfajores', cantidad: 6, precioUnitario: 100 }],
  },
]
const HOY = '2026-09-10'

// ============================================================
describe('itemsDe — varios productos por pedido', () => {
  it('devuelve la lista tal cual cuando el pedido ya la tiene', () => {
    const items = [{ producto: 'Scones', cantidad: 3, precioUnitario: 180 }]
    expect(itemsDe({ items })).toEqual(items)
  })

  it('🔑 los pedidos VIEJOS de un solo producto siguen andando', () => {
    // Antes los datos estaban sueltos en la raíz. Se los hace ver como
    // una lista de uno, así nada de lo ya anotado se rompe.
    const viejo = { producto: 'Scones', cantidad: 5, precioUnitario: 180, recetaId: 'r1' }
    expect(itemsDe(viejo)).toEqual([
      { producto: 'Scones', recetaId: 'r1', cantidad: 5, precioUnitario: 180 },
    ])
  })

  it('un pedido sin nada devuelve lista vacía, no explota', () => {
    expect(itemsDe({})).toEqual([])
    expect(itemsDe(null)).toEqual([])
  })
})

describe('totalDeItems', () => {
  it('suma todos los productos', () => {
    expect(
      totalDeItems([
        { cantidad: 3, precioUnitario: 180 },
        { cantidad: 4, precioUnitario: 120 },
      ])
    ).toBe(1020) // 540 + 480
  })

  it('lista vacía da 0', () => {
    expect(totalDeItems([])).toBe(0)
  })

  it('aguanta valores rotos sin devolver NaN', () => {
    expect(totalDeItems([{ cantidad: 'x', precioUnitario: null }, {}])).toBe(0)
  })

  it('redondea a centavos', () => {
    expect(totalDeItems([{ cantidad: 3, precioUnitario: 33.333 }])).toBe(100)
  })
})

describe('resumenItems', () => {
  it('arma la línea para la lista', () => {
    expect(
      resumenItems([
        { producto: 'Scones', cantidad: 3 },
        { producto: 'Brownies', cantidad: 4 },
      ])
    ).toBe('3 × Scones · 4 × Brownies')
  })

  it('saltea los que no tienen nombre', () => {
    expect(resumenItems([{ producto: '', cantidad: 3 }, { producto: 'Pan', cantidad: 1 }])).toBe(
      '1 × Pan'
    )
  })
})

// ============================================================
describe('estadoDePago', () => {
  it('paga con $1000 algo de $900: le devolvés $100', () => {
    const r = estadoDePago({ total: 900, pagado: 1000 })
    expect(r.vuelto).toBe(100)
    expect(r.debe).toBe(0)
    expect(r.aFavor).toBe(0)
    expect(r.saldado).toBe(true)
  })

  it('🔑 si sobra y NO se lo devolvés, le queda a favor', () => {
    const r = estadoDePago({ total: 900, pagado: 1000, dejarAFavor: true })
    expect(r.aFavor).toBe(100)
    expect(r.vuelto).toBe(0)
  })

  it('🔑 si paga de menos, QUEDA DEBIENDO (no es un vuelto negativo)', () => {
    const r = estadoDePago({ total: 900, pagado: 500 })
    expect(r.debe).toBe(400)
    expect(r.vuelto).toBe(0)
    expect(r.saldado).toBe(false)
  })

  it('paga justo: ni debe ni sobra', () => {
    const r = estadoDePago({ total: 900, pagado: 900 })
    expect(r).toMatchObject({ debe: 0, vuelto: 0, aFavor: 0, saldado: true })
  })

  it('🔑 un pedido recién anotado no es una alerta', () => {
    // Todavía no pagó nada y eso es lo normal: no hay nada que avisar.
    const r = estadoDePago({ total: 900, pagado: 0 })
    expect(r.debe).toBe(900)
    expect(r.hayAlgoQueAvisar).toBe(false)
  })

  it('pero un pago parcial SÍ es algo que avisar', () => {
    expect(estadoDePago({ total: 900, pagado: 500 }).hayAlgoQueAvisar).toBe(true)
  })

  it('y que sobre plata también', () => {
    expect(estadoDePago({ total: 900, pagado: 1000 }).hayAlgoQueAvisar).toBe(true)
  })

  it('redondea a centavos y no arrastra decimales raros', () => {
    expect(estadoDePago({ total: 333.33, pagado: 1000 }).vuelto).toBe(666.67)
  })

  it('aguanta valores rotos', () => {
    const r = estadoDePago({})
    expect(r).toMatchObject({ debe: 0, vuelto: 0, aFavor: 0, pagado: 0 })
  })
})

// ============================================================
describe('hoyISO', () => {
  it('🔑 arma la fecha en hora LOCAL, no en UTC', () => {
    // new Date().toISOString() en Uruguay (UTC−3) devuelve el día
    // siguiente después de las 21 h. Eso rompería "atrasados".
    const nochecita = new Date(2026, 8, 10, 23, 30) // 10 de setiembre, 23:30
    expect(hoyISO(nochecita)).toBe('2026-09-10')
  })

  it('rellena con ceros', () => {
    expect(hoyISO(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('estaAtrasado', () => {
  it('un pendiente con la fecha vencida está atrasado', () => {
    expect(estaAtrasado(P[3], HOY)).toBe(true) // pendiente del 01-09
  })

  it('un pendiente para más adelante no', () => {
    expect(estaAtrasado(P[0], HOY)).toBe(false) // pendiente del 20-09
  })

  it('🔑 uno ENTREGADO con fecha vieja no está atrasado', () => {
    // Ya lo hiciste. Si te deben plata eso lo dice "te deben",
    // que es otra cosa.
    expect(estaAtrasado(P[1], HOY)).toBe(false)
  })

  it('sin fecha no se puede saber, así que no', () => {
    expect(estaAtrasado({ estado: 'pendiente', fechaEntrega: '' }, HOY)).toBe(false)
  })
})

// ============================================================
describe('filtrarPedidos', () => {
  it('sin filtros devuelve todo', () => {
    expect(filtrarPedidos(P)).toHaveLength(5)
  })

  it('🔑 "de hoy" son los que se entregan hoy', () => {
    expect(filtrarPedidos(P, { soloHoy: true, hoy: HOY }).map((p) => p.id)).toEqual(['e'])
  })

  it('"de hoy" no depende del estado: entregado hoy sigue siendo de hoy', () => {
    const entregadoHoy = [{ ...P[4], id: 'f', estado: 'entregado' }]
    expect(filtrarPedidos(entregadoHoy, { soloHoy: true, hoy: HOY })).toHaveLength(1)
  })

  it('los pedidos sin fecha no entran en "de hoy"', () => {
    expect(filtrarPedidos([{ fechaEntrega: '' }], { soloHoy: true, hoy: HOY })).toEqual([])
  })

  it('busca en el cliente', () => {
    expect(filtrarPedidos(P, { texto: 'luisina' }).map((p) => p.id)).toEqual(['a', 'd'])
  })

  it('busca en los productos', () => {
    expect(filtrarPedidos(P, { texto: 'brownies' }).map((p) => p.id)).toEqual(['a', 'b'])
  })

  it('busca en la nota', () => {
    expect(filtrarPedidos(P, { texto: 'cumpleaños' }).map((p) => p.id)).toEqual(['c'])
  })

  it('🔑 la búsqueda ignora tildes y mayúsculas', () => {
    expect(filtrarPedidos(P, { texto: 'CUMPLEANOS' }).map((p) => p.id)).toEqual(['c'])
    expect(filtrarPedidos(P, { texto: 'ANA' }).map((p) => p.id)).toEqual(['c'])
  })

  it('filtra por producto exacto', () => {
    expect(filtrarPedidos(P, { producto: 'Scones de queso' }).map((p) => p.id)).toEqual(['a', 'd'])
  })

  it('filtra por cliente exacto', () => {
    expect(filtrarPedidos(P, { cliente: 'Marcela' }).map((p) => p.id)).toEqual(['b'])
  })

  it('filtra por estado', () => {
    expect(filtrarPedidos(P, { estado: 'pendiente' }).map((p) => p.id)).toEqual(['a', 'd', 'e'])
  })

  it('filtra por mes', () => {
    expect(filtrarPedidos(P, { mes: '2026-08' }).map((p) => p.id)).toEqual(['c'])
  })

  it('filtra por rango de fechas', () => {
    expect(
      filtrarPedidos(P, { desde: '2026-09-01', hasta: '2026-09-10' }).map((p) => p.id)
    ).toEqual(['b', 'd', 'e'])
  })

  it('los atrasados', () => {
    expect(filtrarPedidos(P, { soloAtrasados: true, hoy: HOY }).map((p) => p.id)).toEqual(['d'])
  })

  it('🔑 "me deben" es lo entregado sin cobrar o pagado a medias', () => {
    // NO entra el pendiente sin pagar: ese no es una deuda, es un
    // pedido que todavía ni hiciste.
    expect(filtrarPedidos(P, { soloDeben: true }).map((p) => p.id)).toEqual(['b'])
  })

  it('los filtros se combinan', () => {
    expect(
      filtrarPedidos(P, { cliente: 'Luisina', estado: 'pendiente', hasta: '2026-09-10' })
        .map((p) => p.id)
    ).toEqual(['d'])
  })

  it('aguanta lista vacía', () => {
    expect(filtrarPedidos([], { texto: 'x' })).toEqual([])
  })
})

// ============================================================
describe('ordenarPedidos', () => {
  it('por defecto, del más reciente al más viejo', () => {
    expect(ordenarPedidos(P).map((p) => p.id)).toEqual(['a', 'e', 'b', 'd', 'c'])
  })

  it('entrega más próxima primero', () => {
    expect(ordenarPedidos(P, 'entrega').map((p) => p.id)).toEqual(['c', 'd', 'b', 'e', 'a'])
  })

  it('los que no tienen fecha van al final, nunca primeros', () => {
    const conSinFecha = [...P, { id: 'z', cliente: 'X', fechaEntrega: '', total: 1 }]
    expect(ordenarPedidos(conSinFecha, 'entrega').at(-1).id).toBe('z')
  })

  it('del más caro al más barato', () => {
    expect(ordenarPedidos(P, 'caros').map((p) => p.id)).toEqual(['c', 'a', 'e', 'b', 'd'])
  })

  it('del más barato al más caro', () => {
    expect(ordenarPedidos(P, 'baratos').map((p) => p.id)).toEqual(['d', 'b', 'e', 'a', 'c'])
  })

  it('por cliente, alfabético y respetando los acentos', () => {
    expect(ordenarPedidos(P, 'cliente').map((p) => p.cliente)).toEqual([
      'Ana', 'Luisina', 'Luisina', 'Marcela', 'Vecina',
    ])
  })

  it('no toca el arreglo original', () => {
    const copia = [...P]
    ordenarPedidos(P, 'caros')
    expect(P).toEqual(copia)
  })
})

describe('productosDePedidos y clientesDePedidos', () => {
  it('lista los productos sin repetir y ordenados', () => {
    expect(productosDePedidos(P)).toEqual(['Alfajores', 'Brownies', 'Scones de queso', 'Torta'])
  })

  it('lista los clientes sin repetir', () => {
    expect(clientesDePedidos(P)).toEqual(['Ana', 'Luisina', 'Marcela', 'Vecina'])
  })

  it('no repite por diferencias de tilde o mayúscula', () => {
    const repes = [
      { cliente: 'Ana', items: [{ producto: 'Torta' }] },
      { cliente: 'ana', items: [{ producto: 'TORTA' }] },
    ]
    expect(clientesDePedidos(repes)).toHaveLength(1)
    expect(productosDePedidos(repes)).toHaveLength(1)
  })
})

describe('resumirPedidos', () => {
  const pedidos = [
    { total: 900, estado: 'pendiente', fechaEntrega: '2026-09-12' },
    { total: 450, estado: 'entregado', fechaEntrega: '2026-09-05' },
    { total: 360, estado: 'cobrado', fechaEntrega: '2026-09-01' },
    { total: 200, estado: 'cobrado', fechaEntrega: '2026-08-20' },
  ]

  it('separa por hacer, te deben y cobrado', () => {
    const r = resumirPedidos(pedidos)
    expect(r.porHacer).toBe(900)
    expect(r.porCobrar).toBe(450)
    expect(r.cobrado).toBe(560)
  })

  it('filtra por mes', () => {
    const r = resumirPedidos(pedidos, '2026-09')
    expect(r.cantidad).toBe(3)
    expect(r.cobrado).toBe(360)
  })

  it('sin pedidos da todo en cero', () => {
    const r = resumirPedidos([])
    expect(r).toMatchObject({ cantidad: 0, porHacer: 0, porCobrar: 0, cobrado: 0 })
  })
})

describe('mesesConPedidos', () => {
  it('lista los meses del más nuevo al más viejo, sin repetir', () => {
    expect(
      mesesConPedidos([
        { fechaEntrega: '2026-08-20' },
        { fechaEntrega: '2026-09-12' },
        { fechaEntrega: '2026-09-01' },
      ])
    ).toEqual(['2026-09', '2026-08'])
  })

  it('ignora los pedidos sin fecha', () => {
    expect(mesesConPedidos([{ fechaEntrega: '' }, { fechaEntrega: '2026-09-01' }])).toEqual([
      '2026-09',
    ])
  })
})

describe('nombreDeMes', () => {
  it('escribe el mes en castellano rioplatense', () => {
    // Ojo: con locale es-UY sale "setiembre", sin la p. Es la forma
    // que se usa acá, así que está bien: el test se adapta al país,
    // no al revés.
    expect(nombreDeMes('2026-09').toLowerCase()).toBe('setiembre de 2026')
  })

  it('aguanta basura', () => {
    expect(nombreDeMes('')).toBe('')
    expect(nombreDeMes('x')).toBe('x')
  })
})
