import { describe, expect, it } from 'vitest'
import { armarListaCompras, listaComoTexto } from './compras.js'

const catalogo = {
  harina: { nombre: 'Harina 000', cantidad: 1000, unidad: 'g', precio: 62 },
  azucar: { nombre: 'Azúcar', cantidad: 1000, unidad: 'g', precio: 76 },
  leche: { nombre: 'Leche', cantidad: 1, unidad: 'l', precio: 49 },
  huevos: { nombre: 'Huevos', cantidad: 12, unidad: 'unidad', precio: 176 },
}

const scones = {
  titulo: 'Scones',
  unidadesProducidas: 12,
  ingredientes: [
    { ingredienteId: 'harina', nombre: 'Harina 000', cantidad: 500, unidad: 'g' },
    { ingredienteId: 'leche', nombre: 'Leche', cantidad: 200, unidad: 'ml' },
  ],
}

const budin = {
  titulo: 'Budín',
  unidadesProducidas: 10,
  ingredientes: [
    { ingredienteId: 'harina', nombre: 'Harina 000', cantidad: 300, unidad: 'g' },
    { ingredienteId: 'azucar', nombre: 'Azúcar', cantidad: 200, unidad: 'g' },
    { ingredienteId: 'huevos', nombre: 'Huevos', cantidad: 3, unidad: 'unidad' },
  ],
}

describe('armarListaCompras — juntar', () => {
  it('suma el mismo ingrediente de recetas distintas', () => {
    const l = armarListaCompras(
      [
        { receta: scones, veces: 1 },
        { receta: budin, veces: 1 },
      ],
      catalogo
    )
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.cantidadBase).toBe(800) // 500 + 300
  })

  it('anota en qué recetas se usa cada cosa', () => {
    const l = armarListaCompras(
      [
        { receta: scones, veces: 1 },
        { receta: budin, veces: 1 },
      ],
      catalogo
    )
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.recetas).toEqual(['Scones', 'Budín'])
  })

  it('hacer la receta 3 veces lleva el triple de cada ingrediente', () => {
    const l = armarListaCompras([{ receta: scones, veces: 3 }], catalogo)
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.cantidadBase).toBe(1500) // 500 × 3
  })

  it('convierte litros a mililitros para poder sumar', () => {
    const l = armarListaCompras([{ receta: scones, veces: 1 }], catalogo)
    const leche = l.items.find((i) => i.nombre === 'Leche')
    expect(leche.cantidadBase).toBe(200)
    expect(leche.unidad).toBe('ml')
  })

  it('ordena alfabéticamente, respetando los acentos', () => {
    const l = armarListaCompras(
      [
        { receta: scones, veces: 1 },
        { receta: budin, veces: 1 },
      ],
      catalogo
    )
    expect(l.items.map((i) => i.nombre)).toEqual(['Azúcar', 'Harina 000', 'Huevos', 'Leche'])
  })
})

describe('armarListaCompras — paquetes (lo que se compra de verdad)', () => {
  it('🔑 1.500 g de harina son DOS paquetes de 1 kg, no 1,5', () => {
    const l = armarListaCompras([{ receta: scones, veces: 3 }], catalogo)
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.paquetes).toBe(2)
  })

  it('avisa cuánto va a sobrar', () => {
    const l = armarListaCompras([{ receta: scones, veces: 3 }], catalogo)
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.sobra).toBe(500) // 2000 comprados − 1500 usados
  })

  it('si entra justo, no sobra nada', () => {
    const l = armarListaCompras([{ receta: scones, veces: 2 }], catalogo)
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.paquetes).toBe(1)
    expect(harina.sobra).toBe(0)
  })

  it('un poquito de más ya obliga a otro paquete', () => {
    const casi = {
      titulo: 'Casi',
      unidadesProducidas: 1,
      ingredientes: [{ ingredienteId: 'harina', nombre: 'Harina', cantidad: 1001, unidad: 'g' }],
    }
    const l = armarListaCompras([{ receta: casi, veces: 1 }], catalogo)
    expect(l.items[0].paquetes).toBe(2)
  })

  it('cuenta docenas de huevos, no huevos sueltos', () => {
    const l = armarListaCompras([{ receta: budin, veces: 4 }], catalogo)
    const huevos = l.items.find((i) => i.nombre === 'Huevos')
    expect(huevos.cantidadBase).toBe(12) // 3 × 4
    expect(huevos.paquetes).toBe(1) // una docena alcanza
  })
})

describe('armarListaCompras — plata', () => {
  it('separa lo que gastás de lo que usás', () => {
    // 1500 g de harina: comprás 2 paquetes ($124) pero usás $93.
    const l = armarListaCompras([{ receta: scones, veces: 3 }], catalogo)
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.costoCompra).toBe(124)
    expect(harina.costoUsado).toBeCloseTo(93, 2)
  })

  it('suma los totales', () => {
    const l = armarListaCompras([{ receta: budin, veces: 1 }], catalogo)
    expect(l.costoCompra).toBeGreaterThan(0)
    expect(l.costoCompra).toBeGreaterThanOrEqual(l.costoUsado)
  })
})

