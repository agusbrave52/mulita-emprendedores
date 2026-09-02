import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth, mensajeError } from '../auth/AuthContext.jsx'
import { firebaseConfigurado } from '../lib/firebase.js'
import { leerTema, aplicarTema, siguienteTema, ICONO_TEMA, NOMBRE_TEMA } from '../lib/tema.js'
import Icono from '../componentes/Icono.jsx'
import ModalQueEs from '../componentes/ModalQueEs.jsx'

/** Puntaje simple de 0 a 4 para la barrita de fuerza. */
function fuerzaContrasena(p) {
  let puntos = 0
  if (p.length >= 8) puntos++
  if (p.length >= 12) puntos++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) puntos++
  if (/\d/.test(p) || /[^\w]/.test(p)) puntos++
  // Con algo escrito siempre mostramos al menos "muy débil", así la
  // barrita nunca queda vacía sin explicar por qué.
  return p ? Math.max(1, Math.min(4, puntos)) : 0
}

const TEXTO_FUERZA = ['', 'Muy débil', 'Débil', 'Aceptable', 'Fuerte']

// ------------------------------------------------------------
//  Requisitos de la contraseña
//
//  Antes solo había una barrita que decía "Débil" y nada más.
//  Decirle a alguien que su contraseña está débil sin decirle QUÉ
//  le falta es hacerlo adivinar. Esta lista se muestra desde el
//  primer momento —antes de escribir, no después de fallar— y se
//  va marcando sola.
//
//  Los ejemplos entre paréntesis (A-Z, a-z) están a propósito:
//  "una mayúscula" no le dice nada a todo el mundo.
// ------------------------------------------------------------
//  OJO con `falta`: es un texto propio, NO el de la lista en minúsculas.
//  Bajar "Una mayúscula (A - Z)" a minúsculas producía el mensaje
//  "le falta: una mayúscula (a - z)", que dice justo lo contrario.
const REQUISITOS = [
  {
    clave: 'largo',
    texto: 'Al menos 8 caracteres',
    falta: 'que tenga al menos 8 caracteres',
    obligatorio: true,
    cumple: (p) => p.length >= 8,
  },
  {
    clave: 'mayus',
    texto: 'Una mayúscula (A - Z)',
    falta: 'una mayúscula (A - Z)',
    obligatorio: true,
    cumple: (p) => /[A-Z]/.test(p),
  },
  {
    clave: 'minus',
    texto: 'Una minúscula (a - z)',
    falta: 'una minúscula (a - z)',
    obligatorio: true,
    cumple: (p) => /[a-z]/.test(p),
  },
  {
    clave: 'extra',
    texto: 'Un número o un símbolo',
    falta: 'un número o un símbolo',
    obligatorio: false,
    cumple: (p) => /\d/.test(p) || /[^\w]/.test(p),
  },
]

/** Los requisitos con su estado actual, para dibujar la lista. */
function estadoRequisitos(p) {
  return REQUISITOS.map((r) => ({ ...r, ok: r.cumple(p) }))
}

/** El primer requisito que falta, para el mensaje de error al enviar. */
function faltaPrimero(p) {
  return REQUISITOS.find((r) => r.obligatorio && !r.cumple(p))
}

// Guardamos SOLO el correo, nunca la contraseña. Sirve para no tener
// que escribirlo cada vez en un dispositivo que ya es tuyo.
const CLAVE_CORREO = 'mulita:correo'

function correoRecordado() {
  try {
    return localStorage.getItem(CLAVE_CORREO) ?? ''
  } catch {
    return ''
  }
}

function recordarCorreo(email, recordar) {
  try {
    if (recordar && email) localStorage.setItem(CLAVE_CORREO, email)
    else localStorage.removeItem(CLAVE_CORREO)
  } catch {
    /* modo incógnito */
  }
}

