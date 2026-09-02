// ============================================================
//  Panel lateral con equivalencias de medidas caseras.
//  Se muestra/oculta con el botón ⚖️ de la barra superior.
//  Combina la tabla base de la app con las que agrega el usuario.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import {
  EQUIVALENCIAS_BASE,
  escucharEquivalencias,
  crearEquivalencia,
  borrarEquivalencia,
} from '../data/equivalencias.js'
import { FUNCION_CALCULADORA, funcionActiva } from '../data/perfil.js'
import { num } from '../lib/formato.js'
import CalculadoraCulinaria from './CalculadoraCulinaria.jsx'
import Icono from './Icono.jsx'

export default function PanelEquivalencias({ abierto, onCerrar }) {
  const { uid, perfil } = useAuth()
  // La calculadora vive acá, en el mismo lugar que las medidas, y no
  // en la barra de abajo: es de la misma familia y así no se agrega
  // otro ítem a una barra que ya está llena.
  const conCalculadora = funcionActiva(perfil, FUNCION_CALCULADORA)
  const [pestana, setPestana] = useState('tabla')
  const [propias, setPropias] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [agregando, setAgregando] = useState(false)
  const [form, setForm] = useState({ nombre: '', medida: '1 taza', gramos: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    if (!uid) return
    return escucharEquivalencias(uid, setPropias, (e) => setError(e.message))
  }, [uid])

  const lista = useMemo(() => {
    const base = EQUIVALENCIAS_BASE.map((e) => ({ ...e, id: null, propia: false }))
    const mias = propias.map((e) => ({ ...e, propia: true }))
    const todas = [...mias, ...base]
    const t = busqueda.trim().toLowerCase()
    return t ? todas.filter((e) => e.nombre.toLowerCase().includes(t)) : todas
  }, [propias, busqueda])

  async function guardar(e) {
    e.preventDefault()
    setError('')
    try {
      await crearEquivalencia(uid, form)
      setForm({ nombre: '', medida: '1 taza', gramos: '' })
      setAgregando(false)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      {abierto && <div className="panel-fondo" onClick={onCerrar} />}
      <aside className={`panel-lateral ${abierto ? 'abierto' : ''}`} aria-hidden={!abierto}>
        <div className="panel-cabecera">
          <h2>Medidas</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar"><Icono nombre="cerrar" tamano={18} /></button>
        </div>

        {conCalculadora && (
          <div className="segmentado" role="tablist">
            <button
              role="tab"
              aria-selected={pestana === 'tabla'}
              className={pestana === 'tabla' ? 'activo' : ''}
              onClick={() => setPestana('tabla')}
            >
              Equivalencias
            </button>
            <button
              role="tab"
              aria-selected={pestana === 'calc'}
              className={pestana === 'calc' ? 'activo' : ''}
              onClick={() => setPestana('calc')}
            >
              Calculadora
            </button>
          </div>
        )}

        {conCalculadora && pestana === 'calc' && <CalculadoraCulinaria uid={uid} />}

        {(!conCalculadora || pestana === 'tabla') && (
        <>
        <p className="ayuda">
          Valores aproximados de cocina. Sirven para pasar de medidas caseras a gramos.
        </p>

        <input
          className="input"
          type="search"
          placeholder="Buscar (harina, azúcar…)"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        {error && <p className="error">{error}</p>}

        <ul className="lista-equivalencias">
          {lista.map((e, i) => (
            <li key={e.id ?? `base-${i}`}>
              <div>
                <strong>{e.nombre}</strong>
                <small>{e.medida}</small>
              </div>
              <div className="equiv-valor">
                <span>{num(e.gramos, 0)} g</span>
                {e.propia && (
                  <button
                    className="btn-icono chico"
                    onClick={() => borrarEquivalencia(uid, e.id)}
                    aria-label={`Borrar ${e.nombre}`}
                  >
                    <Icono nombre="basura" tamano={15} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>

        {agregando ? (
          <form className="form-equivalencia" onSubmit={guardar}>
            <input
              className="input"
              placeholder="Nombre (ej. Almendras molidas)"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
            <div className="fila">
              <input
                className="input"
                placeholder="Medida"
                value={form.medida}
                onChange={(e) => setForm({ ...form, medida: e.target.value })}
              />
              <input
                className="input"
                type="number"
                min="0.1"
                step="0.1"
                placeholder="gramos"
                value={form.gramos}
                onChange={(e) => setForm({ ...form, gramos: e.target.value })}
                required
              />
            </div>
            <div className="fila">
              <button type="submit" className="btn">Guardar</button>
              <button type="button" className="btn secundario" onClick={() => setAgregando(false)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button className="btn secundario ancho" onClick={() => setAgregando(true)}>
            + Agregar equivalencia
          </button>
        )}
        </>
        )}
      </aside>
    </>
  )
}