describe('armarListaCompras — "ya lo tengo"', () => {
  const sel = [{ receta: scones, veces: 3 }, { receta: budin, veces: 1 }]

  it('lo marcado sigue en la lista, pero marcado', () => {
    const l = armarListaCompras(sel, catalogo, ['harina'])
    const harina = l.items.find((i) => i.nombre === 'Harina 000')
    expect(harina.tengo).toBe(true)
    // No desaparece: verlo tachado deja claro que se marcó bien.
    expect(l.items).toHaveLength(4)
  })

  it('🔑 no entra en lo que vas a gastar', () => {
    const sin = armarListaCompras(sel, catalogo)
    const con = armarListaCompras(sel, catalogo, ['harina'])
    const harina = sin.items.find((i) => i.nombre === 'Harina 000')
    expect(con.costoCompra).toBeCloseTo(sin.costoCompra - harina.costoCompra, 2)
  })

  it('pero SÍ sigue contando en lo que se usa en las recetas', () => {
    // Ya la tenés, pero la harina que se va en los scones igual vale
    // plata: si no, el costo de la receta saldría mal.
    const sin = armarListaCompras(sel, catalogo)
    const con = armarListaCompras(sel, catalogo, ['harina'])
    expect(con.costoUsado).toBeCloseTo(sin.costoUsado, 4)
  })

  it('aComprar deja afuera los marcados', () => {
    const l = armarListaCompras(sel, catalogo, ['harina', 'leche'])
    expect(l.aComprar.map((i) => i.nombre)).toEqual(['Azúcar', 'Huevos'])
    expect(l.cuantosTengo).toBe(2)
  })

  it('el texto para WhatsApp no lleva los que ya tenés', () => {
    const l = armarListaCompras(sel, catalogo, ['harina'])
    const t = listaComoTexto(l, sel)
    expect(t).not.toContain('Harina')
    expect(t).toContain('Azúcar')
  })

  it('marcar algo que no está en la lista no rompe nada', () => {
    const l = armarListaCompras(sel, catalogo, ['noexiste'])
    expect(l.cuantosTengo).toBe(0)
  })
})

describe('armarListaCompras — casos feos', () => {
  it('no esconde los ingredientes que no están en tu lista', () => {
    const conRaro = {
      titulo: 'Rara',
      unidadesProducidas: 1,
      ingredientes: [{ ingredienteId: 'noexiste', nombre: 'Ají molido', cantidad: 5, unidad: 'g' }],
    }
    const l = armarListaCompras([{ receta: conRaro, veces: 1 }], catalogo)
    expect(l.items).toHaveLength(0)
    expect(l.desconocidos[0].nombre).toBe('Ají molido')
  })

  it('el rendimiento de la receta ya no importa para la cuenta', () => {
    // Antes se escalaba contra unidadesProducidas. Ahora se cuenta en
    // tandas, así que una receta sin rendimiento cargado funciona igual.
    const sinRinde = { ...scones, unidadesProducidas: 0 }
    const l = armarListaCompras([{ receta: sinRinde, veces: 2 }], catalogo)
    expect(l.items.find((i) => i.nombre === 'Harina 000').cantidadBase).toBe(1000)
  })

  it('veces en 0 o vacío no suma nada', () => {
    expect(armarListaCompras([{ receta: scones, veces: 0 }], catalogo).items).toEqual([])
    expect(armarListaCompras([{ receta: scones }], catalogo).items).toEqual([])
  })

  it('acepta media tanda', () => {
    const l = armarListaCompras([{ receta: scones, veces: 0.5 }], catalogo)
    expect(l.items.find((i) => i.nombre === 'Harina 000').cantidadBase).toBe(250)
  })

  it('aguanta lista vacía y recetas nulas', () => {
    expect(armarListaCompras([], catalogo).items).toEqual([])
    expect(armarListaCompras([{ receta: null, veces: 5 }], catalogo).items).toEqual([])
  })

  it('ignora una unidad inválida en vez de romper toda la lista', () => {
    const rota = {
      titulo: 'Rota',
      unidadesProducidas: 1,
      ingredientes: [
        { ingredienteId: 'harina', nombre: 'Harina', cantidad: 100, unidad: 'tazas' },
        { ingredienteId: 'azucar', nombre: 'Azúcar', cantidad: 100, unidad: 'g' },
      ],
    }
    const l = armarListaCompras([{ receta: rota, veces: 1 }], catalogo)
    expect(l.items).toHaveLength(1)
    expect(l.items[0].nombre).toBe('Azúcar')
  })
})

describe('listaComoTexto', () => {
  it('sale en paquetes, que es lo que se compra', () => {
    const sel = [{ receta: scones, veces: 3 }]
    const t = listaComoTexto(armarListaCompras(sel, catalogo), sel)
    expect(t).toContain('Harina 000 — 2 × 1000 g')
    expect(t).toContain('Scones: 3 veces (36 unidades)')
  })

  it('lista aparte los que no están cargados', () => {
    const conRaro = {
      titulo: 'Rara',
      unidadesProducidas: 1,
      ingredientes: [{ ingredienteId: 'x', nombre: 'Ají molido', cantidad: 5, unidad: 'g' }],
    }
    const sel = [{ receta: conRaro, veces: 1 }]
    const t = listaComoTexto(armarListaCompras(sel, catalogo), sel)
    expect(t).toContain('no están en tu lista')
    expect(t).toContain('Ají molido')
  })
})