export default function Login() {
  const { usuario, cargando, entrar, registrar, entrarConGoogle, recuperarPassword } = useAuth()
  const location = useLocation()

  const [modo, setModo] = useState('entrar')
  const [email, setEmail] = useState(correoRecordado)
  const [recordar, setRecordar] = useState(() => Boolean(correoRecordado()))
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [tema, setTema] = useState(leerTema)
  const [queEs, setQueEs] = useState(false)

  if (cargando) return <div className="pantalla-carga"><div className="spinner" /></div>
  if (usuario) return <Navigate to={location.state?.desde ?? '/recetas'} replace />

  const fuerza = fuerzaContrasena(password)

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setAviso('')

    if (modo === 'registrar') {
      const falta = faltaPrimero(password)
      if (falta) return setError(`A la contraseña le falta ${falta.falta}.`)
      if (password !== password2) return setError('Las dos contraseñas no coinciden.')
    }

    setEnviando(true)
    try {
      recordarCorreo(email.trim(), recordar)
      if (modo === 'registrar') {
        await registrar({ email: email.trim(), password, nombre: nombre.trim() })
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
      {/* Antes de entrar no había forma de cambiar el tema: si la
          computadora estaba en modo oscuro, la pantalla de login se
          veía oscura y no había manera de decirle otra cosa. */}
      <button
        className="tema-login"
        type="button"
        onClick={() => {
          const t = siguienteTema(tema)
          setTema(t)
          aplicarTema(t)
        }}
        aria-label={`Tema: ${NOMBRE_TEMA[tema]}. Tocá para cambiarlo`}
        title={`Tema: ${NOMBRE_TEMA[tema]}`}
      >
        <Icono nombre={ICONO_TEMA[tema]} tamano={20} />
      </button>

      <div className="login-caja">
        {/* Mismo bloque de marca que la barra de la app, en grande:
            la mulita en su tarjeta bordó y el nombre al lado. */}
        <div className="marca-login">
          <img src="/icon-192.png" alt="" />
          <div>
            <strong>Mulita</strong>
            <small>Emprendedores</small>
          </div>
        </div>

        <p className="lema">
          Sepa cuánto le cuestan sus productos y cuánto gana de verdad.
        </p>

        {/* Enlace chico, justo debajo del eslogan: ahí es donde a quien
            no conoce la app se le despierta la duda, y a quien ya la
            conoce no le estorba. */}
        <button className="btn-texto centro que-es-enlace" type="button" onClick={() => setQueEs(true)}>
          ¿Qué es Mulita?
        </button>

        {!firebaseConfigurado && (
          <p className="error">
            Falta configurar Firebase. Copiá <code>.env.example</code> como{' '}
            <code>.env.local</code> y completá los datos de tu proyecto.
          </p>
        )}

        <div className="tabs">
          <button className={modo === 'entrar' ? 'activo' : ''} onClick={() => setModo('entrar')} type="button">
            Entrar
          </button>
          <button className={modo === 'registrar' ? 'activo' : ''} onClick={() => setModo('registrar')} type="button">
            Crear cuenta
          </button>
        </div>

        <form onSubmit={enviar}>
          {/* El alta pide lo mínimo: nombre, correo y contraseña.
              Antes había además un @usuario con chequeo de disponibilidad,
              que existía solo para firmar las recetas públicas. Sacado
              Explorar, era un paso de más justo donde la gente abandona. */}
          {modo === 'registrar' && (
            <label className="campo">
              <span>¿Cómo te llamás? (opcional)</span>
              <input
                className="input"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Agustín"
                autoComplete="given-name"
              />
              <small className="ayuda">Es solo para saludarte. No se muestra en ningún lado.</small>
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
            {modo === 'registrar' && (
              <small className="ayuda">Con este correo vas a entrar. Te mandamos un link para verificarlo.</small>
            )}
          </label>

          {modo === 'entrar' && (
            <label className="check" style={{ marginBottom: '.75rem' }}>
              <input
                type="checkbox"
                checked={recordar}
                onChange={(e) => {
                  setRecordar(e.target.checked)
                  if (!e.target.checked) recordarCorreo('', false)
                }}
              />
              <span>
                Recordar mi correo en este dispositivo
                <small>Solo el correo. La contraseña no se guarda nunca.</small>
              </span>
            </label>
          )}

          <label className="campo">
            <span>Contraseña</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={modo === 'registrar' ? 'Elegí una contraseña' : 'Tu contraseña'}
              autoComplete={modo === 'registrar' ? 'new-password' : 'current-password'}
              minLength={modo === 'registrar' ? 8 : 6}
              aria-describedby={modo === 'registrar' ? 'requisitos-contrasena' : undefined}
              required
            />

            {modo === 'registrar' && (
              <div className="requisitos" id="requisitos-contrasena">
                <p className="requisitos-titulo">Tiene que tener:</p>
                <ul>
                  {estadoRequisitos(password).map((r) => (
                    <li key={r.clave} className={r.ok ? 'ok' : ''}>
                      {/* aria-hidden en el ícono: el estado ya se anuncia
                          con el texto de al lado, no hace falta repetirlo. */}
                      <span className="requisitos-marca" aria-hidden="true">
                        {r.ok ? <Icono nombre="check" tamano={14} /> : <i />}
                      </span>
                      <span>
                        {r.texto}
                        {!r.obligatorio && <em> — suma, pero no es obligatorio</em>}
                      </span>
                      <span className="visualmente-oculto">
                        {r.ok ? ' (listo)' : ' (falta)'}
                      </span>
                    </li>
                  ))}
                </ul>
                {password && (
                  <div className="requisitos-fuerza">
                    <div className={`barra-fuerza fuerza-${fuerza}`}><div /></div>
                    <small>{TEXTO_FUERZA[fuerza]}</small>
                  </div>
                )}
              </div>
            )}
          </label>

          {modo === 'registrar' && (
            <label className="campo">
              <span>Repetí la contraseña</span>
              <input
                className="input"
                type="password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                placeholder="La misma de arriba"
                autoComplete="new-password"
                required
              />
              {password2 && password !== password2 && (
                <small className="estado-usuario ocupado">No coinciden</small>
              )}
              {password2 && password === password2 && (
                <small className="estado-usuario libre">✓ Coinciden</small>
              )}
            </label>
          )}

          {error && <p className="error">{error}</p>}
          {aviso && <p className="exito">{aviso}</p>}

          <button className="btn ancho" type="submit" disabled={enviando}>
            {enviando ? 'Un momento…' : modo === 'registrar' ? 'Crear mi cuenta' : 'Entrar'}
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

        <p className="pie-legal">
          Al crear tu cuenta aceptás la <Link to="/privacidad">política de privacidad</Link>.
          <br />
          Una vez que entrás, la sesión queda abierta: no vas a tener que escribir la contraseña
          cada vez.
        </p>
      </div>

      {queEs && <ModalQueEs onCerrar={() => setQueEs(false)} />}
    </div>
  )
}
