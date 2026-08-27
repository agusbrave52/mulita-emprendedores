// Atrapa cualquier error de React para que nunca veas una pantalla en blanco.
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[Mulita] Error no controlado:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="pagina" style={{ padding: '2rem 1rem' }}>
        <h1>Algo se rompió</h1>
        <p className="ayuda">
          Anotá este mensaje, sirve para arreglarlo:
        </p>
        <pre className="error" style={{ whiteSpace: 'pre-wrap' }}>
          {String(this.state.error?.message ?? this.state.error)}
        </pre>
        <button className="btn" onClick={() => window.location.assign('/')}>
          Volver al inicio
        </button>
      </div>
    )
  }
}
