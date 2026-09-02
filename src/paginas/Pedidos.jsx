// ============================================================
//  PEDIDOS Y VENTAS
//
//  La pantalla contesta tres preguntas, en este orden:
//    ¿qué tengo que hacer?  ¿quién me debe?  ¿cuánto gané?
//
//  Lo de "quién me debe" es la mitad del motivo de anotar los
//  pedidos: lo entregado y no cobrado es plata tuya que está
//  dando vueltas, y sin anotarlo se pierde de vista.
//
//  La pantalla está partida en dos pestañas, y la división es la
//  de dos preguntas que no se contestan igual:
//
//    PEDIDOS  → ¿qué tengo que hacer y quién me debe?
//    MI CAJA  → de lo que entró, ¿cuánto es mío de verdad?
//
//  Juntas no funcionaban: la agenda es una lista larga que se
//  revisa a la mañana, y el cierre es un número que se mira a la
//  noche. Mezclarlas dejaba el número escondido abajo de todo.
//
//  La ficha de clientes contesta la segunda pregunta de una:
//  quién te debe, quién tiene plata a favor y quién está a mano.
//  Se muestra plegada a los que TIENEN saldo, porque los que
//  están al día no requieren que hagas nada.
//
//  Sobre los filtros: los tres que están a la vista —DE HOY,
//  ATRASADOS y ME DEBEN— son los que llevan a hacer algo. Los
//  demás (mes, cliente, producto, fechas) están detrás de "Más
//  filtros", porque se usan de vez en cuando y no valen el
//  espacio. Cada atajo muestra su número al lado: si dice 0, no
//  hace falta ni tocarlo, y queda deshabilitado.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { escucharMisRecetas } from '../data/recetas.js'
import { escucharIngredientes, comoCatalogo } from '../data/ingredientes.js'
import {
  COBRADO,
  ENTREGADO,
  ETIQUETA_ESTADO,
  ETIQUETA_PAGO,
  ORDENES_PEDIDOS,
  PENDIENTE,
  SIGUIENTE_ESTADO,
  avanzarEstado,
  clientesDePedidos,
  cuentaDe,
  escucharPedidos,
  estaAtrasado,
  filtrarPedidos,
  hoyISO,
  itemsDe,
  mesesConPedidos,
  nombreDeMes,
  ordenarPedidos,
  productosDePedidos,
  resumenItems,
  resumirPedidos,
  TIPO_PEDIDO,
  TIPO_VENTA,
} from '../data/pedidos.js'
import { resumirClientes } from '../data/clientes.js'
import { FUNCION_PEDIDOS, funcionActiva } from '../data/perfil.js'
import { mensajeFirestore } from '../lib/errores.js'
import { fechaCorta, money } from '../lib/formato.js'
import ModalPedido from '../componentes/ModalPedido.jsx'
import CajaDelDia from '../componentes/CajaDelDia.jsx'
import Icono from '../componentes/Icono.jsx'

const ORDEN_ESTADOS = [PENDIENTE, ENTREGADO, COBRADO]

const FILTROS_VACIOS = {
  texto: '',
  mes: '',
  cliente: '',
  producto: '',
  estado: '',
  desde: '',
  hasta: '',
  soloDeben: false,
  soloAtrasados: false,
  soloHoy: false,
}

