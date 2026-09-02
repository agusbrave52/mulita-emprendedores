// ============================================================
//  Configuración aparte para los tests de reglas.
//
//  Van separados de `npm test` a propósito: estos NECESITAN el
//  emulador de Firebase corriendo, y los otros no. Si estuvieran
//  juntos, `npm test` fallaría cada vez que el emulador no está.
// ============================================================

import { defineConfig } from 'vite'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/reglas/**/*.test.js'],
    // Hablar con el emulador es más lento que una función pura.
    testTimeout: 15000,
    hookTimeout: 30000,
    // Un archivo por vez: todos comparten la misma base del emulador
    // y se limpian entre tests. En paralelo se pisarían.
    fileParallelism: false,
  },
})
