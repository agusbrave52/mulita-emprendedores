// ============================================================
//  MODAL PARA CARGAR / EDITAR UN INGREDIENTE DE TU LISTA
//  (No confundir con ModalIngrediente.jsx, que agrega una línea
//   a una receta. Este edita el producto en sí.)
//
//  Al editar muestra el historial de precios, que se arma solo:
//  cada vez que cambiás el precio queda un punto guardado.
// ============================================================

import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import {
  crearIngrediente,
  actualizarIngrediente,
  borrarIngrediente,
  escucharHistorial,
  resumirHistorial,
} from '../data/ingredientes.js'
import { UNIDADES, unidadBase } from '../lib/unidades.js'
import { precioPorUnidadBase } from '../lib/costos.js'
import { money, moneyFino, num, pct, fecha } from '../lib/formato.js'
import Icono from './Icono.jsx'

const VACIO = { nombre: '', marca: '', cantidad: '', unidad: 'g', precio: '' }

export default function ModalProducto({ ingrediente, onCerrar }) {
  const { uid } = useAuth()
  const editando = Boolean(ingrediente)

  const [form, setForm] = useState(() =>
    ingrediente
      ? {
          nombre: ingrediente.nombre ?? '',
          marca: ingrediente.marca ?? '',
          cantidad: String(ingrediente.cantidad ?? ''),
          unidad: ingrediente.unidad ?? 'g',
          precio: String(ingrediente.precio ?? ''),
        }
      : VACIO
  )
  const [historial, setHistorial] = useState([])
  const [verHistorial, setVerHistorial] = useState(false)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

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

  // El historial solo se pide si estamos editando: en uno nuevo no hay nada.
  useEffect(() => {
    if (!editando || !uid) return
    return escucharHistorial(uid, ingrediente.id, setHistorial, () => {})
  }, [editando, uid, ingrediente?.id])

  const resumen = resumirHistorial(historial)
  const unitarioActual = precioPorUnidadBase({
    cantidad: Number(form.cantidad),
    unidad: form.unidad,
    precio: Number(form.precio),
  })

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      if (editando) await actualizarIngrediente(uid, ingrediente.id, form, ingrediente)
      else await crearIngrediente(uid, form)
      onCerrar()
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  async function borrar() {
    if (
      !confirm(
        `¿Borrar "${ingrediente.nombre}"? Las recetas que lo usan conservan el precio guardado.`
      )
    )
      return
    try {
      await borrarIngrediente(uid, ingrediente.id)
      onCerrar()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="modal-fondo">
      <form
        className="modal"
        onSubmit={guardar}
        role="dialog"
        aria-modal="true"
        aria-label={editando ? 'Editar ingrediente' : 'Nuevo ingrediente'}
      >
        <header className="modal-cabecera">
          <h2>{editando ? 'Editar ingrediente' : 'Nuevo ingrediente'}</h2>
          <button className="btn-icono" type="button" onClick={onCerrar} aria-label="Cerrar"><Icono nombre="cerrar" tamano={18} /></button>
        </header>

        <div className="modal-cuerpo">
          <p className="ayuda">Cargalo tal cual viene el paquete: 1000 g de harina a $49.</p>

          <label className="campo">
            <span>Nombre *</span>
            <input
              className="input"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Harina 0000"
              autoFocus={!editando}
              required
            />
          </label>

          <label className="campo">
            <span>Marca</span>
            <input
              className="input"
              value={form.marca}
              onChange={(e) => setForm({ ...form, marca: e.target.value })}
              placeholder="Cañuelas"
            />
          </label>

          <div className="grilla-2">
            <label className="campo">
              <span>Cantidad del paquete *</span>
              <input
                className="input"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={form.cantidad}
                onChange={(e) => setForm({ ...form, cantidad: e.target.value })}
                placeholder="1000"
                required
              />
            </label>

            <label className="campo">
              <span>Unidad *</span>
              <select
                className="input"
                value={form.unidad}
                onChange={(e) => setForm({ ...form, unidad: e.target.value })}
              >
                {UNIDADES.map((u) => (
                  <option key={u.valor} value={u.valor}>{u.etiqueta}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="campo">
            <span>Precio que pagaste ($) *</span>
            <input
              className="input"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.precio}
              onChange={(e) => setForm({ ...form, precio: e.target.value })}
              placeholder="49"
              required
            />
          </label>

          {Number(form.cantidad) > 0 && form.precio !== '' && (
            <div className="costo-grande">
              <span className="ayuda">Te sale</span>
              <strong>{moneyFino(unitarioActual)}</strong>
              <span className="ayuda">por {unidadBase(form.unidad)}</span>
            </div>
          )}

          {/* ---------- Historial ---------- */}
          {editando && historial.length > 0 && (
            <div className="historial">
              <button
                type="button"
                className="historial-resumen"
                onClick={() => setVerHistorial((v) => !v)}
                aria-expanded={verHistorial}
              >
                <span>
                  <strong>Historial de precios</strong>
                  <small>
                    {resumen ? (
                      <>
                        {resumen.variacion >= 0 ? 'Subió' : 'Bajó'}{' '}
                        <span className={resumen.variacion >= 0 ? 'malo' : 'bueno'}>
                          {pct(Math.abs(resumen.variacion))}
                        </span>{' '}
                        desde {fecha(resumen.fechaDesde) || 'que lo cargaste'}
                      </>
                    ) : (
                      'Todavía no cambiaste el precio'
                    )}
                  </small>
                </span>
                <span aria-hidden="true">{verHistorial ? '▴' : '▾'}</span>
              </button>

              {verHistorial && (
                <ul className="lista-historial">
                  {historial.map((h, i) => {
                    const previo = historial[i + 1]
                    const dif = previo
                      ? ((h.precioUnitario - previo.precioUnitario) / previo.precioUnitario) * 100
                      : null
                    return (
                      <li key={h.id}>
                        <span className="historial-fecha">{fecha(h.fecha) || 'recién'}</span>
                        <span className="historial-precio">
                          {money(h.precio)} / {num(h.cantidad)} {h.unidad}
                          <small>{moneyFino(h.precioUnitario)} por {unidadBase(h.unidad)}</small>
                        </span>
                        <span className={`historial-dif ${dif == null ? '' : dif >= 0 ? 'malo' : 'bueno'}`}>
                          {dif == null ? '—' : `${dif >= 0 ? '+' : '−'}${pct(Math.abs(dif))}`}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          {error && <p className="error">{error}</p>}
        </div>

        <footer className="modal-pie">
          {editando && (
            <button type="button" className="btn-texto" onClick={borrar}>
              Borrar
            </button>
          )}
          <div className="fila" style={{ marginLeft: 'auto' }}>
            <button type="button" className="btn secundario" onClick={onCerrar}>
              Cancelar
            </button>
            <button type="submit" className="btn" disabled={guardando}>
              {guardando ? 'Guardando…' : editando ? 'Guardar' : 'Agregar'}
            </button>
          </div>
        </footer>
      </form>
    </div>
  )
}
