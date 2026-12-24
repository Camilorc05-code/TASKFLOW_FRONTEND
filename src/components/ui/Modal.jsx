import { useEffect, useId, useRef } from 'react'
import Icon from './Icon'

export default function Modal({ open, onClose, title, children, width = 520 }) {
  const titleId = useId()
  const boxRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const getFocusable = () => {
      if (!boxRef.current) return []
      return Array.from(
        boxRef.current.querySelectorAll(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => el.offsetParent !== null)
    }

    const focusTimer = window.setTimeout(() => {
      const focusable = getFocusable()
      const firstField = focusable.find(el => ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName))
      ;(firstField || focusable[0] || boxRef.current)?.focus?.()
    }, 30)

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current?.()
        return
      }
      if (e.key !== 'Tab') return

      const focusable = getFocusable()
      if (focusable.length === 0) {
        e.preventDefault()
        boxRef.current?.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="modal-wrapper"
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position:'fixed', inset:0,
        background:'rgba(4,7,12,.72)', backdropFilter:'blur(6px)',
        display:'flex',alignItems:'center',justifyContent:'center',
        zIndex:1000, padding:20, animation:'fadeIn .18s ease',
      }}>
      <div
        ref={boxRef}
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        style={{
          background:'var(--surface)', border:'1px solid var(--border-2)',
          borderRadius:16, width:'100%', maxWidth:width,
          maxHeight:'90vh', overflowY:'auto',
          animation:'modalIn .2s ease',
          boxShadow:'var(--shadow-lg)',
          position:'relative', outline:'none',
        }}>
        <div style={{
          display:'flex',alignItems:'center',justifyContent:'space-between',
          padding:'18px 22px 14px', borderBottom:'1px solid var(--border)',
        }}>
          <h2 id={titleId} style={{ fontSize:16,fontWeight:600,letterSpacing:'-.015em',color:'var(--text)' }}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog"
            style={{
              background:'none',border:'none',color:'var(--text-3)',cursor:'pointer',
              padding:6,borderRadius:'var(--radius)',display:'flex',
              transition:'color .15s,background .15s',
            }}
            onMouseEnter={e=>{e.currentTarget.style.color='var(--text)';e.currentTarget.style.background='var(--surface-hover)'}}
            onMouseLeave={e=>{e.currentTarget.style.color='var(--text-3)';e.currentTarget.style.background='none'}}>
            <Icon name="close" size={17} />
          </button>
        </div>
        <div style={{ padding:'20px 22px 24px' }}>{children}</div>
      </div>
    </div>
  )
}
