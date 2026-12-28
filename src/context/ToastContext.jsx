import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'
import Icon from '../components/ui/Icon'

const Ctx = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    setToasts(t => t.filter(x => x.id !== id))
  }, [])

  const toast = useCallback((msg, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`
    // Evita que un valor no renderizable (objeto/Exception) rompa el árbol React.
    let text = ''
    try {
      text = typeof msg === 'string' ? msg : (msg?.message ?? String(msg))
    } catch {
      text = 'Notification'
    }
    setToasts(t => [...t, { id, msg: text, type }])
    const timer = setTimeout(() => dismiss(id), 4500)
    timers.current.set(id, timer)
  }, [dismiss])

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach(clearTimeout)
      pending.clear()
    }
  }, [])

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      {/* Sin aria-label traducible: Chrome Translate congela los hijos añadidos dinámicamente
          dentro de un elemento cuyo atributo accesible ya tradujo (compound unit). */}
      <div
        className="toast-container"
        role="region"
        style={{ position:'fixed', top:20, right:20, zIndex:9999, display:'flex', flexDirection:'column', gap:10, pointerEvents:'none' }}
      >
        {toasts.map(t => {
          const tone = t.type === 'error'
            ? { fg:'var(--red)', soft:'var(--red-soft)' }
            : t.type === 'warn'
              ? { fg:'var(--amber)', soft:'var(--amber-soft)' }
              : { fg:'var(--green)', soft:'var(--green-soft)' }
          return (
          <div key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            aria-live={t.type === 'error' ? 'assertive' : 'polite'}
            className="toast-item"
            style={{ '--toast-color':tone.fg, '--toast-soft':tone.soft }}>
            <span className="toast-icon">
              <Icon name={t.type==='error'?'alert':t.type==='warn'?'alert':'checkCircle'} size={14} />
            </span>
            <span style={{ flex:1, color:'var(--text)', lineHeight:1.5, paddingTop:3 }}>{t.msg}</span>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="icon-btn">
              <Icon name="close" size={14} />
            </button>
          </div>
        )})}
      </div>
    </Ctx.Provider>
  )
}
export const useToast = () => useContext(Ctx)
