import { storage } from './storage'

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

const AUTH_PATHS = ['/login', '/register', '/reset-password']

/**
 * Fetch centralizado.
 * - Traduce errores de red a un mensaje entendible.
 * - Si el backend responde 401 con un token guardado, avisa a AuthContext
 *   para cerrar la sesión y volver al login (token vencido o inválido).
 */
export async function apiFetch(path, options = {}) {
  let response
  try {
    response = await fetch(apiUrl(path), options)
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new Error(
      'No se pudo conectar con el backend. Revisá VITE_API_URL: debe ser la URL final, sin redirecciones, y permitir CORS desde este origen.'
    )
  }

  const isAuthRequest = AUTH_PATHS.some(p => path.startsWith(p))
  const hasToken = !!storage.get('taskflow_token')

  if (response.status === 401 && hasToken && !isAuthRequest) {
    window.dispatchEvent(new CustomEvent('taskflow:unauthorized'))
  }

  return response
}
