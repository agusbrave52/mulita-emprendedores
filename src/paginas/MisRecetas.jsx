import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { escucharMisRecetas } from '../data/recetas.js'
import { escucharIngredientes, comoCatalogo } from '../data/ingredientes.js'
import { calcularReceta } from '../lib/costos.js'
import { money, num } from '../lib/formato.js'

export default function MisRecetas() {
  const { uid } = useAuth()
  const [recetas, setRecetas] = useState([])
  const [ingredientes, setIngredientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, () => {})
  }, [uid])

  useEffect(() => {
    if (!uid) return
    return escucharMisRecetas(
      uid,
      (r) => {
        setRecetas(r)
        setCargando(false)
      },
      (e) => {
        setError(e.message)
        setCargando(false)
      }
    )
  }, [uid])

  const catalogo = useMemo(() => comoCatalogo(ingredientes), [ingredientes])

  return (
    <div className="pagina">
      <div className="fila entre">
        <h1>Mis recetas</h1>
        <Link className="btn" to="/recetas/nueva">+ Nueva</Link>
      </div>

      {error && <p className="error">{error}</p>}
      {cargando && <p className="ayuda">Cargando…</p>}

      {!cargando && recetas.length === 0 && (
        <div className="vacio">
          <p>Todavía no tenés recetas.</p>
          <p className="ayuda">
            Primero cargá tus <Link to="/ingredientes">ingredientes</Link> y después creá tu
            primera receta.
          </p>
        </div>
      )}

      <div className="grilla-recetas">
        {recetas.map((r) => {
          const c = calcularReceta(r, catalogo)
          return (
            <Link key={r.id} to={`/recetas/${r.id}`} className="tarjeta receta-card">
              {r.imagenUrl ? (
                <img src={r.imagenUrl} alt="" className="receta-thumb" />
              ) : (
                <div className="receta-thumb placeholder" aria-hidden="true">🍞</div>
              )}
              <div className="receta-info">
                <strong>{r.titulo}</strong>
                <small className="ayuda">
                  {num(r.unidadesProducidas, 0)} unidades · costo {money(c.costoTotal)}
                </small>
                {c.ventasPosibles > 0 && (
                  <small className={c.gananciaTotal < 0 ? 'malo' : 'bueno'}>
                    Ganancia total: {money(c.gananciaTotal)}
                  </small>
                )}
                {r.publica && <span className="etiqueta">Pública</span>}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
