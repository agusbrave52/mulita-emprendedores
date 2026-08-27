// ============================================================
//  CREAR / EDITAR RECETA
//  Tres bloques: datos generales, ingredientes, pasos.
//  El botón "Ver costos" abre el resumen con todos los cálculos.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { escucharIngredientes, comoCatalogo } from '../data/ingredientes.js'
import {
  recetaVacia,
  obtenerReceta,
  crearReceta,
  actualizarReceta,
  subirImagen,
} from '../data/recetas.js'
import { calcularReceta } from '../lib/costos.js'
import { unidadesCompatibles } from '../lib/unidades.js'
import { money } from '../lib/formato.js'
import ResumenCostos from '../componentes/ResumenCostos.jsx'

export default function EditarReceta() {
  const { id } = useParams()
  const { uid, usuario } = useAuth()
  const navigate = useNavigate()

  const [receta, setReceta] = useState(recetaVacia)
  const [ingredientes, setIngredientes] = useState([])
  const [archivo, setArchivo] = useState(null)
  const [vistaPrevia, setVistaPrevia] = useState('')
  const [mostrarCostos, setMostrarCostos] = useState(false)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [cargando, setCargando] = useState(Boolean(id))

  // Catálogo de ingredientes del usuario
  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, (e) => setError(e.message))
  }, [uid])

  // Si estamos editando, traemos la receta
  useEffect(() => {
    if (!id) return
    let vivo = true
    obtenerReceta(id)
      .then((r) => {
        if (!vivo) return
        if (!r) return setError('No encontramos esa receta.')
        if (r.ownerId !== uid) return setError('Esta receta no es tuya.')
        setReceta({ ...recetaVacia(), ...r })
        setVistaPrevia(r.imagenUrl ?? '')
      })
      .catch((e) => setError(e.message))
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
  }, [id, uid])

  const catalogo = useMemo(() => comoCatalogo(ingredientes), [ingredientes])
  const calculo = useMemo(() => calcularReceta(receta, catalogo), [receta, catalogo])

  function set(campo, valor) {
    setReceta((r) => ({ ...r, [campo]: valor }))
  }

  // ---------- Ingredientes de la receta ----------

  function agregarLinea() {
    if (ingredientes.length === 0) {
      setError('Primero cargá ingredientes en la sección Ingredientes.')
      return
    }
    const primero = ingredientes[0]
    setReceta((r) => ({
      ...r,
      ingredientes: [
        ...r.ingredientes,
        {
          ingredienteId: primero.id,
          nombre: primero.nombre,
          cantidad: 0,
          unidad: primero.unidad,
          snapshot: { cantidad: primero.cantidad, unidad: primero.unidad, precio: primero.precio },
        },
      ],
    }))
  }

  function cambiarLinea(indice, cambios) {
    setReceta((r) => {
      const lineas = [...r.ingredientes]
      const linea = { ...lineas[indice], ...cambios }

      // Si cambió el ingrediente elegido, actualizamos nombre, unidad y snapshot.
      if (cambios.ingredienteId) {
        const ing = catalogo[cambios.ingredienteId]
        if (ing) {
          linea.nombre = ing.nombre
          linea.unidad = ing.unidad
          linea.snapshot = { cantidad: ing.cantidad, unidad: ing.unidad, precio: ing.precio }
        }
      }
      lineas[indice] = linea
      return { ...r, ingredientes: lineas }
    })
  }

  function quitarLinea(indice) {
    setReceta((r) => ({ ...r, ingredientes: r.ingredientes.filter((_, i) => i !== indice) }))
  }

  // ---------- Pasos ----------

  function cambiarPaso(indice, texto) {
    setReceta((r) => {
      const pasos = [...r.pasos]
      pasos[indice] = texto
      return { ...r, pasos }
    })
  }

  function moverPaso(indice, delta) {
    setReceta((r) => {
      const pasos = [...r.pasos]
      const destino = indice + delta
      if (destino < 0 || destino >= pasos.length) return r
      ;[pasos[indice], pasos[destino]] = [pasos[destino], pasos[indice]]
      return { ...r, pasos }
    })
  }

  // ---------- Imagen ----------

  function elegirImagen(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 3 * 1024 * 1024) {
      setError('La imagen no puede pesar más de 3 MB.')
      return
    }
    setArchivo(f)
    setVistaPrevia(URL.createObjectURL(f))
    setError('')
  }

  // ---------- Guardar ----------

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      const nombreAutor = usuario?.displayName || usuario?.email?.split('@')[0] || ''
      let recetaId = id

      if (recetaId) {
        await actualizarReceta(uid, recetaId, receta, nombreAutor)
      } else {
        recetaId = await crearReceta(uid, receta, nombreAutor)
      }

      if (archivo) {
        const url = await subirImagen(uid, recetaId, archivo)
        await actualizarReceta(uid, recetaId, { ...receta, imagenUrl: url }, nombreAutor)
      }

      navigate(`/recetas/${recetaId}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) return <div className="pantalla-carga"><div className="spinner" /></div>

  return (
    <div className="pagina">
      <h1>{id ? 'Editar receta' : 'Nueva receta'}</h1>

      <form onSubmit={guardar}>
        {/* ---------------- Datos generales ---------------- */}
        <section className="tarjeta">
          <h2>Datos de la receta</h2>

          <label className="campo">
            <span>Título *</span>
            <input
              className="input"
              value={receta.titulo}
              onChange={(e) => set('titulo', e.target.value)}
              placeholder="Scones de queso"
              required
            />
          </label>

          <label className="campo">
            <span>Descripción</span>
            <textarea
              className="input"
              rows={3}
              value={receta.descripcion}
              onChange={(e) => set('descripcion', e.target.value)}
              placeholder="Ideal para vender en bolsitas de 3."
            />
          </label>

          <label className="campo">
            <span>Imagen (opcional)</span>
            <input className="input" type="file" accept="image/*" onChange={elegirImagen} />
          </label>
          {vistaPrevia && <img className="vista-previa" src={vistaPrevia} alt="Vista previa" />}

          <label className="check">
            <input
              type="checkbox"
              checked={receta.publica}
              onChange={(e) => set('publica', e.target.checked)}
            />
            <span>
              Compartir en <strong>Explorar</strong> para que otros la vean.
              <small>Tus precios de costo no se muestran, solo la receta.</small>
            </span>
          </label>
        </section>

        {/* ---------------- Ingredientes ---------------- */}
        <section className="tarjeta">
          <h2>Ingredientes</h2>
          <p className="ayuda">
            Elegí de tu lista y poné cuánto usás en esta receta. El costo sale solo.
          </p>

          {receta.ingredientes.length === 0 && (
            <p className="ayuda">Todavía no agregaste ingredientes a esta receta.</p>
          )}

          <ul className="lineas-receta">
            {receta.ingredientes.map((linea, i) => {
              const ing = catalogo[linea.ingredienteId]
              const opciones = unidadesCompatibles(ing?.unidad ?? linea.unidad)
              return (
                <li key={i} className="linea-receta">
                  <select
                    className="input"
                    value={linea.ingredienteId}
                    onChange={(e) => cambiarLinea(i, { ingredienteId: e.target.value })}
                  >
                    {!ing && (
                      <option value={linea.ingredienteId}>{linea.nombre} (borrado)</option>
                    )}
                    {ingredientes.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nombre}
                        {o.marca ? ` · ${o.marca}` : ''}
                      </option>
                    ))}
                  </select>

                  <input
                    className="input chico"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={linea.cantidad}
                    onChange={(e) => cambiarLinea(i, { cantidad: e.target.value })}
                    aria-label="Cantidad usada"
                  />

                  <select
                    className="input chico"
                    value={linea.unidad}
                    onChange={(e) => cambiarLinea(i, { unidad: e.target.value })}
                    aria-label="Unidad"
                  >
                    {opciones.map((u) => (
                      <option key={u.valor} value={u.valor}>{u.valor}</option>
                    ))}
                  </select>

                  <span className="costo-linea">{money(calculo.lineas[i]?.costo ?? 0)}</span>

                  <button
                    className="btn-icono"
                    type="button"
                    onClick={() => quitarLinea(i)}
                    aria-label="Quitar"
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>

          <button className="btn secundario" type="button" onClick={agregarLinea}>
            + Agregar ingrediente
          </button>

          <p className="calculo-vivo">
            Costo total de la receta: <strong>{money(calculo.costoTotal)}</strong>
          </p>
        </section>

        {/* ---------------- Producción y venta ---------------- */}
        <section className="tarjeta">
          <h2>Producción y venta</h2>

          <div className="grilla-3">
            <label className="campo">
              <span>Unidades que salen *</span>
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={receta.unidadesProducidas}
                onChange={(e) => set('unidadesProducidas', e.target.value)}
                placeholder="24"
              />
              <small className="ayuda">Ej: 24 scones</small>
            </label>

            <label className="campo">
              <span>Unidades por venta</span>
              <input
                className="input"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={receta.cantidadPorVenta}
                onChange={(e) => set('cantidadPorVenta', e.target.value)}
                placeholder="3"
              />
              <small className="ayuda">Ej: bolsita de 3</small>
            </label>

            <label className="campo">
              <span>Precio por venta ($)</span>
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={receta.precioPorVenta}
                onChange={(e) => set('precioPorVenta', e.target.value)}
                placeholder="60"
              />
              <small className="ayuda">Lo que cobrás por bolsita</small>
            </label>
          </div>

          <button
            className="btn ancho"
            type="button"
            onClick={() => setMostrarCostos((v) => !v)}
          >
            {mostrarCostos ? 'Ocultar costos' : '💰 Ver costos y ganancia'}
          </button>

          {mostrarCostos && <ResumenCostos r={calculo} />}
        </section>

        {/* ---------------- Pasos ---------------- */}
        <section className="tarjeta">
          <h2>Pasos</h2>
          <ol className="lista-pasos">
            {receta.pasos.map((paso, i) => (
              <li key={i}>
                <textarea
                  className="input"
                  rows={2}
                  value={paso}
                  onChange={(e) => cambiarPaso(i, e.target.value)}
                  placeholder={`Paso ${i + 1}`}
                />
                <div className="paso-acciones">
                  <button className="btn-icono" type="button" onClick={() => moverPaso(i, -1)} aria-label="Subir">↑</button>
                  <button className="btn-icono" type="button" onClick={() => moverPaso(i, 1)} aria-label="Bajar">↓</button>
                  <button
                    className="btn-icono"
                    type="button"
                    onClick={() => set('pasos', receta.pasos.filter((_, j) => j !== i))}
                    aria-label="Quitar paso"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <button
            className="btn secundario"
            type="button"
            onClick={() => set('pasos', [...receta.pasos, ''])}
          >
            + Agregar paso
          </button>
        </section>

        {error && <p className="error">{error}</p>}

        <div className="fila acciones-finales">
          <button className="btn" type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar receta'}
          </button>
          <button className="btn secundario" type="button" onClick={() => navigate(-1)}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
