import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import VerificarCorreo from '../paginas/VerificarCorreo.jsx'

export default function RutaProtegida({ children }) {
  const { usuario, cargando, correoVerificado } = useAuth()
  const location = useLocation()

  if (cargando) {
    return (
      <div className="pantalla-carga">
        <div className="spinner" />
        <p>Cargando…</p>
      </div>
    )
  }

  if (!usuario) {
    return <Navigate to="/login" state={{ desde: location.pathname }} replace />
  }

  // Sesión iniciada pero correo sin verificar: no entra a la app.
  // Las cuentas de Google llegan acá con emailVerified en true, así que pasan.
  if (!correoVerificado) {
    return <VerificarCorreo />
  }

  return children
}
