import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { escucharRecetasPublicas } from '../data/recetas.js'
import { num } from '../lib/formato.js'

export default function Explorar() {
  const [recetas, setRecetas] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    return escucharRecetasPublicas(
      (r) => {
        setRecetas(r)
        setCargando(false)
      },
      (e) => {
        setError(e.message)
        setCargando(false)
      }
    )
  }, [])

  const filtradas = useMemo(() => {
    const t = busqueda.trim().toLowerCase()
    if (!t) return recetas
    return recetas.filter(
      (r) =>
        r.titulo.toLowerCase().includes(t) ||
        (r.autorNombre ?? '').toLowerCase().includes(t)
    )
  }, [recetas, busqueda])

  return (
    <div className="pagina">
      <h1>Explorar</h1>
      <p className="ayuda">Recetas que otros usuarios eligieron compartir.</p>

      <input
        className="input"
        type="search"
        placeholder="Buscar receta o autor…"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      {error && <p className="error">{error}</p>}
      {cargando && <p className="ayuda">Cargando…</p>}

      {!cargando && filtradas.length === 0 && (
        <div className="vacio">
          <p>Todavía no hay recetas compartidas.</p>
          <p className="ayuda">
            Podés ser el primero: marcá una receta tuya como pública al editarla.
          </p>
        </div>
      )}

      <div className="grilla-recetas">
        {filtradas.map((r) => (
          <Link key={r.id} to={`/recetas/${r.id}`} className="tarjeta receta-card">
            {r.imagenUrl ? (
              <img src={r.imagenUrl} alt="" className="receta-thumb" />
            ) : (
              <div className="receta-thumb placeholder" aria-hidden="true">🍰</div>
            )}
            <div className="receta-info">
              <strong>{r.titulo}</strong>
              <small className="ayuda">
                {r.autorNombre ? `por ${r.autorNombre}` : 'Anónimo'} ·{' '}
                {num(r.unidadesProducidas, 0)} unidades
              </small>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
