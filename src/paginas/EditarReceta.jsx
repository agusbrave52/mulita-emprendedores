// ============================================================
//  CREAR / EDITAR RECETA
//  Tres bloques: datos generales, ingredientes, pasos.
//  El botón "Ver costos" abre el resumen con todos los cálculos.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { escucharIngredientes, comoCatalogo, contarUsos } from '../data/ingredientes.js'
import {
  recetaVacia,
  obtenerReceta,
  crearReceta,
  actualizarReceta,
  subirImagen,
  escucharMisRecetas,
} from '../data/recetas.js'
import { calcularReceta } from '../lib/costos.js'
import { fotoDePrecio } from '../lib/analisis.js'
import { money, num } from '../lib/formato.js'
import ResumenCostos from '../componentes/ResumenCostos.jsx'
import ModalPrecio from '../componentes/ModalPrecio.jsx'
import EstimadorEnergia from '../componentes/EstimadorEnergia.jsx'
import SelectorIcono from '../componentes/SelectorIcono.jsx'
import ModalIngrediente from '../componentes/ModalIngrediente.jsx'
import Icono from '../componentes/Icono.jsx'
import { comprimirImagen, pesoLegible } from '../lib/imagen.js'
import { storageActivo } from '../lib/firebase.js'

// Atajos para los gastos más típicos de un emprendimiento de comida.
// Los que tienen `modo` abren la calculadora ya posicionada.
const COSTOS_SUGERIDOS = [
  { concepto: 'Horno', modo: 'horno', icono: 'horno' },
  { concepto: 'Luz (aparatos)', modo: 'aparato', icono: 'rayo' },
  { concepto: 'Mi tiempo', modo: 'tiempo', icono: 'reloj' },
  { concepto: 'Packaging', icono: 'caja' },
  { concepto: 'Etiquetas', icono: 'etiqueta' },
  { concepto: 'Transporte', icono: 'camion' },
]

// Adivina qué pestaña de la calculadora abrir según cómo se llama la fila.
function modoParaConcepto(concepto = '') {
  const t = concepto.toLowerCase()
  if (t.includes('tiempo')) return 'tiempo'
  if (t.includes('horno') || t.includes('gas')) return 'horno'
  if (t.includes('luz') || t.includes('aparato')) return 'aparato'
  return 'horno'
}

