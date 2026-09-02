import { describe, expect, it } from 'vitest'
import { INGREDIENTES_BASE } from '../data/ingredientesBase.js'
import {
  INGREDIENTES_DENSIDAD,
  MEDIDAS_VOLUMEN,
  SIN_DENSIDAD,
  aMl,
  buscarIngrediente,
  nombreDeMedida,
  pesoAVolumen,
  redondearPeso,
  volumenAPeso,
} from './culinaria.js'

describe('aMl — las medidas caseras', () => {
  it('las cucharas son las de siempre', () => {
    expect(aMl(1, 'cucharadita')).toBe(5)
    expect(aMl(1, 'cucharada')).toBe(15)
    expect(aMl(3, 'cucharada')).toBe(45)
  })

  it('🔑 la taza rioplatense es de 200 ml, no de 240', () => {
    expect(aMl(1, 'taza')).toBe(200)
    expect(aMl(1, 'tazaUS')).toBeCloseTo(236.588, 3)
    expect(aMl(1, 'tazaMetrica')).toBe(250)
  })

  it('litros a mililitros', () => {
    expect(aMl(1.5, 'l')).toBe(1500)
  })

  it('devuelve null con basura, no NaN', () => {
    expect(aMl(1, 'barril')).toBeNull()
    expect(aMl('x', 'taza')).toBeNull()
    expect(aMl('', 'taza')).toBeNull()
    expect(aMl(-1, 'taza')).toBeNull()
  })
})

describe('volumenAPeso', () => {
  it('1 taza de agua son 200 g', () => {
    const r = volumenAPeso({ cantidad: 1, medida: 'taza', densidad: 1 })
    expect(r.gramos).toBe(200)
  })

  it('🔑 1 taza rioplatense de harina son ~101 g, NO 120', () => {
    // Las tablas de acá dicen 120 g porque copian el gramaje de EE.UU.
    // (taza de 236,6 ml) y le ponen al lado la taza local de 200 ml.
    // Las dos cosas juntas no pueden ser ciertas.
    const harina = buscarIngrediente('Harina 000')
    const r = volumenAPeso({ cantidad: 1, medida: 'taza', densidad: harina.densidad })
    expect(redondearPeso(r.gramos)).toBeCloseTo(101, 0)
  })

  it('y 1 taza estadounidense de harina sí da los 120 g de la tabla', () => {
    const harina = buscarIngrediente('Harina 000')
    const r = volumenAPeso({ cantidad: 1, medida: 'tazaUS', densidad: harina.densidad })
    expect(redondearPeso(r.gramos)).toBeCloseTo(120, 0)
  })

  it('escala con la cantidad', () => {
    const r1 = volumenAPeso({ cantidad: 1, medida: 'taza', densidad: 0.5 })
    const r3 = volumenAPeso({ cantidad: 3, medida: 'taza', densidad: 0.5 })
    expect(r3.gramos).toBe(r1.gramos * 3)
  })

  it('puede devolver en kilos', () => {
    const r = volumenAPeso({ cantidad: 10, medida: 'taza', densidad: 1, unidadPeso: 'kg' })
    expect(r.gramos).toBe(2000)
    expect(r.valor).toBe(2)
  })

  it('devuelve null si falta o está mal algún dato', () => {
    expect(volumenAPeso({ cantidad: 1, medida: 'taza', densidad: 0 })).toBeNull()
    expect(volumenAPeso({ cantidad: 1, medida: 'taza', densidad: -1 })).toBeNull()
    expect(volumenAPeso({ cantidad: 1, medida: 'nada', densidad: 1 })).toBeNull()
    expect(volumenAPeso({ cantidad: '', medida: 'taza', densidad: 1 })).toBeNull()
  })

  it('🔑 un campo vacío no vale 0: no hay resultado todavía', () => {
    // Number('') devuelve 0, no NaN. Sin filtrarlo, la pantalla
    // mostraría "0 g" como si fuera una respuesta.
    for (const vacio of ['', '   ', null, undefined]) {
      expect(volumenAPeso({ cantidad: vacio, medida: 'taza', densidad: 1 })).toBeNull()
      expect(pesoAVolumen({ cantidad: vacio, densidad: 1 })).toBeNull()
    }
  })
})

describe('pesoAVolumen — el camino de vuelta', () => {
  it('500 g de agua son 2,5 tazas rioplatenses', () => {
    const r = pesoAVolumen({ cantidad: 500, unidadPeso: 'g', densidad: 1, medida: 'taza' })
    expect(r.valor).toBe(2.5)
  })

  it('ida y vuelta da lo mismo', () => {
    const ida = volumenAPeso({ cantidad: 2, medida: 'taza', densidad: 0.507 })
    const vuelta = pesoAVolumen({ cantidad: ida.gramos, densidad: 0.507, medida: 'taza' })
    expect(vuelta.valor).toBeCloseTo(2, 10)
  })

  it('1 kg de harina son varias tazas', () => {
    const harina = buscarIngrediente('Harina 000')
    const r = pesoAVolumen({ cantidad: 1, unidadPeso: 'kg', densidad: harina.densidad })
    expect(r.gramos).toBe(1000)
    expect(r.valor).toBeCloseTo(9.86, 1)
  })

  it('aguanta datos rotos', () => {
    expect(pesoAVolumen({ cantidad: 'x', densidad: 1 })).toBeNull()
    expect(pesoAVolumen({ cantidad: 100, densidad: 0 })).toBeNull()
  })
})

