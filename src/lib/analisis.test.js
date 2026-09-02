import { describe, expect, it } from 'vitest'
import {
  compararPresentaciones,
  fotoDePrecio,
  horasDeReceta,
  ordenarRanking,
  precioQuedoViejo,
  rankingRecetas,
} from './analisis.js'
import { calcularReceta } from './costos.js'

const catalogo = {
  harina: { cantidad: 1000, unidad: 'g', precio: 62 },
  queso: { cantidad: 250, unidad: 'g', precio: 190 },
}

const receta = {
  titulo: 'Scones',
  unidadesProducidas: 12,
  cantidadPorVenta: 3,
  precioPorVenta: 180,
  ingredientes: [
    { ingredienteId: 'harina', nombre: 'Harina', cantidad: 500, unidad: 'g' },
    { ingredienteId: 'queso', nombre: 'Queso', cantidad: 150, unidad: 'g' },
  ],
  otrosCostos: [{ concepto: 'Mi tiempo', monto: 250 }],
}

// ============================================================
describe('precioQuedoViejo', () => {
  it('sin foto previa no inventa un aviso', () => {
    expect(precioQuedoViejo(receta, calcularReceta(receta, catalogo))).toBeNull()
  })

  it('avisa cuando el costo subió y el precio sigue igual', () => {
    const r = {
      ...receta,
      snapshotPrecio: { costoPorUnidad: 30, precioPorVenta: 180, fecha: '2026-03-01' },
    }
    const aviso = precioQuedoViejo(r, calcularReceta(r, catalogo))
    expect(aviso).not.toBeNull()
    expect(aviso.subioPct).toBeGreaterThan(0)
    expect(aviso.perdidaPorVenta).toBeGreaterThan(0)
  })

  it('la pérdida por venta se calcula sobre las unidades de la venta', () => {
    const r = {
      ...receta,
      snapshotPrecio: { costoPorUnidad: 30, precioPorVenta: 180, fecha: '2026-03-01' },
    }
    const c = calcularReceta(r, catalogo)
    const aviso = precioQuedoViejo(r, c)
    expect(aviso.perdidaPorVenta).toBeCloseTo((c.costoPorUnidad - 30) * 3, 4)
  })

  it('🔑 NO avisa si ya cambió el precio (se dio cuenta sola)', () => {
    const r = {
      ...receta,
      precioPorVenta: 220,
      snapshotPrecio: { costoPorUnidad: 30, precioPorVenta: 180, fecha: '2026-03-01' },
    }
    expect(precioQuedoViejo(r, calcularReceta(r, catalogo))).toBeNull()
  })

  it('no molesta por una suba mínima', () => {
    const c = calcularReceta(receta, catalogo)
    const r = {
      ...receta,
      snapshotPrecio: {
        costoPorUnidad: c.costoPorUnidad * 0.99, // subió 1%
        precioPorVenta: 180,
        fecha: '2026-08-01',
      },
    }
    expect(precioQuedoViejo(r, c)).toBeNull()
  })

  it('si el costo BAJÓ tampoco avisa', () => {
    const r = {
      ...receta,
      snapshotPrecio: { costoPorUnidad: 999, precioPorVenta: 180, fecha: '2026-03-01' },
    }
    expect(precioQuedoViejo(r, calcularReceta(r, catalogo))).toBeNull()
  })

  it('sugiere a cuánto vender para volver a estar como antes', () => {
    const r = {
      ...receta,
      snapshotPrecio: { costoPorUnidad: 30, precioPorVenta: 180, fecha: '2026-03-01' },
    }
    const aviso = precioQuedoViejo(r, calcularReceta(r, catalogo))
    expect(aviso.precioParaEmpatar).toBeGreaterThan(180)
  })

  it('fotoDePrecio guarda lo justo', () => {
    const f = fotoDePrecio(calcularReceta(receta, catalogo))
    expect(Object.keys(f).sort()).toEqual(['costoPorUnidad', 'fecha', 'precioPorVenta'])
  })
})

