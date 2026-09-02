// ============================================================
//  CALCULADORA CULINARIA
//
//  "2 tazas de harina, ¿cuántos gramos son?" y al revés.
//
//  Dos decisiones que hacen a que los números no mientan:
//
//  1. El TAMAÑO DE TAZA está a la vista y se elige. No es un
//     detalle: la taza de acá son 200 ml y la de las recetas
//     estadounidenses 236,6. Esconderlo es de dónde salen las
//     tablas equivocadas que andan dando vueltas.
//
//  2. Lo que se calcula se puede GUARDAR como equivalencia
//     propia, y mejor todavía: se puede pesar una vez y guardar
//     el número real. Tu balanza le gana a cualquier tabla,
//     porque la misma taza de harina pesa distinto según cómo
//     la llenes.
// ============================================================

import { useMemo, useState } from 'react'
import {
  GRUPOS_DENSIDAD,
  INGREDIENTES_DENSIDAD,
  MEDIDAS_PESO,
  MEDIDAS_VOLUMEN,
  TEXTO_FUENTE,
  nombreDeMedida,
  pesoAVolumen,
  redondearPeso,
  volumenAPeso,
} from '../lib/culinaria.js'
import { crearEquivalencia } from '../data/equivalencias.js'
import { mensajeFirestore } from '../lib/errores.js'
import { num } from '../lib/formato.js'
import Icono from './Icono.jsx'

const A_PESO = 'aPeso'
const A_VOLUMEN = 'aVolumen'

