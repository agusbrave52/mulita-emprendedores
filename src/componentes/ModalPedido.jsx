// ============================================================
//  ANOTAR UN PEDIDO
//
//  Un pedido casi nunca es una sola cosa: "3 scones y 4 brownies".
//  Por eso los productos son una lista, y de cada uno se puede
//  elegir una receta tuya (y se completa solo el nombre y el
//  precio) o escribir lo que sea a mano.
//
//  Y después está la cuenta, que tiene tres finales distintos:
//  te paga justo, te queda debiendo, o te sobra plata —y ahí
//  decidís si le devolvés el vuelto o se lo dejás a favor—.
//
//  ---------------------------------------------------------
//  EL CLIENTE Y SU SALDO
//
//  El nombre se elige de los que ya existen, y eso no es solo
//  comodidad: si escribís "luisina" donde antes pusiste
//  "Luisina", se crean dos clientes y la deuda queda partida en
//  dos fichas que nadie va a juntar nunca.
//
//  Lo que traía de antes se muestra arriba (informativo) y se
//  aplica abajo (accionable), y están separados a propósito:
//  arriba todavía no sabemos cuánto sale el pedido, así que no
//  se puede saber cuánto saldo entra.
// ============================================================

import { useMemo, useState } from 'react'
import {
  EFECTIVO,
  COBRADO,
  ESTADOS,
  ETIQUETA_ESTADO,
  ETIQUETA_PAGO,
  MAX_ITEMS,
  MEDIOS_PAGO,
  PENDIENTE,
  actualizarPedido,
  borrarPedido,
  crearPedido,
  estadoDePago,
  itemVacio,
  hoyISO,
  itemsDe,
  TIPO_VENTA,
  totalDeItems,
} from '../data/pedidos.js'
import {
  clientesRecientes,
  fichaSinPedido,
  nombreCanonico,
  nombresDeClientes,
  resumirClientes,
  saldoAplicable,
} from '../data/clientes.js'
import { calcularReceta } from '../lib/costos.js'
import { mensajeFirestore } from '../lib/errores.js'
import { money } from '../lib/formato.js'
import Icono from './Icono.jsx'

// OJO: acá decía `new Date().toISOString().slice(0,10)`, que da la
// fecha en UTC. En Uruguay (UTC−3), anotar algo a las 22:00 lo dejaba
// fechado al día SIGUIENTE — y con el cierre del día eso significa que
// la venta de esta noche no aparecía en el cierre de hoy.
const hoy = () => hoyISO()

function tituloModal(editando, esVenta) {
  if (esVenta) return editando ? 'Editar venta' : 'Venta rápida'
  return editando ? 'Editar pedido' : 'Nuevo pedido'
}

