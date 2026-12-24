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
    setToasts(t => [...t, { id, msg, type }])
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
      <div
        className="toast-container"
        role="region"
        aria-label="Notifications"
        style={{ position:'fixed', top:20, right:20, zIndex:9999, display:'flex', flexDirection:'column', gap:10, pointerEvents:'none' }}
      >
        {toasts.map(t => {
          const tone = t.type === 'error'
            ? { fg:'var(--red)', border:'var(--red-border)' }
            : t.type === 'warn'
              ? { fg:'var(--amber)', border:'var(--amber-border)' }
              : { fg:'var(--green)', border:'var(--green-border)' }
          return (
          <div key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            aria-live={t.type === 'error' ? 'assertive' : 'polite'}
            style={{
              display:'flex', alignItems:'flex-start', gap:11,
              padding:'12px 14px', borderRadius:12,
              background:'var(--surface-elev)',
              border:`1px solid ${tone.border}`,
              boxShadow:'var(--shadow-lg)',
              fontSize:13, minWidth:280, maxWidth:420,
              animation:'toastIn .2s ease',
              pointerEvents:'auto',
            }}>
            <span style={{ color:tone.fg, marginTop:2 }}>
              <Icon name={t.type==='error'?'alert':t.type==='warn'?'alert':'check'} size={15} />
            </span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              style={{
                flex:1, display:'flex', alignItems:'center',
                background:'none', border:'none', color:'var(--text)',
                font:'inherit', textAlign:'left', cursor:'pointer', padding:0,
              }}
            >
              <span style={{ lineHeight:1.5 }}>{t.msg}</span>
            </button>
          </div>
        )})}
      </div>
    </Ctx.Provider>
  )
}
export const useToast = () => useContext(Ctx)
