import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import Modal from '../components/ui/Modal'
import Icon from '../components/ui/Icon'

const ConfirmContext = createContext(null)

/**
 * Reemplazo de window.confirm() con un modal accesible.
 * Uso: const confirm = useConfirm()
 *      if (!(await confirm({ title:'Delete task', message:'...', danger:true }))) return
 */
export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null)
  const resolver = useRef(null)

  const close = useCallback((result) => {
    const resolve = resolver.current
    resolver.current = null
    setDialog(null)
    if (resolve) resolve(result)
  }, [])

  const confirm = useCallback((options) => {
    const config = typeof options === 'string' ? { message: options } : (options || {})
    // Si ya había un diálogo abierto, se cancela para no dejar promesas colgadas.
    if (resolver.current) resolver.current(false)

    return new Promise((resolve) => {
      resolver.current = resolve
      setDialog({
        title: config.title || 'Are you sure?',
        message: config.message || '',
        confirmLabel: config.confirmLabel || 'Confirm',
        cancelLabel: config.cancelLabel || 'Cancel',
        danger: !!config.danger,
      })
    })
  }, [])

  const value = useMemo(() => ({ confirm }), [confirm])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Modal
        open={!!dialog}
        onClose={() => close(false)}
        title={dialog?.title}
        width={420}
      >
        {dialog && (
          <div>
            <div style={{ display:'flex', gap:14, alignItems:'flex-start', marginBottom:22 }}>
              <div style={{
                width:38,height:38,borderRadius:10,flexShrink:0,
                display:'flex',alignItems:'center',justifyContent:'center',
                background:dialog.danger ? 'var(--red-soft)' : 'var(--accent-soft)',
                border:`1px solid ${dialog.danger ? 'var(--red-border)' : 'var(--accent-border)'}`,
                color:dialog.danger ? 'var(--red)' : 'var(--accent)',
              }}>
                <Icon name={dialog.danger ? 'alert' : 'info'} size={18} />
              </div>
              <p style={{ fontSize:13.5, lineHeight:1.65, color:'var(--text-2)', paddingTop:2 }}>
                {dialog.message}
              </p>
            </div>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingTop:16, borderTop:'1px solid var(--border)' }}>
              <button type="button" className="btn-ghost" onClick={() => close(false)}>
                {dialog.cancelLabel}
              </button>
              <button
                type="button"
                className={dialog.danger ? 'btn-danger' : 'btn-primary'}
                onClick={() => close(true)}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  )
}

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider')
  return ctx.confirm
}
