// ============================================================
//  COMPRESIÓN DE IMÁGENES ANTES DE SUBIRLAS
//
//  La foto que saca un celular de hoy pesa entre 2 y 5 MB y mide
//  4000 píxeles de ancho. En la app se muestra, como mucho, a 600.
//  Subirla tal cual es tirar plata y hacer esperar a la gente.
//
//  Acá la achicamos a 1280 px y la pasamos a JPEG. Una foto de
//  3,5 MB queda en unos 200 KB: 17 veces menos. Eso significa que
//  los 5 GB gratis de Firebase aguantan ~25.000 fotos en vez de
//  1.400, y que sube en un segundo con datos móviles.
//
//  Todo pasa en el celular, antes de tocar internet.
// ============================================================

export const LADO_MAXIMO = 1280
export const CALIDAD = 0.82

/**
 * Achica y comprime una imagen.
 * Si algo falla (navegador viejo, formato raro), devuelve el archivo
 * original: es mejor subir pesado que no poder subir.
 *
 * @param {File} archivo
 * @returns {Promise<{ archivo: File, original: number, final: number }>}
 */
export async function comprimirImagen(archivo) {
  const original = archivo.size

  try {
    const bitmap = await crearBitmap(archivo)

    // Solo achicamos si hace falta; nunca agrandamos.
    const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height))
    const ancho = Math.round(bitmap.width * escala)
    const alto = Math.round(bitmap.height * escala)

    const lienzo = document.createElement('canvas')
    lienzo.width = ancho
    lienzo.height = alto

    const ctx = lienzo.getContext('2d')
    // Fondo blanco: si la imagen es PNG con transparencia, al pasar a
    // JPEG lo transparente se vuelve negro. Con esto queda blanco.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, ancho, alto)
    ctx.drawImage(bitmap, 0, 0, ancho, alto)
    bitmap.close?.()

    const blob = await new Promise((resolve) =>
      lienzo.toBlob(resolve, 'image/jpeg', CALIDAD)
    )
    if (!blob) return { archivo, original, final: original }

    // Si comprimir no sirvió de nada (imagen ya chica), dejamos la original.
    if (blob.size >= original) return { archivo, original, final: original }

    const nombre = archivo.name.replace(/\.[^.]+$/, '') + '.jpg'
    const comprimido = new File([blob], nombre, { type: 'image/jpeg' })
    return { archivo: comprimido, original, final: comprimido.size }
  } catch {
    return { archivo, original, final: original }
  }
}

async function crearBitmap(archivo) {
  if (typeof createImageBitmap === 'function') {
    return await createImageBitmap(archivo)
  }
  // Camino alternativo para navegadores sin createImageBitmap
  return await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen.'))
    }
    img.src = url
  })
}

/** "3,4 MB", "218 KB" */
export function pesoLegible(bytes) {
  const b = Number(bytes) || 0
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`
  return `${(b / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}