export default function ModalPedido({
  uid,
  pedido = null,
  tipo = null,
  pedidos = [],
  recetas = [],
  catalogo = {},
  onCerrar,
}) {
  const editando = Boolean(pedido)

  // Una VENTA suelta es el mismo formulario con casi todo sacado: no
  // hay para quién, no hay para cuándo y no hay estado que seguir. Se
  // vendió, se cobró, listo. Cada campo de más es un campo que hace
  // que en la feria no se anote nada.
  const esVenta = (tipo ?? pedido?.tipo) === TIPO_VENTA

  const [form, setForm] = useState(() => {
    const items = itemsDe(pedido)
    const venta = (tipo ?? pedido?.tipo) === TIPO_VENTA
    return {
      cliente: pedido?.cliente ?? '',
      items: items.length > 0 ? items : [itemVacio()],
      // Una venta suelta nace cobrada: ya pasó.
      estado: pedido?.estado ?? (venta ? COBRADO : PENDIENTE),
      fechaEntrega: pedido?.fechaEntrega || hoy(),
      medioPago: pedido?.medioPago ?? '',
      // `abonaCon` es el nombre viejo del campo: lo leemos para que los
      // pedidos anotados antes de este cambio no pierdan el dato.
      pagado: pedido?.pagado ?? pedido?.abonaCon ?? '',
      dejarAFavor: Boolean(pedido?.dejarAFavor),
      // Guardamos SÍ/NO y no el monto: el monto depende del total, que
      // sigue cambiando mientras se agregan productos. Si guardáramos
      // el número, agregar un producto después lo dejaría desactualizado.
      usarSaldo: Number(pedido?.saldoUsado) > 0,
      nota: pedido?.nota ?? '',
    }
  })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const total = totalDeItems(form.items)

  // ---------- El cliente ----------
  const fichas = useMemo(() => resumirClientes(pedidos), [pedidos])
  const conocidos = useMemo(() => nombresDeClientes(fichas), [fichas])
  const recientes = useMemo(() => clientesRecientes(pedidos, 6), [pedidos])

  // Lo que el cliente traía de ANTES de este pedido. Excluir el pedido
  // que se está editando es imprescindible: si no, al abrir un pedido
  // donde quedaron $120 a favor, la app le ofrecería usar esos mismos
  // $120 en él, contando la plata dos veces.
  const previo = useMemo(
    () => fichaSinPedido(pedidos, form.cliente, pedido?.id),
    [pedidos, form.cliente, pedido?.id]
  )

  const aplicable = saldoAplicable(previo.tieneAFavor, total)
  const saldoUsado = form.usarSaldo ? aplicable : 0

  const pago = estadoDePago({
    total,
    pagado: form.pagado,
    dejarAFavor: form.dejarAFavor,
    saldoUsado,
  })

  // Ganancia sumada de los productos que salieron de una receta tuya.
  // Los escritos a mano no suman: no sabemos qué cuestan.
  const ganancia = useMemo(() => {
    let suma = 0
    let hayAlguno = false
    for (const it of form.items) {
      const receta = recetas.find((r) => r.id === it.recetaId)
      if (!receta) continue
      const c = calcularReceta(receta, catalogo)
      if (!(c.costoPorVenta > 0)) continue
      hayAlguno = true
      suma += ((Number(it.precioUnitario) || 0) - c.costoPorVenta) * (Number(it.cantidad) || 0)
    }
    return hayAlguno ? Math.round(suma * 100) / 100 : null
  }, [form.items, recetas, catalogo])

  /**
   * Al soltar el campo, el nombre se ajusta a cómo ya estaba escrito.
   * Escribir "luisina" y que quede "Luisina" es lo que evita tener dos
   * fichas de la misma persona.
   */
  function acomodarNombre() {
    setForm((f) => ({ ...f, cliente: nombreCanonico(f.cliente, conocidos) }))
  }

  function cambiarItem(i, cambios) {
    setForm((f) => ({
      ...f,
      items: f.items.map((it, j) => (j === i ? { ...it, ...cambios } : it)),
    }))
  }

  function elegirReceta(i, id) {
    const receta = recetas.find((r) => r.id === id)
    if (!receta) return cambiarItem(i, { recetaId: '' })
    cambiarItem(i, {
      recetaId: id,
      producto: receta.titulo,
      precioUnitario:
        receta.precioPorVenta > 0 ? receta.precioPorVenta : form.items[i].precioUnitario,
    })
  }

  function agregarItem() {
    setForm((f) => ({ ...f, items: [...f.items, itemVacio()] }))
  }

  function quitarItem(i) {
    setForm((f) => ({
      ...f,
      items: f.items.length <= 1 ? f.items : f.items.filter((_, j) => j !== i),
    }))
  }

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      const datos = {
        ...form,
        tipo: esVenta ? TIPO_VENTA : undefined,
        cliente: esVenta ? '' : nombreCanonico(form.cliente, conocidos),
        // En una venta suelta lo cobrado es el total: no hay a quién
        // seguirle una deuda, así que preguntarlo sería puro trámite.
        pagado: esVenta ? total : form.pagado,
        saldoUsado: esVenta ? 0 : saldoUsado,
      }
      if (editando) await actualizarPedido(uid, pedido.id, datos)
      else await crearPedido(uid, datos)
      onCerrar()
    } catch (err) {
      setError(mensajeFirestore(err))
      setGuardando(false)
    }
  }

  async function eliminar() {
    // El texto nombra QUÉ se borra y por cuánto. "¿Borrar el pedido de
    // ?" era lo que salía en una venta suelta, que no tiene cliente —y
    // un cartel que no dice qué se está por borrar no es una
    // confirmación, es un trámite que se acepta sin leer.
    const que = esVenta
      ? `esta venta de ${money(pedido.total)}`
      : `el pedido de ${pedido.cliente} (${money(pedido.total)})`
    const aviso = esVenta
      ? `¿Borrar ${que}?\n\nSe descuenta del cierre del día. No se puede deshacer.`
      : `¿Borrar ${que}?\n\nNo se puede deshacer.`
    if (!confirm(aviso)) return
    try {
      await borrarPedido(uid, pedido.id)
      onCerrar()
    } catch (err) {
      setError(mensajeFirestore(err))
    }
  }

  return (
    <div className="modal-fondo">
      <form
        className="modal"
        onSubmit={enviar}
        role="dialog"
        aria-modal="true"
        aria-label={tituloModal(editando, esVenta)}
      >
        <header className="modal-cabecera">
          <h2>{tituloModal(editando, esVenta)}</h2>
          <button className="btn-icono" type="button" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </header>

        <div className="modal-cuerpo">
          {esVenta && (
            <p className="ayuda">
              Para la feria o el mostrador: anotás qué vendiste y listo. Queda cobrada y con la
              fecha de hoy, y entra en el cierre del día igual que un pedido.
            </p>
          )}

          {!esVenta && (
          <>
          <label className="campo">
            <span>¿Para quién? *</span>
            <input
              className="input"
              value={form.cliente}
              onChange={(e) => setForm({ ...form, cliente: e.target.value })}
              onBlur={acomodarNombre}
              list="clientes-conocidos"
              placeholder="Luisina"
              maxLength={60}
              autoFocus={!editando}
              required
            />
            {/* El desplegable nativo: escribís las primeras letras y
                aparece. Sirve igual para escribir un nombre nuevo. */}
            <datalist id="clientes-conocidos">
              {conocidos.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>

          {/* Los últimos, a un toque. Desaparecen apenas hay un nombre
              escrito: ya cumplieron y no tienen por qué seguir ocupando
              lugar en un formulario que es largo. */}
          {!form.cliente.trim() && recientes.length > 0 && (
            <div className="chips-clientes">
              <small className="ayuda">Últimos clientes</small>
              <div className="fila envolver">
                {recientes.map((f) => (
                  <button
                    key={f.clave}
                    type="button"
                    className="chip chico"
                    onClick={() => setForm((v) => ({ ...v, cliente: f.nombre }))}
                  >
                    {f.nombre}
                    {f.leDebe > 0 && <em className="chip-saldo debe">debe</em>}
                    {f.tieneAFavor > 0 && <em className="chip-saldo favor">a favor</em>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Lo que traía de antes. Informativo: acá todavía no sabemos
              cuánto sale este pedido. */}
          {previo.leDebe > 0 && (
            <p className="nota-cuidado">
              <Icono nombre="alerta" tamano={16} />
              <span>
                <strong>{previo.nombre} te debe {money(previo.leDebe)}</strong> de antes
                {previo.cantidad > 0 && (
                  <> ({previo.cantidad} pedido{previo.cantidad === 1 ? '' : 's'} anterior
                    {previo.cantidad === 1 ? '' : 'es'})</>
                )}
                . Eso es aparte de este pedido.
              </span>
            </p>
          )}
          {previo.tieneAFavor > 0 && (
            <p className="nota-buena">
              <Icono nombre="caja" tamano={16} />
              <span>
                <strong>{previo.nombre} tiene {money(previo.tieneAFavor)} a favor</strong> de antes.
                Más abajo podés usarlo en este pedido.
              </span>
            </p>
          )}

          </>
          )}

          {/* ---------- Los productos ---------- */}
          <div className="campo">
            <span>{esVenta ? '¿Qué vendiste? *' : '¿Qué le hacés? *'}</span>
            <ul className="lista-items">
              {form.items.map((it, i) => (
                <li key={i} className="item-pedido">
                  <div className="fila entre">
                    <strong className="item-numero">Producto {i + 1}</strong>
                    {form.items.length > 1 && (
                      <button
                        className="btn-icono"
                        type="button"
                        onClick={() => quitarItem(i)}
                        aria-label={`Quitar el producto ${i + 1}`}
                      >
                        <Icono nombre="cerrar" tamano={16} />
                      </button>
                    )}
                  </div>

                  {recetas.length > 0 && (
                    <select
                      className="input"
                      value={it.recetaId}
                      aria-label={`Receta del producto ${i + 1}`}
                      onChange={(e) => elegirReceta(i, e.target.value)}
                    >
                      <option value="">— Escribir a mano —</option>
                      {recetas.map((r) => (
                        <option key={r.id} value={r.id}>{r.titulo}</option>
                      ))}
                    </select>
                  )}

                  <input
                    className="input"
                    value={it.producto}
                    onChange={(e) => cambiarItem(i, { producto: e.target.value })}
                    placeholder="Scones de queso"
                    maxLength={80}
                    aria-label={`Nombre del producto ${i + 1}`}
                    required
                  />

                  <div className="fila-dos">
                    <label className="campo">
                      <span>Cantidad</span>
                      <input
                        className="input"
                        type="number"
                        min="1"
                        inputMode="numeric"
                        value={it.cantidad}
                        onChange={(e) => cambiarItem(i, { cantidad: e.target.value })}
                        required
                      />
                    </label>
                    <label className="campo">
                      <span>Precio de cada una</span>
                      <input
                        className="input"
                        type="number"
                        min="0"
                        inputMode="decimal"
                        value={it.precioUnitario}
                        onChange={(e) => cambiarItem(i, { precioUnitario: e.target.value })}
                        placeholder="180"
                      />
                    </label>
                  </div>

                  {Number(it.cantidad) > 0 && Number(it.precioUnitario) > 0 && (
                    <div className="item-subtotal">
                      <span>
                        {Number(it.cantidad)} × {money(Number(it.precioUnitario))}
                      </span>
                      <strong>
                        {money(Number(it.cantidad) * Number(it.precioUnitario))}
                      </strong>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {form.items.length < MAX_ITEMS && (
              <button className="btn-texto" type="button" onClick={agregarItem}>
                <Icono nombre="mas" tamano={16} />
                Agregar otro producto
              </button>
            )}
          </div>

          {/* Con saldo aplicado se lee como un ticket: el detalle en
              chico y la caja destacada solo para lo que hay que cobrar
              hoy, que es el único número que se mira. */}
          {saldoUsado > 0 ? (
            <div className="cuenta-pedido">
              <div className="linea">
                <span>Sale</span>
                <span>{money(total)}</span>
              </div>
              <div className="linea descuento">
                <span>Usa de su saldo a favor</span>
                <span>− {money(saldoUsado)}</span>
              </div>
              <div className="total-pedido">
                <span>Te tiene que pagar hoy</span>
                <strong>{money(pago.aPagar)}</strong>
              </div>
            </div>
          ) : (
            <div className="total-pedido">
              <span>Te tiene que pagar</span>
              <strong>{money(total)}</strong>
            </div>
          )}

          {ganancia !== null && ganancia !== 0 && (
            <p className={ganancia >= 0 ? 'nota-buena' : 'nota-cuidado'}>
              <Icono nombre={ganancia >= 0 ? 'check' : 'alerta'} tamano={16} />
              <span>
                {ganancia >= 0 ? (
                  <>De eso, <strong>{money(ganancia)}</strong> es tu ganancia.</>
                ) : (
                  <>
                    Con esos precios <strong>perdés {money(Math.abs(ganancia))}</strong> en este
                    pedido.
                  </>
                )}
              </span>
            </p>
          )}

          {/* ---------- Cómo paga ---------- */}
          {!esVenta && (
          <>
          <div className="campo">
            <span>¿Cómo paga?</span>
            <div className="fila envolver">
              {MEDIOS_PAGO.map((m) => (
                <button
                  key={m || 'sin'}
                  type="button"
                  className={`chip chico ${form.medioPago === m ? 'activo' : ''}`}
                  onClick={() => setForm({ ...form, medioPago: m })}
                >
                  {ETIQUETA_PAGO[m]}
                </button>
              ))}
            </div>
          </div>

          {/* Acá SÍ se puede aplicar: ya sabemos cuánto sale el pedido.
              Es lo que hace que un saldo a favor se pueda gastar; sin
              esto quedaría anotado para siempre y la ficha mentiría. */}
          {aplicable > 0 && (
            <label className="check-funcion">
              <input
                type="checkbox"
                checked={form.usarSaldo}
                onChange={(e) => setForm({ ...form, usarSaldo: e.target.checked })}
              />
              <span>
                <strong>
                  Usar {money(aplicable)} de lo que {previo.nombre} tiene a favor
                </strong>
                <small>
                  {aplicable < previo.tieneAFavor
                    ? `Le quedarían ${money(previo.tieneAFavor - aplicable)} para la próxima.`
                    : 'Con esto queda en cero: ya no le queda saldo.'}
                </small>
              </span>
            </label>
          )}

          <label className="campo">
            <span>¿Cuánto te pagó?</span>
            <input
              className="input"
              type="number"
              min="0"
              inputMode="decimal"
              value={form.pagado}
              onChange={(e) => setForm({ ...form, pagado: e.target.value })}
              placeholder="0"
            />
            <small className="ayuda">
              {saldoUsado > 0
                ? `De su bolsillo tiene que poner ${money(pago.aPagar)}. Dejalo en cero si todavía no te pagó.`
                : 'Dejalo en cero si todavía no te pagó nada. Si te pagó de más o de menos, abajo te digo cómo queda la cuenta.'}
            </small>
          </label>

          {/* Cuando sobra plata hay que decidir qué se hace con ella.
              La app no lo puede adivinar: en efectivo lo normal es dar
              el vuelto, pero también puede quedar a cuenta. */}
          {pago.sobra > 0 && (
            <label className="check-funcion">
              <input
                type="checkbox"
                checked={form.dejarAFavor}
                onChange={(e) => setForm({ ...form, dejarAFavor: e.target.checked })}
              />
              <span>
                <strong>Dejarle {money(pago.sobra)} a favor</strong>
                <small>
                  En vez de devolverle el vuelto, queda anotado como saldo para el próximo pedido.
                </small>
              </span>
            </label>
          )}

          {/* ---------- Cómo quedó la cuenta ---------- */}
          {pago.hayAlgoQueAvisar && (
            <>
              {pago.debe > 0 && (
                <div className="saldo debe">
                  <span>
                    <Icono nombre="alerta" tamano={16} />
                    Te queda debiendo
                  </span>
                  <strong>{money(pago.debe)}</strong>
                </div>
              )}
              {pago.aFavor > 0 && (
                <div className="saldo favor">
                  <span>
                    <Icono nombre="caja" tamano={16} />
                    Le queda a favor
                  </span>
                  <strong>{money(pago.aFavor)}</strong>
                </div>
              )}
              {pago.vuelto > 0 && (
                <div className="saldo vuelto">
                  <span>
                    <Icono nombre="dinero" tamano={16} />
                    {form.medioPago === EFECTIVO ? 'Devolvele de vuelto' : 'Le tenés que devolver'}
                  </span>
                  <strong>{money(pago.vuelto)}</strong>
                </div>
              )}
            </>
          )}

          </>
          )}

          {!esVenta && (
          <div className="fila-dos">
            <label className="campo">
              <span>¿Para cuándo?</span>
              <input
                className="input"
                type="date"
                value={form.fechaEntrega}
                onChange={(e) => setForm({ ...form, fechaEntrega: e.target.value })}
              />
            </label>
            <label className="campo">
              <span>Estado</span>
              <select
                className="input"
                value={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.value })}
              >
                {ESTADOS.map((e2) => (
                  <option key={e2} value={e2}>{ETIQUETA_ESTADO[e2]}</option>
                ))}
              </select>
            </label>
          </div>
          )}

          <label className="campo">
            <span>Nota <em>(opcional)</em></span>
            <textarea
              className="input"
              rows={2}
              value={form.nota}
              onChange={(e) => setForm({ ...form, nota: e.target.value })}
              maxLength={300}
              placeholder="Sin nueces · Pasa a buscarlo ella"
            />
          </label>

          {error && <p className="error">{error}</p>}
        </div>

        <footer className="modal-pie">
          {editando && (
            <button type="button" className="btn-texto peligro" onClick={eliminar}>
              Borrar {esVenta ? 'la venta' : 'el pedido'}
            </button>
          )}
          <div className="fila" style={{ marginLeft: 'auto' }}>
            <button type="button" className="btn secundario" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn" disabled={guardando}>
              {guardando ? 'Guardando…' : editando ? 'Guardar' : esVenta ? 'Cobrar' : 'Anotar'}
            </button>
          </div>
        </footer>
      </form>
    </div>
  )
}
