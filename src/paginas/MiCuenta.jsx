// ============================================================
//  MI CUENTA
//  Perfil editable, estadísticas, tema y borrado de cuenta.
// ============================================================

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, mensajeError } from '../auth/AuthContext.jsx'
import { borrarCuenta, entroConGoogle } from '../data/cuenta.js'
import {
  FUNCION_CALCULADORA,
  FUNCION_PEDIDOS,
  cambiarFuncion,
  funcionActiva,
  guardarPerfil,
} from '../data/perfil.js'
import { mensajeFirestore } from '../lib/errores.js'
import { escucharMisRecetas } from '../data/recetas.js'
import { leerTema, aplicarTema, NOMBRE_TEMA, ICONO_TEMA } from '../lib/tema.js'
import Icono from '../componentes/Icono.jsx'

const TEMAS = ['sistema', 'claro', 'oscuro']

export default function MiCuenta() {
  const { usuario, uid, perfil, refrescarPerfil, salir } = useAuth()

  // Tres campos, los tres opcionales, y ninguno sale de la cuenta.
  const [form, setForm] = useState({ nombre: '', apellido: '', emprendiendoDesde: '' })
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const [tema, setTema] = useState(leerTema)

  const [totalRecetas, setTotalRecetas] = useState(0)

  const [confirmando, setConfirmando] = useState(false)
  const [correoEscrito, setCorreoEscrito] = useState('')
  const [password, setPassword] = useState('')
  const [paso, setPaso] = useState('')
  const [borrando, setBorrando] = useState(false)

  const conGoogle = entroConGoogle()

  useEffect(() => {
    if (!perfil) return
    setForm({
      nombre: perfil.nombre ?? '',
      apellido: perfil.apellido ?? '',
      emprendiendoDesde: perfil.emprendiendoDesde ?? '',
    })
  }, [perfil])

  useEffect(() => {
    if (!uid) return
    return escucharMisRecetas(uid, (r) => setTotalRecetas(r.length), () => {})
  }, [uid])

  function cambiarTema(t) {
    setTema(t)
    aplicarTema(t)
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setAviso('')

    setGuardando(true)
    try {
      await guardarPerfil(uid, form)
      await refrescarPerfil()
      setAviso('Listo, se guardó.')
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function confirmarBorrado(e) {
    e.preventDefault()
    setError('')
    const escrito = correoEscrito.trim().toLowerCase()
    const real = (usuario?.email ?? '').toLowerCase()
    if (escrito !== real) return setError('El correo no coincide con el de tu cuenta.')

    setBorrando(true)
    try {
      await borrarCuenta(uid, password, setPaso)
    } catch (err) {
      setPaso('')
      setError(mensajeError(err))
      setBorrando(false)
    }
  }

  const inicial = (form.nombre || usuario?.email || 'M').charAt(0).toUpperCase()

  return (
    <div className="pagina">
      <h1>Mi cuenta</h1>

      {/* ---------- Cabecera ---------- */}
      <section className="tarjeta">
        <div className="cabecera-perfil">
          <div className="avatar" aria-hidden="true">{inicial}</div>
          <div style={{ minWidth: 0 }}>
            <strong style={{ fontSize: '1.1rem' }}>
              {[form.nombre, form.apellido].filter(Boolean).join(' ') || 'Sin nombre'}
            </strong>
            <div className="ayuda" style={{ wordBreak: 'break-all' }}>{usuario?.email}</div>
          </div>
        </div>

        <div className="estadisticas" style={{ marginTop: '1rem' }}>
          <div className="estadistica">
            <strong>{totalRecetas}</strong>
            <span>recetas</span>
          </div>
        </div>

      </section>

      {/* ---------- Datos ---------- */}
      <form className="tarjeta" onSubmit={guardar}>
        <h2>Tus datos</h2>
        <p className="ayuda" style={{ marginBottom: '.75rem' }}>
          Todo es opcional. Son solo para saludarte: no se muestran en ningún lado ni salen de tu
          cuenta.
        </p>

        <div className="grilla-2">
          <label className="campo">
            <span>Nombre</span>
            <input
              className="input"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Agustín"
              maxLength={40}
            />
          </label>
          <label className="campo">
            <span>Apellido</span>
            <input
              className="input"
              value={form.apellido}
              onChange={(e) => setForm({ ...form, apellido: e.target.value })}
              maxLength={40}
            />
          </label>
        </div>

        <label className="campo">
          <span>¿Desde cuándo emprendés?</span>
          <input
            className="input"
            value={form.emprendiendoDesde}
            onChange={(e) => setForm({ ...form, emprendiendoDesde: e.target.value })}
            placeholder="2024"
            maxLength={20}
          />
        </label>

        {error && <p className="error">{error}</p>}
        {aviso && <p className="exito">{aviso}</p>}

        <button className="btn" type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </form>

      {/* ---------- Apariencia ---------- */}
      {/* ---------- Funciones que se prenden ---------- */}
      {/* Van apagadas por defecto: la mayoría entra a sacar una cuenta
          rápida y una agenda de pedidos en el medio le estorbaría.
          Quien la necesita la prende. */}
      <section className="tarjeta">
        <h2>Funciones</h2>
        <label className="check-funcion">
          <input
            type="checkbox"
            checked={funcionActiva(perfil, FUNCION_PEDIDOS)}
            onChange={async (e) => {
              try {
                await cambiarFuncion(uid, FUNCION_PEDIDOS, e.target.checked)
                await refrescarPerfil?.()
              } catch (err) {
                setError(mensajeFirestore(err))
              }
            }}
          />
          <span>
            <strong>Pedidos y ventas</strong>
            <small>
              Anotá para quién es cada pedido, cuándo lo entregás y si ya te pagaron. Te muestra
              cuánta plata te deben y cuánto ganaste en el mes. Aparece abajo, al lado de tus
              recetas.
            </small>
          </span>
        </label>

        <label className="check-funcion">
          <input
            type="checkbox"
            checked={funcionActiva(perfil, FUNCION_CALCULADORA)}
            onChange={async (e) => {
              try {
                await cambiarFuncion(uid, FUNCION_CALCULADORA, e.target.checked)
                await refrescarPerfil?.()
              } catch (err) {
                setError(mensajeFirestore(err))
              }
            }}
          />
          <span>
            <strong>Calculadora culinaria</strong>
            <small>
              Pasa tazas y cucharadas a gramos, y al revés. Lo que calcules lo podés guardar en
              tus equivalencias. Aparece arriba, en el botón de la balanza.
            </small>
          </span>
        </label>
      </section>

      <section className="tarjeta">
        <h2>Apariencia</h2>
        <div className="tabs">
          {TEMAS.map((t) => (
            <button
              key={t}
              type="button"
              className={tema === t ? 'activo' : ''}
              onClick={() => cambiarTema(t)}
            >
              <Icono nombre={ICONO_TEMA[t]} tamano={16} />
              {NOMBRE_TEMA[t]}
            </button>
          ))}
        </div>
        <p className="ayuda">
          "Automático" sigue lo que tenga configurado tu celular.
        </p>
      </section>

      {/* ---------- Legal y sesión ---------- */}
      <section className="tarjeta">
        <h2>Otros</h2>
        <p><Link to="/privacidad">Política de privacidad</Link></p>
        <p className="ayuda">
          Tu sesión queda abierta: no hace falta volver a entrar cada vez que abrís la app, ni en
          el celular ni en la computadora.
        </p>
        <button
          className="btn secundario"
          style={{ marginTop: '.5rem' }}
          onClick={() => {
            if (confirm('¿Cerrar sesión? Vas a tener que escribir tu contraseña para volver.')) {
              salir()
            }
          }}
        >
          Cerrar sesión
        </button>
      </section>

      {/* ---------- Borrar ---------- */}
      <section className="tarjeta">
        <h2>Borrar mi cuenta</h2>
        <p className="ayuda">
          Se borran para siempre tus recetas, tus ingredientes, tus pedidos, tus equivalencias y
          tus datos. No se puede deshacer y no guardamos copias.
        </p>

        {!confirmando ? (
          <button className="btn secundario" onClick={() => setConfirmando(true)} style={{ marginTop: '.5rem' }}>
            Quiero borrar mi cuenta
          </button>
        ) : (
          <form onSubmit={confirmarBorrado}>
            <p className="aviso">
              Para confirmar, escribí tu correo <strong>{usuario?.email}</strong>.
            </p>

            <label className="campo">
              <span>Tu correo</span>
              <input
                className="input"
                type="email"
                value={correoEscrito}
                onChange={(e) => setCorreoEscrito(e.target.value)}
                autoComplete="off"
                required
              />
            </label>

            {!conGoogle && (
              <label className="campo">
                <span>Tu contraseña</span>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
            )}

            {conGoogle && (
              <p className="ayuda">Se va a abrir una ventana de Google para confirmar que sos vos.</p>
            )}

            {paso && <p className="calculo-vivo">{paso}</p>}
            {error && <p className="error">{error}</p>}

            <div className="fila">
              <button className="btn" type="submit" disabled={borrando}>
                {borrando ? 'Borrando…' : 'Borrar definitivamente'}
              </button>
              <button
                className="btn secundario"
                type="button"
                disabled={borrando}
                onClick={() => {
                  setConfirmando(false)
                  setCorreoEscrito('')
                  setPassword('')
                  setError('')
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