// ============================================================
describe('horasDeReceta', () => {
  it('deduce las horas del costo del tiempo', () => {
    expect(horasDeReceta(receta, 125)).toBe(2)
  })

  it('reconoce otras formas de nombrarlo', () => {
    for (const concepto of ['Mano de obra', 'Horas de trabajo', 'MI TIEMPO', 'Mi Trabajo']) {
      expect(horasDeReceta({ otrosCostos: [{ concepto, monto: 250 }] }, 125)).toBe(2)
    }
  })

  it('sin costo de tiempo devuelve 0, no un invento', () => {
    expect(horasDeReceta({ otrosCostos: [{ concepto: 'Gas', monto: 40 }] }, 125)).toBe(0)
  })

  it('sin valor de hora no divide por cero', () => {
    expect(horasDeReceta(receta, 0)).toBe(0)
  })
})

// ============================================================
describe('rankingRecetas', () => {
  const cara = { ...receta, titulo: 'Torta', precioPorVenta: 600, cantidadPorVenta: 1 }
  const sinPrecio = { ...receta, titulo: 'Sin precio', precioPorVenta: 0 }

  it('separa las que no se pueden comparar', () => {
    const r = rankingRecetas([receta, cara, sinPrecio], catalogo, { valorHora: 125 })
    expect(r.comparables).toHaveLength(2)
    expect(r.sinPrecio[0].receta.titulo).toBe('Sin precio')
  })

  it('avisa si nadie cargó su tiempo, para no ofrecer ese orden', () => {
    const sinTiempo = { ...receta, otrosCostos: [{ concepto: 'Gas', monto: 40 }] }
    expect(rankingRecetas([sinTiempo], catalogo, { valorHora: 125 }).hayHoras).toBe(false)
    expect(rankingRecetas([receta], catalogo, { valorHora: 125 }).hayHoras).toBe(true)
  })

  it('calcula ganancia por hora cuando hay horas', () => {
    const r = rankingRecetas([receta], catalogo, { valorHora: 125 })
    const f = r.comparables[0]
    expect(f.gananciaHora).toBeCloseTo(f.gananciaTanda / f.horas, 4)
  })

  it('deja gananciaHora en null si no hay horas, en vez de 0', () => {
    // 0 mentiría: parecería que gana cero por hora, no que no se sabe.
    const sinTiempo = { ...receta, otrosCostos: [] }
    const r = rankingRecetas([sinTiempo], catalogo, { valorHora: 125 })
    expect(r.comparables[0].gananciaHora).toBeNull()
  })
})

describe('ordenarRanking', () => {
  const filas = [
    { titulo: 'A', gananciaVenta: 10, costoUnidad: 50, gananciaHora: null },
    { titulo: 'B', gananciaVenta: 30, costoUnidad: 20, gananciaHora: 100 },
    { titulo: 'C', gananciaVenta: 20, costoUnidad: 80, gananciaHora: 50 },
  ]

  it('de mayor a menor ganancia', () => {
    expect(ordenarRanking(filas, 'gananciaVenta').map((f) => f.titulo)).toEqual(['B', 'C', 'A'])
  })

  it('"más barato de hacer" ordena al revés', () => {
    expect(ordenarRanking(filas, 'costoUnidad').map((f) => f.titulo)).toEqual(['B', 'A', 'C'])
  })

  it('las que no tienen el dato van al final, nunca primeras', () => {
    expect(ordenarRanking(filas, 'gananciaHora').map((f) => f.titulo)).toEqual(['B', 'C', 'A'])
  })

  it('no toca el arreglo original', () => {
    const copia = [...filas]
    ordenarRanking(filas, 'gananciaVenta')
    expect(filas).toEqual(copia)
  })
})

