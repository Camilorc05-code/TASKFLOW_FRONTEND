/** Acceso a localStorage que no rompe la app si el navegador lo bloquea. */
export const storage = {
  get(key) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Modo privado o cuota agotada: la sesión sigue viva en memoria.
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key)
    } catch {
      // No hay nada que hacer si el almacenamiento no está disponible.
    }
  },
}
