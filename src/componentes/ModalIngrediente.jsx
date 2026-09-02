// ============================================================
//  MODAL PARA AGREGAR / EDITAR UN INGREDIENTE DE LA RECETA
//
//  Antes esto era una fila apretada con cuatro controles al lado.
//  En el celular no se entendía nada. Ahora es una pantalla sola,
//  con una cosa a la vez: primero elegís QUÉ, después CUÁNTO.
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import { unidadesCompatibles } from '../lib/unidades.js'
import { precioPorUnidadBase, costoDeLinea } from '../lib/costos.js'
import { money, moneyFino, num } from '../lib/formato.js'
import { unidadBase } from '../lib/unidades.js'
import Icono from './Icono.jsx'

export default function ModalIngrediente({
  ingredientes,       // catálogo del usuario
  usos = {},          // { ingredienteId: veces que lo usaste }
  lineaInicial,       // null si es nuevo
  onGuardar,
  onQuitar,
  onCerrar,
}) {
  const editando = Boolean(lineaInicial)

  const [elegido, setElegido] = useState(
    () => ingredientes.find((i) => i.id === lineaInicial?.ingredienteId) ?? null
  )
  const [cantidad, setCantidad] = useState(lineaInicial?.cantidad ?? '')
  const [unidad, setUnidad] = useState(lineaInicial?.unidad ?? 'g')
  const [busqueda, setBusqueda] = useState('')
  const cajaRef = useRef(null)

  // Cerrar con Escape, y no dejar que el fondo scrollee mientras está abierto.
  useEffect(() => {
    function alTeclado(e) {
      if (e.key === 'Escape') onCerrar()
    }
    document.addEventListener('keydown', alTeclado)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alTeclado)
      document.body.style.overflow = antes
    }
  }, [onCerrar])

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase()
    if (!t) return ingredientes
    return ingredientes.filter(
      (i) => i.nombre.toLowerCase().includes(t) || (i.marca ?? '').toLowerCase().includes(t)
    )
  }, [ingredientes, busqueda])

  // Los que más aparecen en tus recetas, arriba de todo. Cuando la
  // lista crece, esto ahorra scrollear siempre hasta el mismo lugar.
  const masUsados = useMemo(() => {
    if (busqueda.trim()) return []
    return [...ingredientes]
      .filter((i) => (usos[i.id] ?? 0) > 0)
      .sort((a, b) => (usos[b.id] ?? 0) - (usos[a.id] ?? 0))
      .slice(0, 5)
  }, [ingredientes, usos, busqueda])

  const idsFrecuentes = new Set(masUsados.map((i) => i.id))
  const resto = filtrados.filter((i) => !idsFrecuentes.has(i.id))

  const opcionesUnidad = elegido ? unidadesCompatibles(elegido.unidad) : []

  const costo = elegido ? costoDeLinea({ cantidad, unidad }, elegido) : 0
  const listo = Boolean(elegido) && Number(cantidad) > 0

  function elegir(ing) {
    setElegido(ing)
    // La unidad arranca en la del paquete; se puede cambiar a una compatible.
    setUnidad(ing.unidad)
  }

  function guardar() {
    if (!listo) return
    onGuardar({
      ingredienteId: elegido.id,
      nombre: elegido.nombre,
      cantidad: Number(cantidad),
      unidad,
      snapshot: { cantidad: elegido.cantidad, unidad: elegido.unidad, precio: elegido.precio },
    })
  }

  return (
    <div
      className="modal-fondo"
      onMouseDown={(e) => {
        if (e.target === cajaRef.current?.parentElement) onCerrar()
      }}
    >
      <div className="modal" ref={cajaRef} role="dialog" aria-modal="true" aria-label="Ingrediente de la receta">
        <header className="modal-cabecera">
          <h2>{editando ? 'Editar ingrediente' : 'Agregar ingrediente'}</h2>
          <button className="btn-icono" type="button" onClick={onCerrar} aria-label="Cerrar"><Icono nombre="cerrar" tamano={18} /></button>
        </header>

        <div className="modal-cuerpo">
          {/* ---------- Paso 1: cuál ---------- */}
          {!elegido ? (
            <>
              <p className="ayuda">Elegí uno de tus ingredientes.</p>
              <input
                className="input"
                type="search"
                autoFocus
                placeholder="Buscar…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />

              {filtrados.length === 0 && (
                <div className="vacio">
                  <p>
                    {ingredientes.length === 0
                      ? 'Todavía no cargaste ingredientes. Cargalos en la sección Ingredientes.'
                      : 'Ninguno coincide con la búsqueda.'}
                  </p>
                </div>
              )}

              {masUsados.length > 0 && (
                <>
                  <h4 className="titulo-grupo">Los que más usás</h4>
                  <ul className="lista-elegibles">
                    {masUsados.map((i) => (
                      <Elegible key={i.id} ing={i} usos={usos[i.id]} onElegir={elegir} />
                    ))}
                  </ul>
                  <h4 className="titulo-grupo">Todos</h4>
                </>
              )}

              <ul className="lista-elegibles">
                {resto.map((i) => (
                  <Elegible key={i.id} ing={i} usos={usos[i.id]} onElegir={elegir} />
                ))}
              </ul>
            </>
          ) : (
            /* ---------- Paso 2: cuánto ---------- */
            <>
              <div className="elegido">
                <div>
                  <strong>{elegido.nombre}</strong>
                  {elegido.marca && <small> · {elegido.marca}</small>}
                  <div className="ayuda">
                    Comprás {num(elegido.cantidad)} {elegido.unidad} a {money(elegido.precio)} —{' '}
                    {moneyFino(precioPorUnidadBase(elegido))} por {unidadBase(elegido.unidad)}
                  </div>
                </div>
                <button type="button" className="btn-texto" onClick={() => setElegido(null)}>
                  Cambiar
                </button>
              </div>

              <div className="grilla-2">
                <label className="campo">
                  <span>¿Cuánto usás en la receta?</span>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    autoFocus
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    placeholder="500"
                  />
                </label>

                <label className="campo">
                  <span>Unidad</span>
                  <select
                    className="input"
                    value={unidad}
                    onChange={(e) => setUnidad(e.target.value)}
                  >
                    {opcionesUnidad.map((u) => (
                      <option key={u.valor} value={u.valor}>{u.etiqueta}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="costo-grande">
                <span className="ayuda">Esta cantidad te cuesta</span>
                <strong>{money(costo)}</strong>
              </div>
            </>
          )}
        </div>

        <footer className="modal-pie">
          {editando && (
            <button type="button" className="btn-texto" onClick={onQuitar}>
              Quitar de la receta
            </button>
          )}
          <div className="fila" style={{ marginLeft: 'auto' }}>
            <button type="button" className="btn secundario" onClick={onCerrar}>
              Cancelar
            </button>
            <button type="button" className="btn" onClick={guardar} disabled={!listo}>
              {editando ? 'Guardar' : 'Agregar'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function Elegible({ ing, usos = 0, onElegir }) {
  return (
    <li>
      <button type="button" className="elegible" onClick={() => onElegir(ing)}>
        <span className="elegible-nombre">
          <strong>{ing.nombre}</strong>
          {ing.marca && <small> · {ing.marca}</small>}
          {usos > 0 && (
            <small className="ayuda"> · en {usos} {usos === 1 ? 'receta' : 'recetas'}</small>
          )}
        </span>
        <span className="elegible-precio">
          {moneyFino(precioPorUnidadBase(ing))} / {unidadBase(ing.unidad)}
        </span>
      </button>
    </li>
  )
}