export default function Pedidos() {
  const { uid, perfil, cargando: cargandoPerfil } = useAuth()
  const [pedidos, setPedidos] = useState([])
  const [recetas, setRecetas] = useState([])
  const [ingredientes, setIngredientes] = useState([])
  const [filtros, setFiltros] = useState(FILTROS_VACIOS)
  const [orden, setOrden] = useState('recientes')
  const [masFiltros, setMasFiltros] = useState(false)
  const [verTodosLosClientes, setVerTodosLosClientes] = useState(false)
  const [pestana, setPestana] = useState('pedidos')
  const [modal, setModal] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!uid) return
    return escucharPedidos(
      uid,
      (p) => {
        setPedidos(p)
        setCargando(false)
      },
      (e) => {
        setError(mensajeFirestore(e))
        setCargando(false)
      }
    )
  }, [uid])

  useEffect(() => {
    if (!uid) return
    return escucharMisRecetas(uid, setRecetas, () => {})
  }, [uid])

  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, () => {})
  }, [uid])

  const catalogo = useMemo(() => comoCatalogo(ingredientes), [ingredientes])
  const hoy = useMemo(() => hoyISO(), [])

  // La agenda muestra PEDIDOS. Las ventas sueltas ya están cerradas y
  // llenarían la lista de cosas sobre las que no hay nada que hacer;
  // viven en la otra pestaña, que es donde importan.
  const soloPedidos = useMemo(
    () => filtrarPedidos(pedidos, { tipo: TIPO_PEDIDO }),
    [pedidos]
  )

  // La ficha se calcula sobre TODOS los pedidos, nunca sobre lo
  // filtrado: una deuda no deja de existir porque estés mirando
  // septiembre.
  const fichas = useMemo(() => resumirClientes(pedidos), [pedidos])
  const conSaldo = useMemo(() => fichas.filter((f) => !f.alDia), [fichas])

  const meses = useMemo(() => mesesConPedidos(pedidos), [pedidos])
  const clientes = useMemo(() => clientesDePedidos(pedidos), [pedidos])
  const productos = useMemo(() => productosDePedidos(pedidos), [pedidos])

  // Los contadores de los atajos se calculan sobre TODOS los pedidos,
  // no sobre lo filtrado: si no, al filtrar el número cambiaría solo y
  // dejaría de servir como aviso.
  const cuantosHoy = useMemo(
    () => soloPedidos.filter((p) => (p.fechaEntrega ?? '') === hoy).length,
    [soloPedidos, hoy]
  )
  const cuantosAtrasados = useMemo(
    () => soloPedidos.filter((p) => estaAtrasado(p, hoy)).length,
    [soloPedidos, hoy]
  )
  const cuantosDeben = useMemo(
    () => filtrarPedidos(soloPedidos, { soloDeben: true }).length,
    [soloPedidos]
  )

  const visibles = useMemo(
    () => ordenarPedidos(filtrarPedidos(soloPedidos, { ...filtros, hoy }), orden),
    [soloPedidos, filtros, orden, hoy]
  )

  // El resumen habla de lo que estás mirando, no de todo: si filtraste
  // por un mes, "cobrado" tiene que ser el de ese mes.
  const resumen = useMemo(() => resumirPedidos(visibles), [visibles])

  const hayFiltro = useMemo(
    () => JSON.stringify(filtros) !== JSON.stringify(FILTROS_VACIOS),
    [filtros]
  )

  // Se agrupa por estado salvo que ya se haya elegido uno: ahí la lista
  // va plana, que es lo que se espera al ordenar por precio.
  const grupos = useMemo(
    () =>
      filtros.estado === ''
        ? ORDEN_ESTADOS.map((e) => ({ estado: e, lista: visibles.filter((p) => p.estado === e) }))
        : [{ estado: filtros.estado, lista: visibles }],
    [visibles, filtros.estado]
  )

  function set(cambios) {
    setFiltros((f) => ({ ...f, ...cambios }))
  }

  async function avanzar(pedido) {
    try {
      await avanzarEstado(uid, pedido)
    } catch (e) {
      setError(mensajeFirestore(e))
    }
  }

  if (cargandoPerfil) return <div className="pantalla-carga"><div className="spinner" /></div>
  if (perfil && !funcionActiva(perfil, FUNCION_PEDIDOS)) return <Navigate to="/cuenta" replace />

  return (
    <div className="pagina">
      <div className="fila entre">
        <h1>{pestana === 'pedidos' ? 'Pedidos' : 'Mi caja'}</h1>
        {pestana === 'pedidos' ? (
          <button className="btn" onClick={() => setModal({ pedido: null })}>
            <Icono nombre="mas" tamano={18} />
            Anotar
          </button>
        ) : (
          /* La venta rápida vive en la caja y no en la agenda: es plata
             que ya entró, no algo pendiente de hacer. */
          <button className="btn" onClick={() => setModal({ pedido: null, tipo: TIPO_VENTA })}>
            <Icono nombre="mas" tamano={18} />
            Venta rápida
          </button>
        )}
      </div>

      <div className="pestanas-pedidos" role="tablist">
        <button
          role="tab"
          aria-selected={pestana === 'pedidos'}
          className={pestana === 'pedidos' ? 'activo' : ''}
          onClick={() => setPestana('pedidos')}
        >
          <Icono nombre="etiqueta" tamano={16} />
          Pedidos
        </button>
        <button
          role="tab"
          aria-selected={pestana === 'caja'}
          className={pestana === 'caja' ? 'activo' : ''}
          onClick={() => setPestana('caja')}
        >
          <Icono nombre="dinero" tamano={16} />
          Mi caja
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {pestana === 'caja' && (
        <CajaDelDia
          pedidos={pedidos}
          recetas={recetas}
          catalogo={catalogo}
          onAbrir={(p) => setModal({ pedido: p })}
        />
      )}

      {pestana === 'pedidos' && (
        <>

      {/* ---------- Buscar y filtrar ---------- */}
      {soloPedidos.length > 0 && (
        <section className="filtros-pedidos">
          <input
            className="input"
            type="search"
            placeholder="Buscar por cliente, producto o nota…"
            value={filtros.texto}
            onChange={(e) => set({ texto: e.target.value })}
          />

          <div className="fila envolver">
            <button
              className={`chip chico ${!hayFiltro ? 'activo' : ''}`}
              onClick={() => setFiltros(FILTROS_VACIOS)}
            >
              Todos ({soloPedidos.length})
            </button>
            <button
              className={`chip chico ${filtros.soloHoy ? 'activo' : ''} ${
                cuantosHoy > 0 && !filtros.soloHoy ? 'destacado-hoy' : ''
              }`}
              onClick={() => set({ soloHoy: !filtros.soloHoy })}
              disabled={cuantosHoy === 0 && !filtros.soloHoy}
            >
              De hoy ({cuantosHoy})
            </button>
            <button
              className={`chip chico ${filtros.soloAtrasados ? 'activo' : ''} ${
                cuantosAtrasados > 0 && !filtros.soloAtrasados ? 'urgente' : ''
              }`}
              onClick={() => set({ soloAtrasados: !filtros.soloAtrasados })}
              disabled={cuantosAtrasados === 0 && !filtros.soloAtrasados}
            >
              Atrasados ({cuantosAtrasados})
            </button>
            <button
              className={`chip chico ${filtros.soloDeben ? 'activo' : ''}`}
              onClick={() => set({ soloDeben: !filtros.soloDeben })}
              disabled={cuantosDeben === 0 && !filtros.soloDeben}
            >
              Me deben ({cuantosDeben})
            </button>
            <button className="chip chico" onClick={() => setMasFiltros((v) => !v)}>
              {masFiltros ? 'Menos filtros' : 'Más filtros'}
            </button>
          </div>

          {masFiltros && (
            <div className="filtros-avanzados">
              <div className="fila-dos">
                <label className="campo">
                  <span>Estado</span>
                  <select
                    className="input"
                    value={filtros.estado}
                    onChange={(e) => set({ estado: e.target.value })}
                  >
                    <option value="">Todos</option>
                    {ORDEN_ESTADOS.map((e) => (
                      <option key={e} value={e}>{ETIQUETA_ESTADO[e]}</option>
                    ))}
                  </select>
                </label>
                <label className="campo">
                  <span>Mes de entrega</span>
                  <select
                    className="input"
                    value={filtros.mes}
                    onChange={(e) => set({ mes: e.target.value, desde: '', hasta: '' })}
                  >
                    <option value="">Todos</option>
                    {meses.map((m) => (
                      <option key={m} value={m}>{nombreDeMes(m)}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="fila-dos">
                <label className="campo">
                  <span>Cliente</span>
                  <select
                    className="input"
                    value={filtros.cliente}
                    onChange={(e) => set({ cliente: e.target.value })}
                  >
                    <option value="">Todos</option>
                    {clientes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="campo">
                  <span>Producto</span>
                  <select
                    className="input"
                    value={filtros.producto}
                    onChange={(e) => set({ producto: e.target.value })}
                  >
                    <option value="">Todos</option>
                    {productos.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Un rango a mano, para cuando el mes no alcanza:
                  "lo de la semana de la feria", por ejemplo. */}
              <div className="fila-dos">
                <label className="campo">
                  <span>Desde</span>
                  <input
                    className="input"
                    type="date"
                    value={filtros.desde}
                    onChange={(e) => set({ desde: e.target.value, mes: '' })}
                  />
                </label>
                <label className="campo">
                  <span>Hasta</span>
                  <input
                    className="input"
                    type="date"
                    value={filtros.hasta}
                    onChange={(e) => set({ hasta: e.target.value, mes: '' })}
                  />
                </label>
              </div>
            </div>
          )}

          <div className="fila entre">
            <label className="orden-pedidos">
              <span>Ordenar por</span>
              <select className="input" value={orden} onChange={(e) => setOrden(e.target.value)}>
                {ORDENES_PEDIDOS.map((o) => (
                  <option key={o.clave} value={o.clave}>{o.etiqueta}</option>
                ))}
              </select>
            </label>
            {hayFiltro && (
              <button className="btn-texto" onClick={() => setFiltros(FILTROS_VACIOS)}>
                Limpiar
              </button>
            )}
          </div>
        </section>
      )}

      {/* ---------- Resumen de lo que estás mirando ---------- */}
      {soloPedidos.length > 0 && (
        <>
          <div className="tarjetas-resumen">
            <div className="tarjeta-dato">
              <small>Por hacer</small>
              <strong>{money(resumen.porHacer)}</strong>
              <small className="ayuda">
                {resumen.pendientes} pedido{resumen.pendientes === 1 ? '' : 's'}
              </small>
            </div>
            <div className="tarjeta-dato acento">
              <small>Te deben</small>
              <strong>{money(resumen.porCobrar)}</strong>
              <small className="ayuda">entregado sin cobrar</small>
            </div>
            <div className="tarjeta-dato bueno">
              <small>Cobrado</small>
              <strong>{money(resumen.cobrado)}</strong>
              <small className="ayuda">{hayFiltro ? 'de lo filtrado' : 'en total'}</small>
            </div>
          </div>
          {hayFiltro && (
            <p className="ayuda">
              Viendo {visibles.length} de {soloPedidos.length} pedidos. Los números de arriba son de
              esos {visibles.length}.
            </p>
          )}
        </>
      )}

      {/* ---------- Clientes ---------- */}
      {fichas.length > 0 && (
        <section className="tarjeta">
          <div className="fila entre">
            <h2>Clientes ({fichas.length})</h2>
            {fichas.length > conSaldo.length && (
              <button
                className="btn-texto"
                onClick={() => setVerTodosLosClientes((v) => !v)}
              >
                {verTodosLosClientes ? 'Solo los que tienen saldo' : 'Ver todos'}
              </button>
            )}
          </div>

          {conSaldo.length === 0 && !verTodosLosClientes ? (
            <p className="nota-buena">
              <Icono nombre="check" tamano={16} />
              <span>Están todos al día: nadie te debe y nadie tiene saldo a favor.</span>
            </p>
          ) : (
            <ul className="lista-clientes">
              {(verTodosLosClientes ? fichas : conSaldo).map((f) => (
                <li key={f.clave} className="cliente">
                  {/* Tocar el cliente filtra la lista de abajo por él:
                      es la forma de contestar "¿de qué me debe?" sin
                      inventar otra pantalla. */}
                  <button
                    className="cliente-datos"
                    onClick={() =>
                      set({ cliente: filtros.cliente === f.nombre ? '' : f.nombre })
                    }
                    aria-pressed={filtros.cliente === f.nombre}
                  >
                    <strong>{f.nombre}</strong>
                    <small className="ayuda">
                      {f.cantidad} pedido{f.cantidad === 1 ? '' : 's'} · {money(f.comprado)} en total
                    </small>
                  </button>
                  <div className="cliente-saldo">
                    {f.leDebe > 0 && (
                      <span className="etiqueta-saldo debe">te debe {money(f.leDebe)}</span>
                    )}
                    {f.tieneAFavor > 0 && (
                      <span className="etiqueta-saldo favor">
                        {money(f.tieneAFavor)} a favor
                      </span>
                    )}
                    {f.alDia && <span className="etiqueta-saldo ok">al día</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="ayuda">
            Tocá un cliente para ver solo sus pedidos. El saldo sale de sus pedidos: cuando pasás
            uno a <strong>cobrado</strong>, la deuda se salda sola.
          </p>
        </section>
      )}

      {/* ---------- Vacío ---------- */}
      {!cargando && soloPedidos.length === 0 && (
        <div className="vacio vacio-inicio">
          <Icono nombre="caja" tamano={40} />
          <p><strong>Todavía no anotaste ningún pedido</strong></p>
          <p className="ayuda">
            Anotá para quién es, qué le hacés y a cuánto. La app te va a decir cuánto ganás en
            cada uno y cuánta plata te deben.
          </p>
          <button className="btn" onClick={() => setModal({ pedido: null })}>
            <Icono nombre="mas" tamano={18} />
            Anotar el primero
          </button>
        </div>
      )}

      {!cargando && soloPedidos.length > 0 && visibles.length === 0 && (
        <div className="vacio">
          <p>Ningún pedido coincide con lo que buscás.</p>
          <button className="btn secundario" onClick={() => setFiltros(FILTROS_VACIOS)}>
            Limpiar filtros
          </button>
        </div>
      )}

      {/* ---------- Listas ---------- */}
      {grupos.map(({ estado, lista }) =>
        lista.length === 0 ? null : (
          <section className="tarjeta" key={estado}>
            <h2>{ETIQUETA_ESTADO[estado]} ({lista.length})</h2>
            <ul className="lista-pedidos">
              {lista.map((p) => {
                const pago = cuentaDe(p)
                const atrasado = estaAtrasado(p, hoy)
                return (
                  <li key={p.id} className={`pedido ${estado} ${atrasado ? 'atrasado' : ''}`}>
                    <button className="pedido-datos" onClick={() => setModal({ pedido: p })}>
                      <strong>{p.cliente}</strong>
                      <small>{resumenItems(itemsDe(p))}</small>
                      {p.fechaEntrega && (
                        <small className={atrasado ? 'malo' : 'ayuda'}>
                          {atrasado ? 'era para el ' : 'para el '}
                          {fechaCorta(p.fechaEntrega)}
                        </small>
                      )}
                      {p.medioPago && (
                        <small className="ayuda">
                          paga con {ETIQUETA_PAGO[p.medioPago].toLowerCase()}
                        </small>
                      )}
                      {p.nota && <small className="ayuda">{p.nota}</small>}
                    </button>
                    <div className="pedido-derecha">
                      <strong>{money(p.total)}</strong>
                      {pago.saldoUsado > 0 && (
                        <span className="etiqueta-saldo favor">
                          usó {money(pago.saldoUsado)}
                        </span>
                      )}
                      {/* Las etiquetas de saldo solo salen cuando hay algo
                          raro: un pedido recién anotado y sin pagar es lo
                          normal y no lleva ningún cartel. */}
                      {pago.hayAlgoQueAvisar && pago.debe > 0 && (
                        <span className="etiqueta-saldo debe">debe {money(pago.debe)}</span>
                      )}
                      {pago.aFavor > 0 && (
                        <span className="etiqueta-saldo favor">a favor {money(pago.aFavor)}</span>
                      )}
                      {SIGUIENTE_ESTADO[estado] && (
                        <button className="btn secundario chico" onClick={() => avanzar(p)}>
                          {ETIQUETA_ESTADO[SIGUIENTE_ESTADO[estado]]}
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      )}

      {soloPedidos.length > 0 && (
        <p className="ayuda">
          Tocá un pedido para editarlo. El botón de la derecha lo pasa al siguiente estado:
          pendiente → entregado → cobrado.
        </p>
      )}

      {recetas.length === 0 && soloPedidos.length === 0 && (
        <p className="ayuda">
          Si cargás tus <Link to="/recetas">recetas</Link>, al anotar un pedido te digo también
          cuánto ganás con él.
        </p>
      )}
        </>
      )}

      {modal && (
        <ModalPedido
          uid={uid}
          pedido={modal.pedido}
          tipo={modal.tipo}
          pedidos={pedidos}
          recetas={recetas}
          catalogo={catalogo}
          onCerrar={() => setModal(null)}
        />
      )}
    </div>
  )
}