describe('redondearPeso — números de cocina', () => {
  it('en gramos grandes redondea entero', () => {
    expect(redondearPeso(101.44)).toBe(101)
    expect(redondearPeso(239.6)).toBe(240)
  })

  it('con menos de 100 g deja un decimal', () => {
    expect(redondearPeso(14.27)).toBe(14.3)
  })

  it('🔑 con muy poco deja dos: 0,8 g de levadura importa', () => {
    expect(redondearPeso(0.834)).toBe(0.83)
  })

  it('aguanta basura', () => {
    expect(redondearPeso('x')).toBe(0)
    expect(redondearPeso(undefined)).toBe(0)
  })
})

describe('nombreDeMedida — cómo se guarda', () => {
  it('en singular no dice "1 tazas"', () => {
    expect(nombreDeMedida(1, 'taza')).toBe('1 taza rioplatense')
  })

  it('saca el volumen del paréntesis', () => {
    expect(nombreDeMedida(2, 'cucharada')).toBe('2 cucharada')
    expect(nombreDeMedida(1, 'cucharadita')).toBe('1 cucharadita')
  })

  it('con una medida desconocida no rompe', () => {
    expect(nombreDeMedida(1, 'barril')).toBe('barril')
  })
})

describe('la tabla de densidades — coherencia', () => {
  it('todas tienen nombre, grupo, fuente y una densidad razonable', () => {
    for (const i of INGREDIENTES_DENSIDAD) {
      expect(i.nombre).toBeTruthy()
      expect(i.grupo).toBeTruthy()
      expect(['ka', 'fisica', 'sobre', 'estimada']).toContain(i.fuente)
      // Nada de cocina flota por debajo de 0,3 ni pesa más que la miel.
      expect(i.densidad).toBeGreaterThan(0.3)
      expect(i.densidad).toBeLessThan(1.5)
    }
  })

  it('no hay nombres repetidos', () => {
    const nombres = INGREDIENTES_DENSIDAD.map((i) => i.nombre)
    expect(new Set(nombres).size).toBe(nombres.length)
  })

  it('🔑 los líquidos usan la física, no el atajo estadounidense', () => {
    // King Arthur da 0,959 para el agua porque usa "1 taza = 8 onzas
    // de peso". El agua pesa 1 g/ml y punto.
    expect(buscarIngrediente('Agua').densidad).toBe(1.0)
    expect(buscarIngrediente('Aceite').densidad).toBe(0.92)
    expect(buscarIngrediente('Leche').densidad).toBe(1.03)
  })

  it('todas las medidas tienen ml, etiqueta larga y etiqueta corta', () => {
    for (const m of MEDIDAS_VOLUMEN) {
      expect(m.ml).toBeGreaterThan(0)
      expect(m.etiqueta).toBeTruthy()
      // La corta es para los desplegables: si es muy larga se corta
      // en pantalla, que es el problema que vino a resolver.
      expect(m.corta).toBeTruthy()
      expect(m.corta.length).toBeLessThanOrEqual(20)
    }
  })

  it('🔑 cubre TODOS los ingredientes precargados de la app', () => {
    // Este test ata las dos listas: si mañana se agrega un ingrediente
    // a ingredientesBase.js y se puede medir por volumen, este test
    // avisa que le falta la densidad. Es el que evita que la
    // calculadora se quede vieja sin que nadie se entere.
    const con = new Set(INGREDIENTES_DENSIDAD.map((i) => i.nombre))
    const faltan = INGREDIENTES_BASE.map((i) => i.nombre).filter(
      (n) => !con.has(n) && !(n in SIN_DENSIDAD)
    )
    expect(faltan).toEqual([])
  })

  it('los que no tienen densidad dicen por qué', () => {
    // Ausencia documentada, no olvido.
    for (const [nombre, motivo] of Object.entries(SIN_DENSIDAD)) {
      expect(motivo).toBeTruthy()
      expect(INGREDIENTES_DENSIDAD.some((i) => i.nombre === nombre)).toBe(false)
    }
  })

  it('los leudantes están, que es donde el decimal más importa', () => {
    for (const n of ['Levadura seca', 'Polvo de hornear', 'Bicarbonato de sodio']) {
      expect(buscarIngrediente(n)).not.toBeNull()
    }
  })

  it('🔑 el único valor estimado está marcado como tal', () => {
    // Que no se cuele como si fuera medido.
    const estimados = INGREDIENTES_DENSIDAD.filter((i) => i.fuente === 'estimada')
    expect(estimados.map((i) => i.nombre)).toEqual(['Dulce de leche'])
  })

  it('buscarIngrediente no distingue mayúsculas y devuelve null si no está', () => {
    expect(buscarIngrediente('agua')).not.toBeNull()
    expect(buscarIngrediente('  AGUA  ')).not.toBeNull()
    expect(buscarIngrediente('unicornio')).toBeNull()
  })
})
