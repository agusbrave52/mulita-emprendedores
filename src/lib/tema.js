// ============================================================
//  Modo claro / oscuro
//  Tres estados: 'sistema' (lo que diga el celular), 'claro', 'oscuro'.
//  La preferencia se guarda en este dispositivo.
// ============================================================

const CLAVE = 'mulita:tema'

export function leerTema() {
  try {
    const t = localStorage.getItem(CLAVE)
    return t === 'claro' || t === 'oscuro' ? t : 'sistema'
  } catch {
    return 'sistema'
  }
}

export function aplicarTema(tema) {
  const raiz = document.documentElement
  if (tema === 'sistema') raiz.removeAttribute('data-tema')
  else raiz.setAttribute('data-tema', tema)

  // La barra del navegador en el celular sigue el color de la app.
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', '#1c4f3e')

  try {
    if (tema === 'sistema') localStorage.removeItem(CLAVE)
    else localStorage.setItem(CLAVE, tema)
  } catch {
    /* modo incógnito */
  }
}

/** Devuelve el siguiente tema del ciclo sistema → claro → oscuro. */
export function siguienteTema(actual) {
  return actual === 'sistema' ? 'claro' : actual === 'claro' ? 'oscuro' : 'sistema'
}

// Nombres del set propio de íconos (ver componentes/Icono.jsx)
export const ICONO_TEMA = { sistema: 'temaAuto', claro: 'temaClaro', oscuro: 'temaOscuro' }
export const NOMBRE_TEMA = { sistema: 'Automático', claro: 'Claro', oscuro: 'Oscuro' }

// Se aplica apenas carga la app, antes de que React dibuje.
aplicarTema(leerTema())
