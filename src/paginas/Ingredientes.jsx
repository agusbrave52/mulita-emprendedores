// ============================================================
//  TUS INGREDIENTES
//  La lista se lee de un vistazo: nombre, paquete y cuánto te
//  sale la unidad. Cargar y editar pasan por un modal, así la
//  pantalla no se llena de campos.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { escucharIngredientes } from '../data/ingredientes.js'
import { unidadBase } from '../lib/unidades.js'
import { precioPorUnidadBase } from '../lib/costos.js'
import { money, moneyFino, num } from '../lib/formato.js'
import ModalProducto from '../componentes/ModalProducto.jsx'
import ModalInicioRapido from '../componentes/ModalInicioRapido.jsx'
import ModalComparar from '../componentes/ModalComparar.jsx'
import Icono from '../componentes/Icono.jsx'

export default function Ingredientes() {
  const { uid } = useAuth()
  const [lista, setLista] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [modal, setModal] = useState(null) // { ingrediente } | { ingrediente: null } | null
  const [inicioRapido, setInicioRapido] = useState(false)
  const [comparando, setComparando] = useState(null) // { ingrediente } | null
  const [recienAgregados, setRecienAgregados] = useState(0)
  const [error, setError] = useState('')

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
      (i) => i.nombre.toLowerCase().includes(t) || (i.marca ?? '').toLowerCase().includes(t)
    )
  }, [lista, busqueda])

  return (
    <div className="pagina">
      <div className="fila entre">
        <h1>Ingredientes</h1>
        <button className="btn" onClick={() => setModal({ ingrediente: null })}>
          <Icono nombre="mas" tamano={18} />
          Agregar
        </button>
      </div>

      <p className="ayuda">
        Cargá lo que comprás tal cual viene el paquete. En la receta usás solo la cantidad que
        necesitás y la app calcula el resto.
      </p>

      {lista.length > 4 && (
        <input
          className="input"
          type="search"
          placeholder="Buscar…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      )}

      {error && <p className="error">{error}</p>}
      {cargando && <p className="ayuda">Cargando ingredientes…</p>}

      {recienAgregados > 0 && (
        <p className="nota-buena">
          <Icono nombre="check" tamano={16} />
          <span>Listo, agregué {recienAgregados}. Revisá los precios cuando vayas al súper.</span>
        </p>
      )}

      {/* La lista vacía es donde se pierde a la mayoría de la gente:
          en vez de dejarla mirando la nada, le ofrecemos el atajo. */}
      {!cargando && lista.length === 0 && !busqueda && (
        <div className="vacio vacio-inicio">
          <Icono nombre="ingredientes" tamano={40} />
          <p><strong>Empezá con los de siempre</strong></p>
          <p className="ayuda">
            Te cargo harina, azúcar, huevos y compañía con los tamaños de paquete ya puestos.
            Vos revisás los precios. Después agregás los tuyos.
          </p>
          <div className="fila envolver" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={() => setInicioRapido(true)}>
              <Icono nombre="rayo" tamano={18} />
              Cargar los de siempre
            </button>
            <button className="btn secundario" onClick={() => setModal({ ingrediente: null })}>
              Cargar uno a mano
            </button>
          </div>
        </div>
      )}

      {!cargando && lista.length > 0 && filtrados.length === 0 && (
        <div className="vacio">
          <p>Ninguno coincide con la búsqueda.</p>
        </div>
      )}

      <ul className="lista-productos">
        {filtrados.map((ing) => (
          <li key={ing.id}>
            <button className="producto" onClick={() => setModal({ ingrediente: ing })}>
              <span className="producto-datos">
                <strong>{ing.nombre}</strong>
                {ing.marca && <small className="ayuda">{ing.marca}</small>}
                <small className="ayuda">
                  {num(ing.cantidad)} {ing.unidad} — {money(ing.precio)}
                </small>
              </span>
              <span className="producto-unitario">
                <strong>{moneyFino(precioPorUnidadBase(ing))}</strong>
                <small>por {unidadBase(ing.unidad)}</small>
              </span>
              <Icono nombre="derecha" tamano={18} className="linea-flecha" />
            </button>
          </li>
        ))}
      </ul>

      {lista.length > 0 && (
        <>
          <p className="ayuda">
            {lista.length} {lista.length === 1 ? 'ingrediente' : 'ingredientes'}. Tocá cualquiera
            para editarlo y ver cómo cambió su precio.
          </p>
          <div className="fila envolver">
            <button className="btn-texto" onClick={() => setInicioRapido(true)}>
              <Icono nombre="rayo" tamano={16} />
              Sumar de la lista de siempre
            </button>
            <button className="btn-texto" onClick={() => setComparando({ ingrediente: null })}>
              <Icono nombre="balanza" tamano={16} />
              ¿Me conviene el paquete grande?
            </button>
          </div>
        </>
      )}

      {modal && (
        <ModalProducto ingrediente={modal.ingrediente} onCerrar={() => setModal(null)} />
      )}

      {comparando && (
        <ModalComparar
          ingrediente={comparando.ingrediente}
          lista={lista}
          onCerrar={() => setComparando(null)}
        />
      )}

      {inicioRapido && (
        <ModalInicioRapido
          uid={uid}
          yaTengo={lista}
          onCerrar={() => setInicioRapido(false)}
          onListo={(n) => {
            setRecienAgregados(n)
            setTimeout(() => setRecienAgregados(0), 8000)
          }}
        />
      )}
    </div>
  )
}
