import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { obtenerReceta, borrarReceta } from '../data/recetas.js'
import { escucharIngredientes, comoCatalogo } from '../data/ingredientes.js'
import { calcularReceta } from '../lib/costos.js'
import { num } from '../lib/formato.js'
import ResumenCostos from '../componentes/ResumenCostos.jsx'

export default function VerReceta() {
  const { id } = useParams()
  const { uid } = useAuth()
  const navigate = useNavigate()

  const [receta, setReceta] = useState(null)
  const [ingredientes, setIngredientes] = useState([])
  const [mostrarCostos, setMostrarCostos] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, () => {})
  }, [uid])

  useEffect(() => {
    let vivo = true
    obtenerReceta(id)
      .then((r) => {
        if (!vivo) return
        if (!r) setError('No encontramos esa receta.')
        else setReceta(r)
      })
      .catch((e) => setError(e.message))
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
  }, [id])

  const esMia = receta?.ownerId === uid

  // Para MIS recetas uso mi catálogo actual (precios de hoy).
  // Para recetas de otros uso el snapshot guardado en la receta.
  const catalogo = useMemo(
    () => (esMia ? comoCatalogo(ingredientes) : {}),
    [esMia, ingredientes]
  )
  const calculo = useMemo(
    () => (receta ? calcularReceta(receta, catalogo) : null),
    [receta, catalogo]
  )

  async function eliminar() {
    if (!confirm(`¿Borrar la receta "${receta.titulo}"? No se puede deshacer.`)) return
    try {
      await borrarReceta(uid, receta)
      navigate('/recetas')
    } catch (e) {
      setError(e.message)
    }
  }

  if (cargando) return <div className="pantalla-carga"><div className="spinner" /></div>
  if (error) return <div className="pagina"><p className="error">{error}</p></div>
  if (!receta) return null

  return (
    <div className="pagina">
      {receta.imagenUrl && (
        <img className="foto-receta" src={receta.imagenUrl} alt={receta.titulo} />
      )}

      <div className="fila entre">
        <h1>{receta.titulo}</h1>
        {esMia && (
          <div className="fila">
            <Link className="btn secundario" to={`/recetas/${receta.id}/editar`}>Editar</Link>
            <button className="btn-icono" onClick={eliminar} aria-label="Borrar">🗑</button>
          </div>
        )}
      </div>

      {!esMia && receta.autorNombre && (
        <p className="ayuda">Receta de <strong>{receta.autorNombre}</strong></p>
      )}

      {receta.descripcion && <p>{receta.descripcion}</p>}

      <section className="tarjeta">
        <h2>Ingredientes</h2>
        <ul className="lista-simple">
          {receta.ingredientes.map((l, i) => (
            <li key={i}>
              <strong>{num(l.cantidad)} {l.unidad}</strong> de {l.nombre}
            </li>
          ))}
        </ul>
        <p className="ayuda">
          Rinde {num(receta.unidadesProducidas, 0)} unidades
          {receta.cantidadPorVenta > 0 &&
            ` · se vende de a ${num(receta.cantidadPorVenta, 0)}`}
        </p>
      </section>

      {receta.pasos.length > 0 && (
        <section className="tarjeta">
          <h2>Preparación</h2>
          <ol className="lista-pasos-ver">
            {receta.pasos.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        </section>
      )}

      {esMia && (
        <section className="tarjeta">
          <button className="btn ancho" onClick={() => setMostrarCostos((v) => !v)}>
            {mostrarCostos ? 'Ocultar costos' : '💰 Ver costos y ganancia'}
          </button>
          {mostrarCostos && <ResumenCostos r={calculo} />}
        </section>
      )}
    </div>
  )
}
