// ============================================================
//  INGREDIENTES PARA EMPEZAR
//
//  Una app vacía se abandona en la primera sesión. Con esto,
//  la primera receta sale en dos minutos en vez de veinte.
//
//  ⚠️ SOBRE LOS PRECIOS
//  Son de REFERENCIA, no son verdad. Vienen de precios de
//  supermercado uruguayos de julio de 2026 (leche, huevos,
//  arroz, queso y pollo están tomados de datos publicados;
//  el resto son valores plausibles del mismo período).
//
//  Varían muchísimo por marca, comercio y mes. Por eso la
//  pantalla OBLIGA a revisarlos antes de importar: ningún
//  precio entra a la cuenta de nadie sin que lo haya mirado.
//
//  Un costo calculado con un precio que no es tuyo es peor
//  que no calcular nada, porque parece cierto.
// ============================================================

export const FECHA_PRECIOS = 'julio de 2026'

/**
 * cantidad + unidad = cómo viene el paquete.
 * precio = lo que sale ESE paquete.
 */
export const INGREDIENTES_BASE = [
  // ---------- Panificación ----------
  { grupo: 'Panificación', nombre: 'Harina 000', cantidad: 1000, unidad: 'g', precio: 62 },
  { grupo: 'Panificación', nombre: 'Harina 0000', cantidad: 1000, unidad: 'g', precio: 68 },
  { grupo: 'Panificación', nombre: 'Levadura seca', cantidad: 500, unidad: 'g', precio: 180 },
  { grupo: 'Panificación', nombre: 'Polvo de hornear', cantidad: 100, unidad: 'g', precio: 78 },
  { grupo: 'Panificación', nombre: 'Bicarbonato de sodio', cantidad: 100, unidad: 'g', precio: 55 },
  { grupo: 'Panificación', nombre: 'Almidón de maíz', cantidad: 500, unidad: 'g', precio: 95 },

  // ---------- Lácteos y huevos ----------
  { grupo: 'Lácteos y huevos', nombre: 'Huevos', cantidad: 12, unidad: 'unidad', precio: 176 },
  { grupo: 'Lácteos y huevos', nombre: 'Leche', cantidad: 1, unidad: 'l', precio: 49 },
  { grupo: 'Lácteos y huevos', nombre: 'Manteca', cantidad: 200, unidad: 'g', precio: 148 },
  { grupo: 'Lácteos y huevos', nombre: 'Crema de leche', cantidad: 500, unidad: 'ml', precio: 165 },
  { grupo: 'Lácteos y huevos', nombre: 'Queso rallado', cantidad: 250, unidad: 'g', precio: 190 },
  { grupo: 'Lácteos y huevos', nombre: 'Queso muzzarella', cantidad: 1000, unidad: 'g', precio: 550 },
  { grupo: 'Lácteos y huevos', nombre: 'Yogur natural', cantidad: 500, unidad: 'g', precio: 105 },

  // ---------- Dulces ----------
  { grupo: 'Dulces', nombre: 'Azúcar', cantidad: 1000, unidad: 'g', precio: 76 },
  { grupo: 'Dulces', nombre: 'Azúcar impalpable', cantidad: 500, unidad: 'g', precio: 92 },
  { grupo: 'Dulces', nombre: 'Dulce de leche', cantidad: 1000, unidad: 'g', precio: 235 },
  { grupo: 'Dulces', nombre: 'Cacao amargo', cantidad: 180, unidad: 'g', precio: 165 },
  { grupo: 'Dulces', nombre: 'Chocolate cobertura', cantidad: 500, unidad: 'g', precio: 420 },
  { grupo: 'Dulces', nombre: 'Miel', cantidad: 500, unidad: 'g', precio: 260 },
  { grupo: 'Dulces', nombre: 'Esencia de vainilla', cantidad: 100, unidad: 'ml', precio: 110 },
  { grupo: 'Dulces', nombre: 'Coco rallado', cantidad: 200, unidad: 'g', precio: 130 },

  // ---------- Salados ----------
  { grupo: 'Salados', nombre: 'Sal fina', cantidad: 1000, unidad: 'g', precio: 38 },
  { grupo: 'Salados', nombre: 'Aceite', cantidad: 900, unidad: 'ml', precio: 132 },
  { grupo: 'Salados', nombre: 'Arroz', cantidad: 1000, unidad: 'g', precio: 70 },
  { grupo: 'Salados', nombre: 'Pollo', cantidad: 1000, unidad: 'g', precio: 434 },
  { grupo: 'Salados', nombre: 'Cebolla', cantidad: 1000, unidad: 'g', precio: 55 },
  { grupo: 'Salados', nombre: 'Jamón', cantidad: 200, unidad: 'g', precio: 175 },
  { grupo: 'Salados', nombre: 'Salsa de tomate', cantidad: 340, unidad: 'g', precio: 62 },
]

export const GRUPOS_BASE = [...new Set(INGREDIENTES_BASE.map((i) => i.grupo))]

/** Los que se marcan solos al abrir: los que usa casi cualquier receta. */
export const SUGERIDOS_POR_DEFECTO = [
  'Harina 000',
  'Azúcar',
  'Huevos',
  'Leche',
  'Manteca',
  'Sal fina',
  'Polvo de hornear',
  'Aceite',
]
