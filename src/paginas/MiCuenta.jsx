// ============================================================
//  MI CUENTA
//  Datos del usuario y borrado definitivo.
//
//  Google Play exige esta pantalla para aprobar la app.
//  El trabajo pesado (recorrer y borrar las colecciones) está en
//  src/data/cuenta.js; acá solo se valida y se muestra el progreso.
// ============================================================

import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { borrarCuenta, entroConGoogle } from '../data/cuenta.js'
import { mensajeError } from '../auth/AuthContext.jsx'

export default function MiCuenta() {
  const { usuario, uid } = useAuth()

  const [confirmando, setConfirmando] = useState(false)
  const [correoEscrito, setCorreoEscrito] = useState('')
  const [password, setPassword] = useState('')
  const [paso, setPaso] = useState('')      // texto de progreso
  const [error, setError] = useState('')
  const [borrando, setBorrando] = useState(false)

  const conGoogle = entroConGoogle()
  const nombre = usuario?.displayName || usuario?.email?.split('@')[0] || 'Cocinero'

  // ----------------------------------------------------------
  //  El borrado, paso a paso.
  //  Es el mismo patrón que `guardar` en Ingredientes.jsx:
  //  limpiar error -> validar -> marcar "ocupado" -> try/catch/finally.
  // ----------------------------------------------------------
  async function confirmarBorrado(e) {
    e.preventDefault()
    setError('')

    // Comparamos sin distinguir mayúsculas: los correos no las distinguen.
    const escrito = correoEscrito.trim().toLowerCase()
    const real = (usuario?.email ?? '').toLowerCase()
    if (escrito !== real) {
      setError('El correo no coincide con el de tu cuenta.')
      return
    }

    setBorrando(true)
    try {
      // setPaso va mostrando en pantalla en qué anda ("Borrando recetas…").
      await borrarCuenta(uid, password, setPaso)
      // No hace falta navegar: al borrarse el usuario de Auth,
      // onAuthStateChanged se dispara y la app va sola al login.
    } catch (err) {
      // El caso más común acá es 'auth/requires-recent-login' o una
      // contraseña equivocada; mensajeError lo traduce a algo legible.
      setPaso('')
      setError(mensajeError(err))
    } finally {
      setBorrando(false)
    }
  }

  return (
    <div className="pagina">
      <h1>Mi cuenta</h1>

      <section className="tarjeta">
        <h2>Tus datos</h2>
        <div className="grilla-datos">
          <div className="dato">
            <span className="dato-etiqueta">Nombre</span>
            <span className="dato-valor">{nombre}</span>
          </div>
          <div className="dato">
            <span className="dato-etiqueta">Correo</span>
            <span className="dato-valor" style={{ fontSize: '.9rem' }}>{usuario?.email}</span>
          </div>
          <div className="dato">
            <span className="dato-etiqueta">Entrás con</span>
            <span className="dato-valor">{conGoogle ? 'Google' : 'Correo'}</span>
          </div>
        </div>
      </section>

      <section className="tarjeta">
        <h2>Borrar mi cuenta</h2>
        <p className="ayuda">
          Se borran para siempre tus recetas, tus ingredientes, tus equivalencias y tu
          usuario. No se puede deshacer y no guardamos copias.
        </p>

        {!confirmando ? (
          <button className="btn secundario" onClick={() => setConfirmando(true)}>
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
              <p className="ayuda">
                Se va a abrir una ventana de Google para confirmar que sos vos.
              </p>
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
