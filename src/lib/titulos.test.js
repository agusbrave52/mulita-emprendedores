import { describe, expect, it } from 'vitest'
import { nombreDeAutor, tituloDeCopia, tituloSinMarcaDeCopia } from './titulos.js'

describe('nombreDeAutor', () => {
  it('prefiere el nombre', () => {
    expect(nombreDeAutor({ nombre: 'Ana', usuario: 'ana23' })).toBe('Ana')
  })

  it('si no hay nombre, usa el @usuario', () => {
    expect(nombreDeAutor({ nombre: '', usuario: 'ana23' })).toBe('@ana23')
    expect(nombreDeAutor({ nombre: '   ', usuario: 'ana23' })).toBe('@ana23')
  })

  it('sin datos devuelve vacío, no "undefined"', () => {
    expect(nombreDeAutor({})).toBe('')
    expect(nombreDeAutor(null)).toBe('')
  })
})

describe('tituloDeCopia', () => {
  it('agrega el crédito con el nombre del autor', () => {
    expect(tituloDeCopia('Scones de queso', { nombre: 'Ana' })).toBe(
      'Scones de queso (copia de Ana)'
    )
  })

  it('usa el @usuario cuando no hay nombre', () => {
    expect(tituloDeCopia('Pan casero', { usuario: 'luisa' })).toBe('Pan casero (copia de @luisa)')
  })

  it('sin autor no deja un "(copia de )" colgando', () => {
    expect(tituloDeCopia('Pan casero', {})).toBe('Pan casero (copia)')
    expect(tituloDeCopia('Pan casero', null)).toBe('Pan casero (copia)')
  })

  it('nunca pasa de 120 caracteres', () => {
    const largo = 'Torta de chocolate con dulce de leche y merengue italiano '.repeat(4)
    const r = tituloDeCopia(largo, { nombre: 'Ana María de los Santos' })
    expect(r.length).toBeLessThanOrEqual(120)
  })

  it('cuando recorta, sacrifica la receta y NUNCA el crédito', () => {
    const largo = 'x'.repeat(300)
    const r = tituloDeCopia(largo, { nombre: 'Ana' })
    expect(r.endsWith('(copia de Ana)')).toBe(true)
    expect(r.length).toBeLessThanOrEqual(120)
  })

  it('aguanta un nombre de autor absurdo sin romper el tope', () => {
    const r = tituloDeCopia('Pan', { nombre: 'A'.repeat(500) })
    expect(r.length).toBeLessThanOrEqual(120)
  })

  it('un título vacío no produce " (copia de Ana)" suelto', () => {
    expect(tituloDeCopia('', { nombre: 'Ana' })).toBe('Receta (copia de Ana)')
  })
})

describe('tituloSinMarcaDeCopia', () => {
  it('saca el crédito para el presupuesto', () => {
    expect(tituloSinMarcaDeCopia('Scones de queso (copia de Ana)')).toBe('Scones de queso')
  })

  it('saca también el "(copia)" pelado de las copias viejas', () => {
    expect(tituloSinMarcaDeCopia('Scones de queso (copia)')).toBe('Scones de queso')
  })

  it('saca los puntos suspensivos de un título recortado', () => {
    expect(tituloSinMarcaDeCopia('Torta de chocolate… (copia de Ana)')).toBe('Torta de chocolate')
  })

  it('no toca un título normal', () => {
    expect(tituloSinMarcaDeCopia('Scones de queso')).toBe('Scones de queso')
  })

  it('no se come un paréntesis que es parte del nombre', () => {
    expect(tituloSinMarcaDeCopia('Alfajores (sin TACC)')).toBe('Alfajores (sin TACC)')
  })

  it('aguanta vacío', () => {
    expect(tituloSinMarcaDeCopia('')).toBe('')
    expect(tituloSinMarcaDeCopia(null)).toBe('')
  })
})