// ============================================================
describe('compararPresentaciones', () => {
  it('gana el de menor precio por unidad, no el más barato', () => {
    const r = compararPresentaciones([
      { etiqueta: 'Chico', cantidad: 1, unidad: 'kg', precio: 62 },
      { etiqueta: 'Grande', cantidad: 5, unidad: 'kg', precio: 270 },
    ])
    expect(r.mejor.etiqueta).toBe('Grande')
    expect(r.ahorroPct).toBeGreaterThan(0)
  })

  it('🔑 el paquete grande NO siempre conviene', () => {
    const r = compararPresentaciones([
      { etiqueta: 'Chico', cantidad: 1, unidad: 'kg', precio: 62 },
      { etiqueta: 'Grande', cantidad: 5, unidad: 'kg', precio: 340 },
    ])
    expect(r.mejor.etiqueta).toBe('Chico')
  })

  it('compara entre unidades distintas del mismo tipo (ml contra l)', () => {
    // Acá está la gracia: a ojo el sachet parece más barato porque
    // cuesta menos plata. Por mililitro, no lo es.
    const r = compararPresentaciones([
      { etiqueta: 'Sachet', cantidad: 500, unidad: 'ml', precio: 30 },
      { etiqueta: 'Botella', cantidad: 1, unidad: 'l', precio: 49 },
    ])
    const sachet = r.opciones.find((o) => o.etiqueta === 'Sachet')
    const botella = r.opciones.find((o) => o.etiqueta === 'Botella')
    expect(sachet.porUnidad).toBeCloseTo(0.06, 5)
    expect(botella.porUnidad).toBeCloseTo(0.049, 5)
    expect(r.mejor.etiqueta).toBe('Botella')
  })

  it('con diferencia mínima dice que es empate en vez de inventar un ganador', () => {
    const r = compararPresentaciones([
      { etiqueta: 'A', cantidad: 1, unidad: 'kg', precio: 100 },
      { etiqueta: 'B', cantidad: 2, unidad: 'kg', precio: 200.2 },
    ])
    expect(r.hayEmpate).toBe(true)
    expect(r.mejor).toBeNull()
  })

  it('dice cuánto de más pagás con cada opción', () => {
    const r = compararPresentaciones([
      { etiqueta: 'Chico', cantidad: 1, unidad: 'kg', precio: 100 },
      { etiqueta: 'Grande', cantidad: 2, unidad: 'kg', precio: 150 },
    ])
    const chico = r.opciones.find((o) => o.etiqueta === 'Chico')
    expect(chico.sobreprecioPct).toBeCloseTo(33.33, 1)
  })

  it('descarta las opciones incompletas sin romper', () => {
    const r = compararPresentaciones([
      { etiqueta: 'Buena', cantidad: 1, unidad: 'kg', precio: 100 },
      { etiqueta: 'Sin cantidad', cantidad: 0, unidad: 'kg', precio: 50 },
      { etiqueta: 'Unidad rara', cantidad: 2, unidad: 'tazas', precio: 50 },
    ])
    expect(r.opciones).toHaveLength(1)
    expect(r.opciones[0].etiqueta).toBe('Buena')
    // Descartadas las incompletas queda UNA sola: no hay comparación
    // posible, así que tampoco hay ganadora.
    expect(r.mejor).toBeNull()
  })

  it('con dos válidas y una incompleta, sí compara', () => {
    const r = compararPresentaciones([
      { etiqueta: 'Chico', cantidad: 1, unidad: 'kg', precio: 100 },
      { etiqueta: 'Grande', cantidad: 3, unidad: 'kg', precio: 240 },
      { etiqueta: 'Rota', cantidad: 0, unidad: 'kg', precio: 50 },
    ])
    expect(r.opciones).toHaveLength(2)
    expect(r.mejor.etiqueta).toBe('Grande')
  })

  it('🔑 con UNA sola opción no dice que "conviene": no hay con qué comparar', () => {
    const r = compararPresentaciones([{ etiqueta: 'Única', cantidad: 1, unidad: 'kg', precio: 100 }])
    expect(r.mejor).toBeNull()
    expect(r.ahorroPct).toBe(0)
    expect(r.opciones[0].esMejor).toBe(false)
    // Pero el precio por unidad igual sirve y se devuelve.
    expect(r.opciones[0].porUnidad).toBeCloseTo(0.1, 5)
  })

  it('sin opciones válidas no explota', () => {
    expect(compararPresentaciones([]).mejor).toBeNull()
    expect(compararPresentaciones([{ cantidad: 0, unidad: 'g', precio: 0 }]).opciones).toEqual([])
  })
})
