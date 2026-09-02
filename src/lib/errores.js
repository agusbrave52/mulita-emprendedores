// ============================================================
//  ERRORES DE FIRESTORE EN CASTELLANO
//
//  "Missing or insufficient permissions" no le dice nada a nadie.
//  Peor: suena a que la app está rota, cuando muchas veces es algo
//  esperable —una receta privada— o algo con solución.
// ============================================================

/**
 * @param error  el error que tiró Firestore
 * @param que    qué se estaba intentando, para armar la frase
 *               ('receta' | 'guardar' | null)
 */
export function mensajeFirestore(error, que = null) {
  const codigo = error?.code ?? ''
  const texto = error?.message ?? String(error ?? '')
  const sinPermiso =
    codigo === 'permission-denied' || /insufficient permissions/i.test(texto)

  if (sinPermiso && que === 'receta') {
    // El caso más común de lejos: alguien pasó el link de una receta
    // que dejó privada. No es un error de la app.
    return (
      'No podemos mostrarte esta receta. Puede que sea privada: quien la ' +
      'hizo tiene que marcarla como pública para que el link funcione.'
    )
  }

  if (sinPermiso) {
    return (
      'Firestore no dejó guardar. Suele ser el correo sin verificar: entrá ' +
      'a Mi cuenta y revisá que figure verificado. Si acabás de verificarlo, ' +
      'salí y volvé a entrar.'
    )
  }

  if (codigo === 'unavailable') {
    return 'Sin conexión con el servidor. Lo que cargues se manda cuando vuelva la señal.'
  }

  if (codigo === 'not-found') return 'No encontramos eso.'
  if (codigo === 'resource-exhausted') {
    return 'La app llegó al límite de uso por hoy. Volvé a intentar mañana.'
  }
  if (codigo === 'unauthenticated') return 'Se cerró la sesión. Volvé a entrar.'

  return texto
}
