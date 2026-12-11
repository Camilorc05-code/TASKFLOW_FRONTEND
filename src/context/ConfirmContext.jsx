import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import Modal from '../components/ui/Modal'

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
            <p style={{ fontSize:14, lineHeight:1.65, color:'var(--text-2)', marginBottom:22 }}>
              {dialog.message}
            </p>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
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
