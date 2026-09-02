// ============================================================
//  EMPEZÁ RÁPIDO — cargar los ingredientes de siempre
//
//  Regla de diseño: NINGÚN precio entra sin que la persona lo
//  haya visto. Los precios que traemos son de referencia y
//  cambian por marca, comercio y mes. Un costo calculado con
//  un precio ajeno es peor que no calcular nada, porque parece
//  cierto.
//
//  Por eso el precio es un campo editable acá mismo, y no un
//  dato que se importa y después "ya lo vas a corregir".
// ============================================================

import { useState } from 'react'
import {
  FECHA_PRECIOS,
  GRUPOS_BASE,
  INGREDIENTES_BASE,
  SUGERIDOS_POR_DEFECTO,
} from '../data/ingredientesBase.js'
import { crearIngrediente, normalizarNombre } from '../data/ingredientes.js'
import { mensajeFirestore } from '../lib/errores.js'
import Icono from './Icono.jsx'

export default function ModalInicioRapido({ uid, yaTengo = [], onCerrar, onListo }) {
  // Lo que ya existe no se vuelve a ofrecer: nadie quiere dos harinas.
  const existentes = new Set(yaTengo.map((i) => normalizarNombre(i.nombre)))
  const disponibles = INGREDIENTES_BASE.filter(
    (i) => !existentes.has(normalizarNombre(i.nombre))
  )

  const [elegidos, setElegidos] = useState(() => {
    const s = new Set()
    disponibles.forEach((i) => {
      if (SUGERIDOS_POR_DEFECTO.includes(i.nombre)) s.add(i.nombre)
    })
    return s
  })
  const [precios, setPrecios] = useState(() => {
    const p = {}
    disponibles.forEach((i) => {
      p[i.nombre] = i.precio
    })
    return p
  })
  const [guardando, setGuardando] = useState(false)
  const [progreso, setProgreso] = useState(0)
  const [error, setError] = useState('')

  function alternar(nombre) {
    setElegidos((prev) => {
      const s = new Set(prev)
      if (s.has(nombre)) s.delete(nombre)
      else s.add(nombre)
      return s
    })
  }

  function alternarGrupo(grupo) {
    const delGrupo = disponibles.filter((i) => i.grupo === grupo).map((i) => i.nombre)
    const todosPuestos = delGrupo.every((n) => elegidos.has(n))
    setElegidos((prev) => {
      const s = new Set(prev)
      delGrupo.forEach((n) => (todosPuestos ? s.delete(n) : s.add(n)))
      return s
    })
  }

  /** El mensaje común, más el ingrediente donde se cortó. */
  function explicar(e, nombre) {
    return (nombre ? `Se cortó en "${nombre}". ` : '') + mensajeFirestore(e)
  }

  async function importar() {
    setError('')
    setGuardando(true)
    setProgreso(0)
    const aCrear = disponibles.filter((i) => elegidos.has(i.nombre))

    // Contador aparte del estado: dentro del bucle, `progreso` sigue
    // valiendo lo de este render y reportaría de menos.
    let hechos = 0
    try {
      for (const base of aCrear) {
        await crearIngrediente(uid, {
          nombre: base.nombre,
          marca: '',
          cantidad: base.cantidad,
          unidad: base.unidad,
          precio: Math.max(0, Number(precios[base.nombre]) || 0),
        })
        hechos++
        setProgreso(hechos)
      }
      onListo?.(hechos)
      onCerrar()
    } catch (e) {
      console.error('[Mulita] Falló el inicio rápido:', e)
      setError(
        (hechos > 0 ? `Se agregaron ${hechos} de ${aCrear.length}. ` : '') + explicar(e, e?._nombre ?? aCrear[hechos]?.nombre ?? '')
      )
      setGuardando(false)
      // Lo que sí entró ya está: que la pantalla lo refleje.
      if (hechos > 0) onListo?.(hechos)
    }
  }

  if (disponibles.length === 0) {
    return (
      <div className="modal-fondo">
        <div className="modal" role="dialog" aria-modal="true" aria-label="Empezá rápido">
          <header className="modal-cabecera">
            <h2>Empezá rápido</h2>
            <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
              <Icono nombre="cerrar" tamano={18} />
            </button>
          </header>
          <div className="modal-cuerpo">
            <p className="ayuda">Ya tenés cargados todos los de la lista. Nada que agregar.</p>
          </div>
          <footer className="modal-pie">
            <button className="btn" onClick={onCerrar} style={{ marginLeft: 'auto' }}>
              Cerrar
            </button>
          </footer>
        </div>
      </div>
    )
  }

  return (
    <div className="modal-fondo">
      <div className="modal ancho" role="dialog" aria-modal="true" aria-label="Empezá rápido">
        <header className="modal-cabecera">
          <h2>Empezá rápido</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </header>

        <div className="modal-cuerpo">
          <p className="nota-cuidado">
            <Icono nombre="alerta" tamano={16} />
            <span>
              <strong>Los precios son de referencia</strong> ({FECHA_PRECIOS}) y cambian según
              dónde compres. Corregí los que sepas antes de agregarlos — de ahí salen todos tus
              costos.
            </span>
          </p>

          {GRUPOS_BASE.map((grupo) => {
            const items = disponibles.filter((i) => i.grupo === grupo)
            if (items.length === 0) return null
            return (
              <section key={grupo} className="grupo-inicio">
                <div className="fila entre">
                  <h3>{grupo}</h3>
                  <button type="button" className="btn-texto" onClick={() => alternarGrupo(grupo)}>
                    Todos
                  </button>
                </div>
                <ul className="lista-inicio">
                  {items.map((i) => {
                    const puesto = elegidos.has(i.nombre)
                    return (
                      <li key={i.nombre} className={puesto ? 'puesto' : ''}>
                        <label className="inicio-check">
                          <input
                            type="checkbox"
                            checked={puesto}
                            onChange={() => alternar(i.nombre)}
                          />
                          <span className="inicio-nombre">
                            {i.nombre}
                            <small>
                              {i.cantidad}{' '}
                              {i.unidad === 'unidad' && i.cantidad !== 1 ? 'unidades' : i.unidad}
                            </small>
                          </span>
                        </label>
                        <div className="inicio-precio">
                          <span aria-hidden="true">$</span>
                          <input
                            className="input"
                            type="number"
                            min="0"
                            step="1"
                            inputMode="decimal"
                            aria-label={`Precio de ${i.nombre}`}
                            value={precios[i.nombre] ?? ''}
                            disabled={!puesto}
                            onChange={(e) =>
                              setPrecios({ ...precios, [i.nombre]: e.target.value })
                            }
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}

          {error && <p className="error">{error}</p>}
        </div>

        <footer className="modal-pie">
          <span className="ayuda" style={{ margin: 0 }}>
            {elegidos.size} elegido{elegidos.size === 1 ? '' : 's'}
          </span>
          <div className="fila" style={{ marginLeft: 'auto' }}>
            <button className="btn secundario" onClick={onCerrar} disabled={guardando}>
              Ahora no
            </button>
            <button className="btn" onClick={importar} disabled={guardando || elegidos.size === 0}>
              {guardando
                ? `Agregando ${progreso}/${elegidos.size}…`
                : `Agregar ${elegidos.size}`}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
