import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, mensajeError } from '../auth/AuthContext.jsx'
import { firebaseConfigurado } from '../lib/firebase.js'

export default function Login() {
  const { usuario, cargando, entrar, registrar, entrarConGoogle, recuperarPassword } = useAuth()
  const location = useLocation()

  const [modo, setModo] = useState('entrar') // 'entrar' | 'registrar'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (cargando) return <div className="pantalla-carga"><div className="spinner" /></div>
  if (usuario) return <Navigate to={location.state?.desde ?? '/recetas'} replace />

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setAviso('')
    setEnviando(true)
    try {
      if (modo === 'registrar') {
        if (password.length < 8) throw new Error('Usá una contraseña de al menos 8 caracteres.')
        await registrar(email.trim(), password, nombre.trim())
      } else {
        await entrar(email.trim(), password)
      }
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setEnviando(false)
    }
  }

  async function olvide() {
    setError('')
    setAviso('')
    if (!email.trim()) return setError('Escribí tu correo primero.')
    try {
      await recuperarPassword(email.trim())
      setAviso('Te mandamos un correo para restablecer la contraseña.')
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div className="login">
      <div className="login-caja">
        <div className="marca grande">
          <span className="logo" aria-hidden="true">🥟</span>
          <div>
            <strong>Mulita</strong>
            <small>Emprendedores</small>
          </div>
        </div>

        <p className="ayuda centro">
          Controlá el costo real de tus recetas y cuánto ganás en cada venta.
        </p>

        {!firebaseConfigurado && (
          <p className="error">
            Falta configurar Firebase. Copiá <code>.env.example</code> como{' '}
            <code>.env.local</code> y completá los datos de tu proyecto.
          </p>
        )}

        <div className="tabs">
          <button
            className={modo === 'entrar' ? 'activo' : ''}
            onClick={() => setModo('entrar')}
            type="button"
          >
            Entrar
          </button>
          <button
            className={modo === 'registrar' ? 'activo' : ''}
            onClick={() => setModo('registrar')}
            type="button"
          >
            Crear cuenta
          </button>
        </div>

        <form onSubmit={enviar}>
          {modo === 'registrar' && (
            <label className="campo">
              <span>¿Cómo te llamás?</span>
              <input
                className="input"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Agustín"
                autoComplete="name"
                required
              />
            </label>
          )}

          <label className="campo">
            <span>Correo</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vos@correo.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="campo">
            <span>Contraseña</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              autoComplete={modo === 'registrar' ? 'new-password' : 'current-password'}
              minLength={modo === 'registrar' ? 8 : 6}
              required
            />
          </label>

          {error && <p className="error">{error}</p>}
          {aviso && <p className="aviso">{aviso}</p>}

          <button className="btn ancho" type="submit" disabled={enviando}>
            {enviando ? 'Un momento…' : modo === 'registrar' ? 'Crear cuenta' : 'Entrar'}
          </button>
        </form>

        <div className="separador"><span>o</span></div>

        <button
          className="btn secundario ancho"
          onClick={() => entrarConGoogle().catch((e) => setError(mensajeError(e)))}
          type="button"
        >
          Continuar con Google
        </button>

        {modo === 'entrar' && (
          <button className="btn-texto centro" type="button" onClick={olvide}>
            Olvidé mi contraseña
          </button>
        )}
      </div>
    </div>
  )
}
