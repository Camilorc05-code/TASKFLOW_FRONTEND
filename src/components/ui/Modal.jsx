import { useEffect, useId, useRef } from 'react'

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
        background:'rgba(0,0,0,.75)', backdropFilter:'blur(10px)',
        display:'flex', alignItems:'center', justifyContent:'center',
        zIndex:1000, padding:20, animation:'fadeIn .2s ease',
      }}>
      <div
        ref={boxRef}
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        style={{
          background:'var(--bg-card)', border:'1px solid var(--border-2)',
          borderRadius:20, width:'100%', maxWidth:width,
          maxHeight:'90vh', overflowY:'auto',
          animation:'modalIn .32s cubic-bezier(.22,.68,0,1.2)',
          boxShadow:'0 48px 120px rgba(0,0,0,.7)',
          position:'relative', outline:'none',
        }}>
        {/* Handle bar visual en móvil */}
        <div aria-hidden="true" style={{ position:'absolute', top:10, left:'50%', transform:'translateX(-50%)', width:40, height:4, borderRadius:100, background:'var(--border-2)' }} />
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'26px 24px 16px' }}>
          <h2 id={titleId} style={{ fontSize:18, fontWeight:700, fontFamily:"'Syne',sans-serif" }}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog"
            style={{ background:'none', border:'none', color:'var(--text-2)', fontSize:22, cursor:'pointer', lineHeight:1, padding:4, borderRadius:6, transition:'color .15s', width:34, height:34, display:'flex', alignItems:'center', justifyContent:'center' }}
            onMouseEnter={e=>e.target.style.color='var(--text)'}
            onMouseLeave={e=>e.target.style.color='var(--text-2)'}>✕</button>
        </div>
        <div style={{ padding:'0 24px 28px' }}>{children}</div>
      </div>
    </div>
  )
}
