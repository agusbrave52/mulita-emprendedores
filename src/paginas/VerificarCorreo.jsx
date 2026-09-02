// ============================================================
//  PUERTA DE VERIFICACIÓN DE CORREO
//  Mientras el correo no esté verificado, la app no deja entrar.
//  Las cuentas de Google entran directo: Google ya verificó el correo.
//
//  Esta pantalla se refresca sola cada 5 segundos, así podés verificar
//  desde el celular y la computadora entra sin que toques nada.
// ============================================================

import { useEffect, useRef, useState } from 'react'
import { useAuth, mensajeError } from '../auth/AuthContext.jsx'
import { borrarCuenta } from '../data/cuenta.js'

const ESPERA_REENVIO = 60 // segundos

export default function VerificarCorreo() {
  const { usuario, uid, salir, reenviarVerificacion, revisarVerificacion } = useAuth()

  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const [espera, setEspera] = useState(0)
  const [revisando, setRevisando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false)
  const intervalo = useRef(null)

  // Reviso solo cada 5 segundos, hasta 5 minutos.
  useEffect(() => {
    let vueltas = 0
    intervalo.current = setInterval(async () => {
      vueltas += 1
      if (vueltas > 60) return clearInterval(intervalo.current)
      try {
        await revisarVerificacion()
      } catch {
        /* sin conexión: reintenta en la próxima vuelta */
      }
    }, 5000)
    return () => clearInterval(intervalo.current)
  }, [revisarVerificacion])

  // Cuenta regresiva del botón "Reenviar".
  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  async function reenviar() {
    setError('')
    setAviso('')
    try {
      await reenviarVerificacion()
      setAviso('Listo, te lo mandamos de nuevo. Revisá también la carpeta de spam.')
      setEspera(ESPERA_REENVIO)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function revisarAhora() {
    setError('')
    setAviso('')
    setRevisando(true)
    try {
      const ok = await revisarVerificacion()
      if (!ok) setError('Todavía no nos figura verificado. Abrí el link del correo y probá de nuevo.')
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setRevisando(false)
    }
  }

  async function borrarEstaCuenta(e) {
    e.preventDefault()
    setError('')
    setBorrando(true)
    try {
      await borrarCuenta(uid, password)
    } catch (err) {
      setError(mensajeError(err))
      setBorrando(false)
    }
  }

  return (
    <div className="login">
      <div className="login-caja">
        <div className="marca-login">
          <img src="/icon-192.png" alt="" />
          <div>
            <strong>Mulita</strong>
            <small>Emprendedores</small>
          </div>
        </div>

        <h1 style={{ fontSize: '1.25rem', textAlign: 'center' }}>Verificá tu correo</h1>

        <p className="ayuda centro">
          Te mandamos un correo a <strong>{usuario?.email}</strong>. Abrilo y tocá el link
          para activar tu cuenta.
        </p>

        <p className="ayuda centro">
          Podés hacerlo desde el celular: esta pantalla se entera sola.
        </p>

        {aviso && <p className="aviso">{aviso}</p>}
        {error && <p className="error">{error}</p>}

        <button className="btn ancho" onClick={revisarAhora} disabled={revisando}>
          {revisando ? 'Revisando…' : 'Ya lo verifiqué'}
        </button>

        <button
          className="btn secundario ancho"
          onClick={reenviar}
          disabled={espera > 0}
          style={{ marginTop: '.5rem' }}
        >
          {espera > 0 ? `Reenviar en ${espera}s` : 'Reenviar el correo'}
        </button>

        <div className="separador"><span>¿problemas?</span></div>

        <p className="ayuda">
          Si el correo no llega, fijate en la carpeta de spam. Si te equivocaste al escribirlo,
          borrá esta cuenta y registrate de nuevo con el correo correcto.
        </p>

        {!confirmandoBorrado ? (
          <div className="fila" style={{ justifyContent: 'space-between' }}>
            <button className="btn-texto" onClick={salir}>Salir</button>
            <button className="btn-texto" onClick={() => setConfirmandoBorrado(true)}>
              Borrar esta cuenta
            </button>
          </div>
        ) : (
          <form onSubmit={borrarEstaCuenta}>
            <label className="campo">
              <span>Confirmá con tu contraseña</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <div className="fila">
              <button className="btn" type="submit" disabled={borrando}>
                {borrando ? 'Borrando…' : 'Borrar la cuenta'}
              </button>
              <button
                className="btn secundario"
                type="button"
                onClick={() => setConfirmandoBorrado(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