export default function EditarReceta() {
  const { id } = useParams()
  const { uid } = useAuth()
  const navigate = useNavigate()

  const [receta, setReceta] = useState(recetaVacia)
  const [ingredientes, setIngredientes] = useState([])
  const [archivo, setArchivo] = useState(null)
  const [vistaPrevia, setVistaPrevia] = useState('')
  const [pesos, setPesos] = useState(null) // { original, final }
  const [mostrarCostos, setMostrarCostos] = useState(false)
  const [precioAbierto, setPrecioAbierto] = useState(false)
  const [estimador, setEstimador] = useState(null) // { modo, indice } | null
  const [modalIngrediente, setModalIngrediente] = useState(null) // { indice } | null
  const [misRecetas, setMisRecetas] = useState([])
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [cargando, setCargando] = useState(Boolean(id))

  // Catálogo de ingredientes del usuario
  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, (e) => setError(e.message))
  }, [uid])

  // Tus recetas, solo para saber qué ingredientes usás más y ofrecerlos
  // primero. Si falla, no pasa nada: la lista sale sin orden preferente.
  useEffect(() => {
    if (!uid) return
    return escucharMisRecetas(uid, setMisRecetas, () => {})
  }, [uid])

  // Si estamos editando, traemos la receta
  useEffect(() => {
    if (!id) return
    let vivo = true
    obtenerReceta(id)
      .then((r) => {
        if (!vivo) return
        if (!r) return setError('No encontramos esa receta.')
        if (r.ownerId !== uid) return setError('Esta receta no es tuya.')
        setReceta({ ...recetaVacia(), ...r })
        setVistaPrevia(r.imagenUrl ?? '')
      })
      .catch((e) => setError(e.message))
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
  }, [id, uid])

  const catalogo = useMemo(() => comoCatalogo(ingredientes), [ingredientes])
  const usos = useMemo(() => contarUsos(misRecetas), [misRecetas])
  const calculo = useMemo(() => calcularReceta(receta, catalogo), [receta, catalogo])

  function set(campo, valor) {
    setReceta((r) => ({ ...r, [campo]: valor }))
  }

  // ---------- Ingredientes de la receta ----------
  // Todo pasa por el modal: abrimos con el índice de la línea que se
  // está tocando, o con null si es una nueva.

  function abrirIngrediente(indice) {
    if (ingredientes.length === 0) {
      setError('Primero cargá ingredientes en la sección Ingredientes.')
      return
    }
    setError('')
    setModalIngrediente({ indice })
  }

  function guardarLinea(linea) {
    setReceta((r) => {
      const lineas = [...r.ingredientes]
      const i = modalIngrediente?.indice
      if (i == null) lineas.push(linea)
      else lineas[i] = linea
      return { ...r, ingredientes: lineas }
    })
    setModalIngrediente(null)
  }

  function quitarLinea(indice) {
    setReceta((r) => ({ ...r, ingredientes: r.ingredientes.filter((_, i) => i !== indice) }))
    setModalIngrediente(null)
  }

  // ---------- Otros costos ----------

  function agregarOtroCosto(concepto = '') {
    let indice = 0
    setReceta((r) => {
      const lista = [...(r.otrosCostos ?? []), { concepto, monto: '' }]
      indice = lista.length - 1
      return { ...r, otrosCostos: lista }
    })
    return indice
  }

  // Toca un atajo: agrega la fila y, si ese concepto se puede calcular,
  // abre la calculadora apuntando a esa fila.
  function usarAtajo(sugerencia) {
    const indice = (receta.otrosCostos ?? []).length
    agregarOtroCosto(sugerencia.concepto)
    if (sugerencia.modo) setEstimador({ modo: sugerencia.modo, indice })
  }

  // La calculadora devuelve { concepto, monto }: lo pega en la fila
  // que la abrió, o crea una nueva si se abrió desde el botón general.
  function aplicarEstimacion({ concepto, monto }) {
    const redondeado = Math.round(monto * 100) / 100
    setReceta((r) => {
      const lista = [...(r.otrosCostos ?? [])]
      const i = estimador?.indice
      if (i != null && lista[i]) lista[i] = { concepto, monto: redondeado }
      else lista.push({ concepto, monto: redondeado })
      return { ...r, otrosCostos: lista }
    })
    setEstimador(null)
  }

  function cambiarOtroCosto(indice, cambios) {
    setReceta((r) => {
      const lista = [...(r.otrosCostos ?? [])]
      lista[indice] = { ...lista[indice], ...cambios }
      return { ...r, otrosCostos: lista }
    })
  }

  function quitarOtroCosto(indice) {
    setReceta((r) => ({
      ...r,
      otrosCostos: (r.otrosCostos ?? []).filter((_, i) => i !== indice),
    }))
  }

  // Solo ofrecemos los atajos que todavía no usaste.
  const sugerenciasDisponibles = COSTOS_SUGERIDOS.filter(
    (s) => !(receta.otrosCostos ?? []).some((o) => o.concepto.startsWith(s.concepto))
  )

  // ---------- Pasos ----------

  function cambiarPaso(indice, texto) {
    setReceta((r) => {
      const pasos = [...r.pasos]
      pasos[indice] = texto
      return { ...r, pasos }
    })
  }

  function moverPaso(indice, delta) {
    setReceta((r) => {
      const pasos = [...r.pasos]
      const destino = indice + delta
      if (destino < 0 || destino >= pasos.length) return r
      ;[pasos[indice], pasos[destino]] = [pasos[destino], pasos[indice]]
      return { ...r, pasos }
    })
  }

  // ---------- Imagen ----------

  async function elegirImagen(e) {
    const f = e.target.files?.[0]
    if (!f) return
    setError('')

    // Comprimimos ANTES de validar el tamaño: una foto de celular de
    // 4 MB queda en 200 KB y pasa sin problema. Si validáramos primero
    // rechazaríamos fotos que en realidad se pueden subir.
    const { archivo: comprimido, original, final } = await comprimirImagen(f)

    if (final > 3 * 1024 * 1024) {
      setError('Incluso comprimida la imagen pesa más de 3 MB. Probá con otra.')
      return
    }

    setArchivo(comprimido)
    setPesos({ original, final })
    setVistaPrevia(URL.createObjectURL(comprimido))
  }

  // ---------- Guardar ----------

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      // Guardamos junto con la receta cuánto costaba y a cuánto se vendía
      // HOY. Es lo que después permite avisarle "el costo subió 14% desde
      // que pusiste este precio". Se saca del cálculo que ya está en
      // pantalla: no cuesta ni una lectura extra.
      const conFoto = { ...receta, snapshotPrecio: fotoDePrecio(calculo) }

      let recetaId = id

      if (recetaId) {
        await actualizarReceta(uid, recetaId, conFoto)
      } else {
        recetaId = await crearReceta(uid, conFoto)
      }

      if (archivo) {
        const url = await subirImagen(uid, recetaId, archivo)
        await actualizarReceta(uid, recetaId, { ...conFoto, imagenUrl: url })
      }

      navigate(`/recetas/${recetaId}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) return <div className="pantalla-carga"><div className="spinner" /></div>

  return (
    <div className="pagina">
      <h1>{id ? 'Editar receta' : 'Nueva receta'}</h1>

      {/* form-receta le da a las tarjetas de adentro el mismo aire que
          tienen en el resto de las pantallas. Sin esto quedan pegadas. */}
      <form className="form-receta" onSubmit={guardar}>
        {/* ---------------- Datos generales ---------------- */}
        <section className="tarjeta">
          <h2>Datos de la receta</h2>

          <div className="fila-titulo">
            <div className="campo">
              <span>Ícono</span>
              <SelectorIcono valor={receta.icono} onCambiar={(i) => set('icono', i)} />
            </div>

            <label className="campo">
              <span>Título *</span>
              <input
                className="input"
                value={receta.titulo}
                onChange={(e) => set('titulo', e.target.value)}
                placeholder="Scones de queso"
                required
                // En una copia el título es de quien la escribió. Se puede
                // cambiar todo lo demás —ingredientes, pasos, costos— pero
                // no rebautizarla, que es lo que la haría pasar por propia.
                readOnly={Boolean(receta.copiadaDe)}
                aria-readonly={Boolean(receta.copiadaDe)}
              />
              {receta.copiadaDe && (
                <small className="ayuda">
                  El título queda como lo puso quien la escribió. Todo lo demás lo podés cambiar.
                </small>
              )}
            </label>
          </div>

          <label className="campo">
            <span>Descripción</span>
            <textarea
              className="input"
              rows={3}
              value={receta.descripcion}
              onChange={(e) => set('descripcion', e.target.value)}
              placeholder="Ideal para vender en bolsitas de 3."
            />
          </label>

          {storageActivo ? (
            <label className="campo">
              <span>Imagen (opcional)</span>
              <input className="input" type="file" accept="image/*" onChange={elegirImagen} />
            </label>
          ) : (
            <p className="ayuda">
              Las fotos todavía no están activadas. Tu receta se muestra con el ícono que elegiste
              arriba.
            </p>
          )}
          {vistaPrevia && <img className="vista-previa" src={vistaPrevia} alt="Vista previa" />}
          {pesos && pesos.final < pesos.original && (
            <p className="ayuda">
              La achicamos de {pesoLegible(pesos.original)} a{' '}
              <strong>{pesoLegible(pesos.final)}</strong> antes de subirla, para que cargue rápido
              y ocupe menos.
            </p>
          )}

          {receta.copiadaDe && (
            <p className="aviso">
              Esta receta es una <strong>copia</strong> de la de otra persona, de cuando existía
              Explorar. El título queda como estaba; todo lo demás lo podés cambiar.
            </p>
          )}
        </section>

        {/* ---------------- Ingredientes ---------------- */}
        <section className="tarjeta">
          <h2>Ingredientes</h2>
          <p className="ayuda">
            Poné cuánto usás de cada uno en esta receta. El costo sale solo.
          </p>

          {receta.ingredientes.length === 0 ? (
            <div className="vacio">
              <p>Todavía no agregaste ingredientes.</p>
            </div>
          ) : (
            <ul className="lista-ingredientes-receta">
              {receta.ingredientes.map((linea, i) => {
                const roto = !calculo.lineas[i]?.encontrado || !calculo.lineas[i]?.compatible
                return (
                  <li key={i}>
                    <button
                      type="button"
                      className={`linea-legible ${roto ? 'rota' : ''}`}
                      onClick={() => abrirIngrediente(i)}
                    >
                      <span className="linea-texto">
                        <strong>{linea.nombre}</strong>
                        <small>
                          {num(linea.cantidad)} {linea.unidad}
                          {roto && ' · revisalo'}
                        </small>
                      </span>
                      <span className="linea-costo">{money(calculo.lineas[i]?.costo ?? 0)}</span>
                      <Icono nombre="derecha" tamano={18} className="linea-flecha" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          <button className="btn secundario ancho" type="button" onClick={() => abrirIngrediente(null)}>
            + Agregar ingrediente
          </button>

          <p className="calculo-vivo">
            Materia prima: <strong>{money(calculo.costoIngredientes)}</strong>
          </p>
        </section>

        {/* ---------------- Otros costos ---------------- */}
        <section className="tarjeta">
          <h2>Otros costos</h2>
          <p className="ayuda">
            Lo que no es ingrediente pero igual pagás. Poné lo que gastás en <strong>esta
            tanda</strong>, no en el mes: si el horno te consume unos $40 de gas por horneada,
            va $40.
          </p>

          {sugerenciasDisponibles.length > 0 && (
            <div className="chips">
              {sugerenciasDisponibles.map((s) => (
                <button
                  key={s.concepto}
                  type="button"
                  className="chip-agregar"
                  onClick={() => usarAtajo(s)}
                >
                  <Icono nombre={s.icono} tamano={16} />
                  {s.concepto}
                </button>
              ))}
            </div>
          )}

          {estimador && (
            <EstimadorEnergia
              modoInicial={estimador.modo}
              onAplicar={aplicarEstimacion}
              onCerrar={() => setEstimador(null)}
            />
          )}

          <ul className="lineas-receta lineas-otros">
            {(receta.otrosCostos ?? []).map((o, i) => (
              <li key={i} className="linea-otro">
                <input
                  className="input"
                  value={o.concepto}
                  onChange={(e) => cambiarOtroCosto(i, { concepto: e.target.value })}
                  placeholder="Concepto (ej. Bolsitas)"
                  aria-label="Concepto"
                />
                <input
                  className="input chico"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={o.monto}
                  onChange={(e) => cambiarOtroCosto(i, { monto: e.target.value })}
                  placeholder="$"
                  aria-label="Monto"
                />
                <button
                  className="btn-icono"
                  type="button"
                  onClick={() => setEstimador({ modo: modoParaConcepto(o.concepto), indice: i })}
                  aria-label={`Calcular ${o.concepto || 'costo'}`}
                  title="Calcular con la calculadora"
                >
                  <Icono nombre="calculadora" tamano={18} />
                </button>
                <button
                  className="btn-icono"
                  type="button"
                  onClick={() => quitarOtroCosto(i)}
                  aria-label={`Quitar ${o.concepto || 'costo'}`}
                >
                  <Icono nombre="cerrar" tamano={16} />
                </button>
              </li>
            ))}
          </ul>

          <div className="fila">
            <button className="btn secundario" type="button" onClick={() => agregarOtroCosto()}>
              + Agregar otro costo
            </button>
            <button
              className="btn secundario"
              type="button"
              onClick={() => setEstimador({ modo: 'horno', indice: null })}
            >
              <Icono nombre="calculadora" tamano={16} />
              Calculadora
            </button>
          </div>

          <p className="calculo-vivo">
            Materia prima {money(calculo.costoIngredientes)} + otros{' '}
            {money(calculo.costoOtros)} ={' '}
            <strong>{money(calculo.costoTotal)} de costo total</strong>
          </p>
        </section>

        {/* ---------------- Producción y venta ---------------- */}
        <section className="tarjeta">
          <h2>Producción y venta</h2>

          <div className="grilla-3">
            <label className="campo">
              <span>Unidades que salen *</span>
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={receta.unidadesProducidas}
                onChange={(e) => set('unidadesProducidas', e.target.value)}
                placeholder="24"
              />
              <small className="ayuda">Ej: 24 scones</small>
            </label>

            <label className="campo">
              <span>Unidades por venta</span>
              <input
                className="input"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={receta.cantidadPorVenta}
                onChange={(e) => set('cantidadPorVenta', e.target.value)}
                placeholder="3"
              />
              <small className="ayuda">Ej: bolsita de 3</small>
            </label>

            <label className="campo">
              <span>Precio por venta ($)</span>
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={receta.precioPorVenta}
                onChange={(e) => set('precioPorVenta', e.target.value)}
                placeholder="60"
              />
              <small className="ayuda">Lo que cobrás por bolsita</small>
              {/* El camino inverso, justo al lado del campo del precio:
                  es exactamente donde aparece la duda de cuánto poner. */}
              <button
                className="btn-texto"
                type="button"
                onClick={() => setPrecioAbierto(true)}
              >
                <Icono nombre="dinero" tamano={16} />
                ¿A cuánto lo vendo?
              </button>
            </label>
          </div>

          <button
            className="btn ancho"
            type="button"
            onClick={() => setMostrarCostos((v) => !v)}
          >
            <Icono nombre="dinero" tamano={18} />
            {mostrarCostos ? 'Ocultar costos' : 'Ver costos y ganancia'}
          </button>

          {mostrarCostos && <ResumenCostos r={calculo} onPrecio={() => setPrecioAbierto(true)} />}
        </section>

        {/* ---------------- Pasos ---------------- */}
        <section className="tarjeta">
          <h2>Pasos</h2>
          <ol className="lista-pasos">
            {receta.pasos.map((paso, i) => (
              <li key={i}>
                <textarea
                  className="input"
                  rows={2}
                  value={paso}
                  onChange={(e) => cambiarPaso(i, e.target.value)}
                  placeholder={`Paso ${i + 1}`}
                />
                <div className="paso-acciones">
                  <button className="btn-icono chico" type="button" onClick={() => moverPaso(i, -1)} aria-label="Subir">
                    <Icono nombre="arriba" tamano={16} />
                  </button>
                  <button className="btn-icono chico" type="button" onClick={() => moverPaso(i, 1)} aria-label="Bajar">
                    <Icono nombre="abajo" tamano={16} />
                  </button>
                  <button
                    className="btn-icono"
                    type="button"
                    onClick={() => set('pasos', receta.pasos.filter((_, j) => j !== i))}
                    aria-label="Quitar paso"
                  >
                    <Icono nombre="cerrar" tamano={16} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <button
            className="btn secundario"
            type="button"
            onClick={() => set('pasos', [...receta.pasos, ''])}
          >
            + Agregar paso
          </button>
        </section>

        {error && <p className="error">{error}</p>}

        {modalIngrediente && (
          <ModalIngrediente
            ingredientes={ingredientes}
            usos={usos}
            lineaInicial={
              modalIngrediente.indice == null
                ? null
                : receta.ingredientes[modalIngrediente.indice]
            }
            onGuardar={guardarLinea}
            onQuitar={() => quitarLinea(modalIngrediente.indice)}
            onCerrar={() => setModalIngrediente(null)}
          />
        )}

        {precioAbierto && (
          <ModalPrecio
            calculo={calculo}
            titulo={receta.titulo}
            onUsarPrecio={(precio) => {
              set('precioPorVenta', precio)
              setPrecioAbierto(false)
            }}
            onCerrar={() => setPrecioAbierto(false)}
          />
        )}

        <div className="fila acciones-finales">
          <button className="btn" type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar receta'}
          </button>
          <button className="btn secundario" type="button" onClick={() => navigate(-1)}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
