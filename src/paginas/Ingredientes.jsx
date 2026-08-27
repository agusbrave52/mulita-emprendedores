// ============================================================
//  PANTALLA DE INGREDIENTES
//  Este archivo es el "patrón de referencia": si entendés cómo
//  funciona esta pantalla, entendés todas las demás.
//
//  El flujo es siempre el mismo:
//   1. useEffect -> se suscribe a Firestore (escuchar…)
//   2. Firestore avisa de cada cambio -> setEstado
//   3. El formulario llama a crear/actualizar/borrar
//   4. No hace falta refrescar: la suscripción actualiza sola
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import {
  escucharIngredientes,
  crearIngrediente,
  actualizarIngrediente,
  borrarIngrediente,
} from '../data/ingredientes.js'
import { UNIDADES, unidadBase } from '../lib/unidades.js'
import { precioPorUnidadBase } from '../lib/costos.js'
import { money, moneyFino, num } from '../lib/formato.js'

const FORM_VACIO = { nombre: '', marca: '', cantidad: '', unidad: 'g', precio: '' }

export default function Ingredientes() {
  const { uid } = useAuth()
  const [lista, setLista] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [form, setForm] = useState(FORM_VACIO)
  const [editandoId, setEditandoId] = useState(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(
      uid,
      (datos) => {
        setLista(datos)
        setCargando(false)
      },
      (e) => {
        setError(e.message)
        setCargando(false)
      }
    )
  }, [uid])

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase()
    if (!t) return lista
    return lista.filter(
      (i) =>
        i.nombre.toLowerCase().includes(t) || (i.marca ?? '').toLowerCase().includes(t)
    )
  }, [lista, busqueda])

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      if (editandoId) {
        await actualizarIngrediente(uid, editandoId, form)
      } else {
        await crearIngrediente(uid, form)
      }
      setForm(FORM_VACIO)
      setEditandoId(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  function editar(ing) {
    setEditandoId(ing.id)
    setForm({
      nombre: ing.nombre,
      marca: ing.marca ?? '',
      cantidad: String(ing.cantidad),
      unidad: ing.unidad,
      precio: String(ing.precio),
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function eliminar(ing) {
    if (!confirm(`¿Borrar "${ing.nombre}"? Las recetas que lo usan conservan el precio guardado.`))
      return
    try {
      await borrarIngrediente(uid, ing.id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="pagina">
      <h1>Ingredientes</h1>
      <p className="ayuda">
        Cargá lo que comprás tal cual viene el paquete. Ejemplo: 1000 g de harina 0000 a $49.
        Después, en la receta, usás solo la cantidad que necesitás y la app calcula el resto.
      </p>

      <form className="tarjeta form-ingrediente" onSubmit={guardar}>
        <h2>{editandoId ? 'Editar ingrediente' : 'Nuevo ingrediente'}</h2>

        <div className="grilla-2">
          <label className="campo">
            <span>Nombre *</span>
            <input
              className="input"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Harina 0000"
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
        </div>

        <div className="grilla-3">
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

          <label className="campo">
            <span>Precio pagado ($) *</span>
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
        </div>

        {form.cantidad > 0 && form.precio !== '' && (
          <p className="calculo-vivo">
            Precio unitario:{' '}
            <strong>
              {moneyFino(precioPorUnidadBase({
                cantidad: Number(form.cantidad),
                unidad: form.unidad,
                precio: Number(form.precio),
              }))}{' '}
              por {unidadBase(form.unidad)}
            </strong>
          </p>
        )}

        {error && <p className="error">{error}</p>}

        <div className="fila">
          <button className="btn" type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Agregar'}
          </button>
          {editandoId && (
            <button
              className="btn secundario"
              type="button"
              onClick={() => {
                setEditandoId(null)
                setForm(FORM_VACIO)
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="fila entre">
        <h2>Tu lista ({lista.length})</h2>
        <input
          className="input chico"
          type="search"
          placeholder="Buscar…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {cargando && <p className="ayuda">Cargando ingredientes…</p>}

      {!cargando && filtrados.length === 0 && (
        <div className="vacio">
          <p>
            {lista.length === 0
              ? 'Todavía no cargaste ningún ingrediente. Empezá con los que más usás.'
              : 'No hay ingredientes que coincidan con la búsqueda.'}
          </p>
        </div>
      )}

      <ul className="lista-ingredientes">
        {filtrados.map((ing) => (
          <li key={ing.id} className="tarjeta item">
            <div className="item-info">
              <strong>{ing.nombre}</strong>
              {ing.marca && <small> · {ing.marca}</small>}
              <div className="ayuda">
                {num(ing.cantidad)} {ing.unidad} — {money(ing.precio)}
                {' · '}
                <span className="destacado">
                  {moneyFino(precioPorUnidadBase(ing))} / {unidadBase(ing.unidad)}
                </span>
              </div>
            </div>
            <div className="item-acciones">
              <button className="btn-icono" onClick={() => editar(ing)} aria-label="Editar">✏️</button>
              <button className="btn-icono" onClick={() => eliminar(ing)} aria-label="Borrar">🗑</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
