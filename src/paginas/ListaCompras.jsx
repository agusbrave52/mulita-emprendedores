// ============================================================
//  LISTA DE COMPRAS
//
//  Elegís qué vas a hacer esta semana y con qué cantidades, y
//  la app te dice qué comprar EN PAQUETES, que es como se compra.
//
//  Lo que elegiste se guarda en el celular (no en Firestore): es
//  una lista de esta semana, no un dato de tu negocio. Así podés
//  salir de la pantalla, volver, y sigue ahí.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { escucharMisRecetas } from '../data/recetas.js'
import { escucharIngredientes, comoCatalogo } from '../data/ingredientes.js'
import { armarListaCompras, listaComoTexto } from '../lib/compras.js'
import { money, num } from '../lib/formato.js'
import { IconoReceta } from '../componentes/SelectorIcono.jsx'
import Icono from '../componentes/Icono.jsx'

const CLAVE = 'mulita:compras'
const CLAVE_TENGO = 'mulita:compras:tengo'

function leerGuardado(clave, porDefecto) {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? porDefecto)
  } catch {
    return JSON.parse(porDefecto)
  }
}

function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    /* modo incógnito: la lista igual funciona, solo no se recuerda */
  }
}

export default function ListaCompras() {
  const { uid } = useAuth()
  const [recetas, setRecetas] = useState([])
  const [ingredientes, setIngredientes] = useState([])
  const [cantidades, setCantidades] = useState(() => leerGuardado(CLAVE, '{}')) // { recetaId: veces }
  // Los que ya están en la alacena. Se guardan en el celular igual que
  // las cantidades: es la lista de esta semana, no un inventario.
  const [tengo, setTengo] = useState(() => leerGuardado(CLAVE_TENGO, '[]'))
  const [copiado, setCopiado] = useState(false)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!uid) return
    return escucharMisRecetas(
      uid,
      (r) => {
        setRecetas(r)
        setCargando(false)
      },
      () => setCargando(false)
    )
  }, [uid])

  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, () => {})
  }, [uid])

  useEffect(() => {
    guardar(CLAVE, cantidades)
  }, [cantidades])

  useEffect(() => {
    guardar(CLAVE_TENGO, tengo)
  }, [tengo])

  const catalogo = useMemo(() => comoCatalogo(ingredientes), [ingredientes])

  const seleccion = useMemo(
    () =>
      recetas
        .filter((r) => Number(cantidades[r.id]) > 0)
        .map((r) => ({ receta: r, veces: Number(cantidades[r.id]) })),
    [recetas, cantidades]
  )

  const lista = useMemo(
    () => armarListaCompras(seleccion, catalogo, tengo),
    [seleccion, catalogo, tengo]
  )

  function poner(id, valor) {
    setCantidades((c) => ({ ...c, [id]: Math.max(0, Number(valor) || 0) }))
  }

  function limpiar() {
    setCantidades({})
    setTengo([])
  }

  function alternarTengo(id) {
    setTengo((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))
  }

  const texto = () => listaComoTexto(lista, seleccion)

  function porWhatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(texto())}`, '_blank', 'noopener')
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto())
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      /* si no deja copiar, siempre queda WhatsApp */
    }
  }

  if (cargando) return <div className="pantalla-carga"><div className="spinner" /></div>

  return (
    <div className="pagina">
      <h1>Lista de compras</h1>
      <p className="ayuda">
        Poné <strong>cuántas veces</strong> vas a hacer cada receta y te digo qué comprar, en
        paquetes. Si una receta rinde 24 y ponés 2, son dos tandas: 48 unidades.
      </p>

      {recetas.length === 0 && (
        <div className="vacio">
          <p>Todavía no tenés recetas.</p>
          <Link className="btn" to="/recetas/nueva">Crear la primera</Link>
        </div>
      )}

      {/* ---------- Qué voy a hacer ---------- */}
      {recetas.length > 0 && (
        <section className="tarjeta">
          <h2>¿Qué vas a hacer?</h2>
          <p className="ayuda">Cuántas <strong>veces</strong> hacés cada receta entera.</p>
          <ul className="lista-elegir">
            {recetas.map((r) => {
              const valor = cantidades[r.id] ?? ''
              const puesta = Number(valor) > 0
              return (
                <li key={r.id} className={puesta ? 'puesta' : ''}>
                  <span className="elegir-receta">
                    <IconoReceta receta={r} tamano={26} />
                    <span className="elegir-datos">
                      <strong>{r.titulo}</strong>
                      {r.unidadesProducidas > 0 && (
                        <small>
                          rinde {num(r.unidadesProducidas, 0)}
                          {/* El total en unidades es lo que le sirve para el
                              pedido, aunque la cuenta se haga por tandas. */}
                          {puesta && ` · te dan ${num(Number(valor) * r.unidadesProducidas, 0)}`}
                        </small>
                      )}
                    </span>
                  </span>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.5"
                    inputMode="decimal"
                    aria-label={`Cuántas veces hacés ${r.titulo}`}
                    placeholder="0"
                    value={valor}
                    onChange={(e) => poner(r.id, e.target.value)}
                  />
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* ---------- Qué comprar ---------- */}
      {seleccion.length > 0 && (
        <section className="tarjeta">
          <div className="fila entre">
            <h2>Comprá esto</h2>
            <button className="btn-texto" onClick={limpiar}>Vaciar</button>
          </div>

          {lista.items.length === 0 ? (
            <p className="ayuda">Esas recetas no tienen ingredientes cargados.</p>
          ) : (
            <>
            <ul className="lista-compras">
              {lista.items.map((i) => (
                <li key={i.ingredienteId} className={i.tengo ? 'ya-tengo' : ''}>
                  <label className="compra-check">
                    <input
                      type="checkbox"
                      checked={i.tengo}
                      onChange={() => alternarTengo(i.ingredienteId)}
                      aria-label={`Ya tengo ${i.nombre}`}
                    />
                    <span className="compra-datos">
                      <strong>{i.nombre}</strong>
                      <small className="ayuda">
                        {i.tengo ? (
                          'ya lo tenés'
                        ) : (
                          <>
                            necesitás {num(i.cantidadBase)} {i.unidad}
                            {i.sobra > 0 && ` · te sobran ${num(i.sobra)} ${i.unidad}`}
                          </>
                        )}
                      </small>
                    </span>
                  </label>
                  <span className="compra-cuanto">
                    <strong>
                      {i.paquetes} × {num(i.paquete.cantidad)} {i.paquete.unidad}
                    </strong>
                    <small>{money(i.costoCompra)}</small>
                  </span>
                </li>
              ))}
            </ul>
            <p className="ayuda">
              Tildá lo que ya tengas en casa: sigue en la lista pero no se suma a lo que vas a
              gastar, y no viaja en el mensaje de WhatsApp.
            </p>
            </>
          )}

          {lista.desconocidos.length > 0 && (
            <p className="nota-cuidado">
              <Icono nombre="alerta" tamano={16} />
              <span>
                Estos están en tus recetas pero no en tu lista de ingredientes, así que no puedo
                decirte cuánto comprar: <strong>{lista.desconocidos.map((d) => d.nombre).join(', ')}</strong>.
              </span>
            </p>
          )}

          {lista.items.length > 0 && (
            <>
              <div className="total-compras">
                <span>Vas a gastar</span>
                <strong>{money(lista.costoCompra)}</strong>
              </div>
              <p className="ayuda">
                {lista.cuantosTengo > 0 && (
                  <>
                    Sin contar {lista.cuantosTengo}{' '}
                    {lista.cuantosTengo === 1 ? 'ingrediente que ya tenés' : 'ingredientes que ya tenés'}.{' '}
                  </>
                )}
                Los ingredientes que se usan en estas recetas valen {money(lista.costoUsado)},
                los compres hoy o ya los tengas.
              </p>

              <div className="fila envolver" style={{ marginTop: '.8rem' }}>
                <button className="btn" onClick={porWhatsapp}>
                  <Icono nombre="compartir" tamano={18} />
                  Mandármela por WhatsApp
                </button>
                <button className="btn secundario" onClick={copiar}>
                  <Icono nombre={copiado ? 'check' : 'link'} tamano={18} />
                  {copiado ? 'Copiada' : 'Copiar'}
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}
