// URL única del backend para toda la app.
// En producción DEBE estar definida en Vercel como VITE_API_URL.
// En desarrollo cae a http://127.0.0.1:8000.
const configured = import.meta.env.VITE_API_URL
const fallback = import.meta.env.DEV ? 'http://127.0.0.1:8000' : ''

export const API_BASE = (configured || fallback).replace(/\/+$/, '')

export function apiUrl(path = '') {
  if (!API_BASE) {
    throw new Error(
      'VITE_API_URL no está configurada. Definila en las variables de entorno del frontend.'
    )
  }
  return `${API_BASE}${path}`
}

export async function apiFetch(path, options = {}) {
  try {
    return await fetch(apiUrl(path), options)
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor. Verificá que el backend esté activo.'
    )
  }
}