export default function CalculadoraCulinaria({ uid }) {
  const [modo, setModo] = useState(A_PESO)
  const [nombre, setNombre] = useState('Harina 000')
  const [cantidad, setCantidad] = useState('1')
  const [medida, setMedida] = useState('taza')
  const [unidadPeso, setUnidadPeso] = useState('g')

  // Para calibrar con la balanza propia.
  const [calibrando, setCalibrando] = useState(false)
  const [pesoReal, setPesoReal] = useState('')

  const [guardado, setGuardado] = useState('')
  const [error, setError] = useState('')

  const ingrediente = useMemo(
    () => INGREDIENTES_DENSIDAD.find((i) => i.nombre === nombre) ?? null,
    [nombre]
  )
  const densidad = ingrediente?.densidad ?? 0

  const resultado = useMemo(() => {
    if (modo === A_PESO) return volumenAPeso({ cantidad, medida, densidad, unidadPeso })
    return pesoAVolumen({ cantidad, unidadPeso, densidad, medida })
  }, [modo, cantidad, medida, densidad, unidadPeso])

  const infoMedida = MEDIDAS_VOLUMEN.find((m) => m.valor === medida)

  async function guardarEquivalencia(gramos, cuantas, queMedida) {
    setError('')
    setGuardado('')
    try {
      await crearEquivalencia(uid, {
        nombre,
        medida: nombreDeMedida(cuantas, queMedida),
        gramos: redondearPeso(gramos),
      })
      setGuardado(`Guardado en tus equivalencias.`)
      setTimeout(() => setGuardado(''), 4000)
    } catch (e) {
      setError(mensajeFirestore(e))
    }
  }

  return (
    <div className="calculadora">
      <div className="segmentado" role="tablist">
        <button
          role="tab"
          aria-selected={modo === A_PESO}
          className={modo === A_PESO ? 'activo' : ''}
          onClick={() => setModo(A_PESO)}
        >
          Medida → peso
        </button>
        <button
          role="tab"
          aria-selected={modo === A_VOLUMEN}
          className={modo === A_VOLUMEN ? 'activo' : ''}
          onClick={() => setModo(A_VOLUMEN)}
        >
          Peso → medida
        </button>
      </div>

      <label className="campo">
        <span>Ingrediente</span>
        <select className="input" value={nombre} onChange={(e) => setNombre(e.target.value)}>
          {GRUPOS_DENSIDAD.map((g) => (
            <optgroup key={g} label={g}>
              {INGREDIENTES_DENSIDAD.filter((i) => i.grupo === g).map((i) => (
                <option key={i.nombre} value={i.nombre}>{i.nombre}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {modo === A_PESO ? (
        <>
          <div className="fila-dos">
            <label className="campo">
              <span>Cantidad</span>
              <input
                className="input"
                type="number"
                min="0"
                step="0.25"
                inputMode="decimal"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </label>
            <label className="campo">
              <span>Medida</span>
              <select className="input" value={medida} onChange={(e) => setMedida(e.target.value)}>
                {MEDIDAS_VOLUMEN.map((m) => (
                  <option key={m.valor} value={m.valor}>{m.corta}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="campo">
            <span>Mostrar el resultado en</span>
            <select
              className="input"
              value={unidadPeso}
              onChange={(e) => setUnidadPeso(e.target.value)}
            >
              {MEDIDAS_PESO.map((m) => (
                <option key={m.valor} value={m.valor}>{m.etiqueta}</option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <>
          <div className="fila-dos">
            <label className="campo">
              <span>Cantidad</span>
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                inputMode="decimal"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </label>
            <label className="campo">
              <span>Peso</span>
              <select
                className="input"
                value={unidadPeso}
                onChange={(e) => setUnidadPeso(e.target.value)}
              >
                {MEDIDAS_PESO.map((m) => (
                  <option key={m.valor} value={m.valor}>{m.etiqueta}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="campo">
            <span>Convertir a</span>
            <select className="input" value={medida} onChange={(e) => setMedida(e.target.value)}>
              {MEDIDAS_VOLUMEN.map((m) => (
                <option key={m.valor} value={m.valor}>{m.corta}</option>
              ))}
            </select>
          </label>
        </>
      )}

      {/* ---------- El resultado ---------- */}
      {resultado ? (
        <div className="resultado-calculo">
          {modo === A_PESO ? (
            <>
              <strong>
                {num(redondearPeso(resultado.valor), 2)}{' '}
                {unidadPeso === 'kg' ? 'kg' : 'g'}
              </strong>
              <small>
                {num(Number(cantidad), 2)} {infoMedida?.etiqueta} de {nombre.toLowerCase()}
              </small>
            </>
          ) : (
            <>
              <strong>
                {num(resultado.valor, 2)} {infoMedida?.corta}
              </strong>
              <small>
                {num(Number(cantidad), 2)} {unidadPeso} de {nombre.toLowerCase()} ={' '}
                {num(redondearPeso(resultado.ml), 0)} ml
              </small>
            </>
          )}
        </div>
      ) : (
        <p className="ayuda">Poné una cantidad para ver el resultado.</p>
      )}

      {/* ---------- De dónde sale ---------- */}
      {ingrediente && (
        <p className="ayuda">
          Cuenta usada: <strong>{num(densidad, 3)} g por ml</strong> ·{' '}
          {TEXTO_FUENTE[ingrediente.fuente]}.
        </p>
      )}

      <p className="nota-cuidado">
        <Icono nombre="alerta" tamano={16} />
        <span>
          Es aproximado, y no por descuido: la misma taza de harina pesa distinto si la llenás con
          cuchara o si la hundís en la bolsa — puede variar un 20%.{' '}
          <strong>Pesala una vez y guardá tu número</strong>: le gana a cualquier tabla.
        </span>
      </p>

      {/* ---------- Guardar ---------- */}
      {modo === A_PESO && resultado && (
        <div className="fila envolver">
          <button
            className="btn secundario"
            onClick={() => guardarEquivalencia(resultado.gramos, Number(cantidad), medida)}
          >
            <Icono nombre="balanza" tamano={18} />
            Guardar esta equivalencia
          </button>
          <button className="btn-texto" onClick={() => setCalibrando((v) => !v)}>
            {calibrando ? 'Dejar así' : 'La pesé y me dio otra cosa'}
          </button>
        </div>
      )}

      {calibrando && modo === A_PESO && (
        <div className="calibrar">
          <label className="campo">
            <span>
              ¿Cuánto pesó de verdad? ({num(Number(cantidad), 2)} {infoMedida?.etiqueta})
            </span>
            <input
              className="input"
              type="number"
              min="0"
              inputMode="decimal"
              value={pesoReal}
              onChange={(e) => setPesoReal(e.target.value)}
              placeholder="en gramos"
            />
          </label>
          {Number(pesoReal) > 0 && (
            <>
              <p className="ayuda">
                Tu taza da <strong>{num(Number(pesoReal) / (resultado?.ml || 1), 3)} g por ml</strong>.
                {resultado && (
                  <>
                    {' '}La tabla decía {num(densidad, 3)}:{' '}
                    {Math.abs(Number(pesoReal) - resultado.gramos) < 1
                      ? 'prácticamente lo mismo.'
                      : `una diferencia de ${num(
                          Math.abs(
                            ((Number(pesoReal) - resultado.gramos) / resultado.gramos) * 100
                          ),
                          0
                        )}%.`}
                  </>
                )}
              </p>
              <button
                className="btn"
                onClick={() => guardarEquivalencia(Number(pesoReal), Number(cantidad), medida)}
              >
                <Icono nombre="check" tamano={18} />
                Guardar TU medida
              </button>
            </>
          )}
        </div>
      )}

      {guardado && (
        <p className="nota-buena">
          <Icono nombre="check" tamano={16} />
          <span>{guardado} Podés verla en la lista de acá abajo.</span>
        </p>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  )
}
