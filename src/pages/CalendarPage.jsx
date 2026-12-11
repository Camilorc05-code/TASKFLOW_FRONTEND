import { useState, useEffect, useCallback } from 'react'
import { getCalendarEvents } from '../services/backlogApi'
import { useToast } from '../context/ToastContext'
import { useMobile } from '../hooks/useMobile'
import Spinner from '../components/ui/Spinner'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const DAYS_DESKTOP = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const DAYS_MOBILE  = ['S','M','T','W','T','F','S']

const EVENT_CFG = {
  sprint:       { color:'#00e5b3', bg:'rgba(0,229,179,.13)',   icon:'🚀', label:'Sprint'   },
  task:         { color:'#7c6dfa', bg:'rgba(124,109,250,.13)', icon:'✓',  label:'Task'     },
  backlog_item: { color:'#ffb547', bg:'rgba(255,181,71,.13)',  icon:'📋', label:'Item'     },
}
const PRI_DOT    = { high:'#ff5470', medium:'#ffb547', low:'#8891b0' }
const STATUS_DOT = { done:'#00e5a0', in_progress:'#5b8fff', todo:'#8891b0', backlog:'#3d4460', active:'#00e5b3', planning:'#8891b0', completed:'#7c6dfa' }

export default function CalendarPage() {
  const { toast }   = useToast()
  const today       = new Date()

  const [year,   setYear]   = useState(today.getFullYear())
  const [month,  setMonth]  = useState(today.getMonth() + 1)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDay,   setSelectedDay]   = useState(null)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const isMobile = useMobile(768)

  // En móvil arrancamos en list view para mejor UX
  const [view, setView] = useState(() => window.innerWidth <= 768 ? 'list' : 'month')

  // Escape cierra el detalle del evento.
  useEffect(() => {
    if (!selectedEvent) return
    const onKeyDown = (e) => { if (e.key === 'Escape') setSelectedEvent(null) }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [selectedEvent])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getCalendarEvents(year, month)
      setEvents(res.events || [])
    } catch (e) {
      setEvents([])
      if (!e.message.includes('404')) toast(e.message, 'error')
    } finally { setLoading(false) }
  }, [year, month])

  useEffect(() => { load() }, [load])

  const prevMonth = () => { if (month === 1) { setMonth(12); setYear(y => y-1) } else setMonth(m => m-1); setSelectedDay(null) }
  const nextMonth = () => { if (month === 12) { setMonth(1); setYear(y => y+1) } else setMonth(m => m+1); setSelectedDay(null) }
  const goToday   = () => { setYear(today.getFullYear()); setMonth(today.getMonth()+1); setSelectedDay(null) }

  // Build grid
  const firstDay    = new Date(year, month-1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()
  const prevDays    = new Date(year, month-1, 0).getDate()
  const totalCells  = Math.ceil((firstDay + daysInMonth) / 7) * 7

  const cells = Array.from({ length: totalCells }, (_, i) => {
    if (i < firstDay)            return { day: prevDays - firstDay + 1 + i, currentMonth: false }
    const day = i - firstDay + 1
    if (day > daysInMonth)       return { day: day - daysInMonth, currentMonth: false }
    return { day, currentMonth: true }
  })

  const eventsOnDate = (cell) => {
    if (!cell.currentMonth) return []
    const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(cell.day).padStart(2,'0')}`
    return events.filter(e => {
      if (e.date === dateStr) return true
      if (e.start && e.end)  return e.start <= dateStr && e.end >= dateStr
      return false
    })
  }

  const isToday = (cell) =>
    cell.currentMonth &&
    cell.day   === today.getDate() &&
    month      === today.getMonth()+1 &&
    year       === today.getFullYear()

  // List view data
  const eventsByDate = {}
  events.forEach(e => {
    const key = e.date || e.start || ''
    if (!key) return
    if (!eventsByDate[key]) eventsByDate[key] = []
    eventsByDate[key].push(e)
  })
  const sortedDates = Object.keys(eventsByDate).sort()

  // Stats
  const totalTasks   = events.filter(e => e.type === 'task').length
  const totalSprints = events.filter(e => e.type === 'sprint').length
  const totalItems   = events.filter(e => e.type === 'backlog_item').length
  const doneCount    = events.filter(e => e.status === 'done' || e.status === 'completed').length

  const dayEvents = selectedDay ? eventsOnDate(selectedDay) : []

  return (
    <div style={{ flex:1, overflowY:'auto', padding: isMobile ? '16px 14px' : '28px 32px' }}>

      {/* ── Header ── */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:10 }}>
        <div>
          <h1 className="a-slidel" style={{ fontSize: isMobile ? 20 : 24, fontWeight:800, fontFamily:"'Syne',sans-serif", marginBottom:3 }}>Calendar</h1>
          <p style={{ color:'var(--text-2)', fontSize:13 }}>{events.length} events this month</p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
          {/* View toggle */}
          <div style={{ display:'flex', background:'var(--bg-input)', borderRadius:8, padding:3, gap:3 }}>
            {[['month', isMobile ? '⊞' : '⊞ Month'], ['list', isMobile ? '≡' : '≡ List']].map(([v,l]) => (
              <button key={v} onClick={() => setView(v)}
                className={`tab ${view===v?'active':''}`}
                style={{ padding: isMobile ? '7px 12px' : '7px 16px', fontSize:13 }}>
                {l}
              </button>
            ))}
          </div>
          <button className="btn-ghost" onClick={goToday} style={{ fontSize:13, padding:'8px 14px' }}>Today</button>
          <button className="btn-ghost" onClick={load} style={{ fontSize:13, padding:'8px 10px' }} title="Refresh">↻</button>
        </div>
      </div>

      {/* ── Stats bar — scrollable en móvil ── */}
      <div style={{ display:'flex', gap:10, marginBottom:18, overflowX:'auto', paddingBottom: isMobile ? 4 : 0, WebkitOverflowScrolling:'touch' }}>
        {[
          [events.length,  'Events',   'var(--accent)'],
          [totalTasks,     'Tasks',    'var(--accent-2)'],
          [totalSprints,   'Sprints',  'var(--teal)'],
          [totalItems,     'Items',    'var(--amber)'],
          [doneCount,      'Done',     'var(--green)'],
        ].map(([v,l,c]) => (
          <div key={l} style={{ flexShrink:0, padding:'10px 14px', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:12, textAlign:'center', minWidth: isMobile ? 72 : 90 }}>
            <div style={{ fontSize: isMobile ? 18 : 20, fontWeight:800, color:c, fontFamily:"'Syne',sans-serif" }}>{v}</div>
            <div style={{ fontSize:11, color:'var(--text-2)', marginTop:2, fontWeight:500 }}>{l}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:60, flexDirection:'column', gap:16 }}>
          <Spinner size={40} /><p style={{ color:'var(--text-2)' }}>Loading calendar...</p>
        </div>
      ) : view === 'month' ? (

        /* ══════════════════════════════════════
           MONTH VIEW
        ══════════════════════════════════════ */
        <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 250px', gap:18, alignItems:'start' }}>

          {/* Calendar grid */}
          <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:16, overflow:'hidden' }}>

            {/* Nav */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding: isMobile ? '14px 16px' : '16px 20px', borderBottom:'1px solid var(--border)' }}>
              <button onClick={prevMonth} aria-label="Previous month"
                style={{ background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text)', cursor:'pointer', fontSize:18, padding:'6px 12px', transition:'all .15s' }}
                onMouseEnter={e=>e.currentTarget.style.borderColor='var(--accent)'}
                onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}>‹</button>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize: isMobile ? 17 : 20, fontWeight:800, fontFamily:"'Syne',sans-serif" }}>{MONTHS[month-1]}</div>
                <div style={{ fontSize:12, color:'var(--text-2)', marginTop:1 }}>{year}</div>
              </div>
              <button onClick={nextMonth} aria-label="Next month"
                style={{ background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:8, color:'var(--text)', cursor:'pointer', fontSize:18, padding:'6px 12px', transition:'all .15s' }}
                onMouseEnter={e=>e.currentTarget.style.borderColor='var(--accent)'}
                onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}>›</button>
            </div>

            {/* Day headers */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'1px solid var(--border)' }}>
              {(isMobile ? DAYS_MOBILE : DAYS_DESKTOP).map((d,i) => (
                <div key={i} style={{ padding: isMobile ? '8px 0' : '10px 0', textAlign:'center', fontSize: isMobile ? 11 : 12, fontWeight:700, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'.04em' }}>{d}</div>
              ))}
            </div>

            {/* Cells */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
              {cells.map((cell, i) => {
                const evts     = eventsOnDate(cell)
                const isSelect = selectedDay?.day === cell.day && selectedDay?.currentMonth === cell.currentMonth
                const isTd     = isToday(cell)

                return (
                  <div key={i}
                    role={cell.currentMonth ? 'button' : undefined}
                    tabIndex={cell.currentMonth ? 0 : undefined}
                    aria-label={cell.currentMonth ? `${MONTHS[month-1]} ${cell.day}, ${evts.length} events` : undefined}
                    aria-pressed={cell.currentMonth ? isSelect : undefined}
                    onClick={() => cell.currentMonth && setSelectedDay(isSelect ? null : cell)}
                    onKeyDown={e => {
                      if (e.target !== e.currentTarget) return
                      if (!cell.currentMonth) return
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedDay(isSelect ? null : cell)
                      }
                    }}
                    style={{
                      minHeight: isMobile ? 52 : 82,
                      padding:   isMobile ? '5px 3px' : '8px 5px',
                      borderRight:  (i+1)%7!==0 ? '1px solid var(--border)' : 'none',
                      borderBottom: i < cells.length-7 ? '1px solid var(--border)' : 'none',
                      background:   isSelect ? 'rgba(124,109,250,.08)' : 'transparent',
                      cursor:       cell.currentMonth ? 'pointer' : 'default',
                      transition:   'background .15s',
                      position:     'relative',
                    }}
                    onMouseEnter={e => { if (cell.currentMonth && !isSelect) e.currentTarget.style.background='var(--bg-hover)' }}
                    onMouseLeave={e => { if (!isSelect) e.currentTarget.style.background = isSelect ? 'rgba(124,109,250,.08)' : 'transparent' }}>

                    {/* Day number */}
                    <div style={{
                      width: isMobile ? 22 : 28, height: isMobile ? 22 : 28,
                      borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize: isMobile ? 11 : 13,
                      fontWeight: isTd ? 700 : cell.currentMonth ? 500 : 400,
                      color:      isTd ? '#fff' : cell.currentMonth ? 'var(--text)' : 'var(--text-3)',
                      background: isTd ? 'var(--accent)' : 'transparent',
                      boxShadow:  isTd ? '0 0 12px var(--accent-glow)' : 'none',
                      margin:     isMobile ? '0 auto 3px' : '0 0 4px',
                    }}>
                      {cell.day}
                    </div>

                    {/* Events */}
                    <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
                      {isMobile ? (
                        /* En móvil: solo puntos de colores */
                        evts.length > 0 && (
                          <div style={{ display:'flex', gap:3, justifyContent:'center', flexWrap:'wrap' }}>
                            {evts.slice(0,3).map((ev, ei) => {
                              const cfg = EVENT_CFG[ev.type] || EVENT_CFG.task
                              return (
                                <button key={ei} type="button"
                                  aria-label={`${cfg.label}: ${ev.title}`}
                                  onClick={e => { e.stopPropagation(); setSelectedEvent(ev) }}
                                  style={{ width:6, height:6, borderRadius:'50%', background:cfg.color, flexShrink:0, border:'none', padding:0, cursor:'pointer' }} />
                              )
                            })}
                            {evts.length > 3 && <div style={{ width:6, height:6, borderRadius:'50%', background:'var(--text-3)' }} />}
                          </div>
                        )
                      ) : (
                        /* Desktop: chips con texto */
                        evts.slice(0,2).map((ev, ei) => {
                          const cfg = EVENT_CFG[ev.type] || EVENT_CFG.task
                          return (
                            <button key={ei} type="button"
                              onClick={e => { e.stopPropagation(); setSelectedEvent(ev) }}
                              title={ev.title}
                              aria-label={`${cfg.label}: ${ev.title}`}
                              style={{ fontSize:10, padding:'2px 5px', borderRadius:4, background:cfg.bg, color:cfg.color, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', cursor:'pointer', lineHeight:1.4, border:'none', textAlign:'left', fontFamily:"'Inter',sans-serif" }}
                              onMouseEnter={e=>e.currentTarget.style.opacity='.75'}
                              onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
                              {cfg.icon} {ev.title}
                            </button>
                          )
                        })
                      )}
                      {!isMobile && evts.length > 2 && (
                        <div style={{ fontSize:10, color:'var(--text-2)', paddingLeft:3 }}>+{evts.length-2} more</div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── Side panel (solo desktop) ── */}
          {!isMobile && (
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {/* Day detail */}
              {selectedDay ? (
                <div className="card a-scale" style={{ padding:16 }}>
                  <div style={{ fontSize:14, fontWeight:700, marginBottom:12, fontFamily:"'Syne',sans-serif" }}>
                    {MONTHS[month-1]} {selectedDay.day}
                  </div>
                  {dayEvents.length === 0 ? (
                    <div style={{ color:'var(--text-3)', fontSize:13, textAlign:'center', padding:'14px 0' }}>No events</div>
                  ) : dayEvents.map((ev,i) => {
                    const cfg  = EVENT_CFG[ev.type] || EVENT_CFG.task
                    const sdot = STATUS_DOT[ev.status] || '#8891b0'
                    return (
                      <div key={i} role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev) } }}
                        aria-label={`${cfg.label}: ${ev.title}`}
                        style={{ padding:'9px 10px', borderRadius:9, background:cfg.bg, border:`1px solid ${cfg.color}28`, marginBottom:6, cursor:'pointer' }}
                        onMouseEnter={e=>e.currentTarget.style.opacity='.8'}
                        onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
                        <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:3 }}>
                          <span style={{ fontSize:13 }}>{cfg.icon}</span>
                          <span style={{ fontSize:12, fontWeight:600, color:cfg.color, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</span>
                        </div>
                        <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                          <div style={{ width:6, height:6, borderRadius:'50%', background:sdot }} />
                          <span style={{ fontSize:11, color:'var(--text-2)' }}>{ev.status}</span>
                          {ev.priority && <span style={{ fontSize:11, color:PRI_DOT[ev.priority] }}>● {ev.priority}</span>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="card" style={{ padding:16 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:'var(--text-2)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:12 }}>Legend</div>
                  {Object.entries(EVENT_CFG).map(([type, cfg]) => (
                    <div key={type} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                      <span style={{ fontSize:15 }}>{cfg.icon}</span>
                      <div style={{ width:9, height:9, borderRadius:3, background:cfg.color }} />
                      <span style={{ fontSize:13, color:'var(--text-2)' }}>{cfg.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Upcoming */}
              <div className="card" style={{ padding:16 }}>
                <div style={{ fontSize:12, fontWeight:700, color:'var(--text-2)', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:12 }}>Upcoming</div>
                {events
                  .filter(e => { const d=e.date||e.end||''; const t=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`; return d>=t })
                  .sort((a,b)=>(a.date||a.end||'').localeCompare(b.date||b.end||''))
                  .slice(0,5)
                  .map((ev,i) => {
                    const cfg = EVENT_CFG[ev.type] || EVENT_CFG.task
                    const d   = ev.date || ev.end || ''
                    return (
                      <div key={i} role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev) } }}
                        aria-label={`${cfg.label}: ${ev.title}`}
                        style={{ display:'flex', gap:8, alignItems:'flex-start', padding:'7px 0', borderBottom:i<4?'1px solid var(--border)':'none', cursor:'pointer' }}
                        onMouseEnter={e=>e.currentTarget.style.opacity='.75'}
                        onMouseLeave={e=>e.currentTarget.style.opacity='1'}>
                        <div style={{ fontSize:15, flexShrink:0 }}>{cfg.icon}</div>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:12, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</div>
                          <div style={{ fontSize:11, color:'var(--text-2)' }}>{d ? new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}) : ''}</div>
                        </div>
                      </div>
                    )
                  })}
                {events.length === 0 && <div style={{ color:'var(--text-3)', fontSize:13 }}>No events</div>}
              </div>
            </div>
          )}
        </div>

      ) : (

        /* ══════════════════════════════════════
           LIST VIEW (default en móvil)
        ══════════════════════════════════════ */
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:16, overflow:'hidden' }}>
          {/* Nav */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding: isMobile ? '12px 16px' : '14px 20px', borderBottom:'1px solid var(--border)' }}>
            <button onClick={prevMonth} aria-label="Previous month" className="btn-ghost" style={{ fontSize:13, padding:'7px 12px' }}>‹</button>
            <span style={{ fontSize: isMobile ? 15 : 17, fontWeight:700, fontFamily:"'Syne',sans-serif" }}>{MONTHS[month-1]} {year}</span>
            <button onClick={nextMonth} aria-label="Next month" className="btn-ghost" style={{ fontSize:13, padding:'7px 12px' }}>›</button>
          </div>

          {sortedDates.length === 0 ? (
            <div style={{ textAlign:'center', padding:'50px 20px', color:'var(--text-3)' }}>
              <div style={{ fontSize:44, marginBottom:14 }}>📅</div>
              <p style={{ fontSize:14 }}>No events this month.</p>
            </div>
          ) : sortedDates.map(date => (
            <div key={date}>
              {/* Date label */}
              <div style={{ padding: isMobile ? '8px 14px 5px' : '9px 20px 5px', fontSize:11, fontWeight:700, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'.06em', background:'var(--bg-2)', borderBottom:'1px solid var(--border)' }}>
                {new Date(date+'T00:00:00').toLocaleDateString('en-US',{ weekday:'long', month:'long', day:'numeric' })}
              </div>

              {eventsByDate[date].map((ev, i) => {
                const cfg  = EVENT_CFG[ev.type] || EVENT_CFG.task
                const sdot = STATUS_DOT[ev.status] || '#8891b0'
                return (
                  <div key={i} role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev) } }}
                    aria-label={`${cfg.label}: ${ev.title}`}
                    style={{ display:'flex', alignItems:'center', gap: isMobile ? 12 : 14, padding: isMobile ? '11px 14px' : '12px 20px', borderBottom:'1px solid var(--border)', cursor:'pointer', transition:'background .15s' }}
                    onMouseEnter={e=>e.currentTarget.style.background='var(--bg-hover)'}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                    <span style={{ fontSize: isMobile ? 18 : 20, flexShrink:0 }}>{cfg.icon}</span>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize: isMobile ? 14 : 14, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</div>
                      {ev.sprint_name && <div style={{ fontSize:11, color:'var(--text-2)' }}>Sprint: {ev.sprint_name}</div>}
                    </div>
                    <div style={{ display:'flex', gap:6, alignItems:'center', flexShrink:0 }}>
                      {ev.priority && !isMobile && (
                        <span style={{ fontSize:11, color:PRI_DOT[ev.priority]||'var(--text-2)', background:`${PRI_DOT[ev.priority]||'#8891b0'}14`, padding:'2px 7px', borderRadius:5, fontWeight:600 }}>
                          {ev.priority}
                        </span>
                      )}
                      {ev.story_points && !isMobile && (
                        <span style={{ fontSize:11, color:'var(--text-2)', background:'var(--bg-input)', padding:'2px 7px', borderRadius:5 }}>
                          ⚡{ev.story_points}
                        </span>
                      )}
                      <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                        <div style={{ width:7, height:7, borderRadius:'50%', background:sdot }} />
                        {!isMobile && <span style={{ fontSize:12, color:'var(--text-2)' }}>{ev.status}</span>}
                      </div>
                      <span style={{ fontSize:11, padding:'2px 8px', borderRadius:6, background:cfg.bg, color:cfg.color, fontWeight:600 }}>
                        {isMobile ? cfg.icon : cfg.label}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      {/* ── Day panel MÓVIL (debajo del grid) ── */}
      {isMobile && view === 'month' && selectedDay && dayEvents.length > 0 && (
        <div className="a-fadeup" style={{ marginTop:14, background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:16, overflow:'hidden' }}>
          <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--border)', fontSize:14, fontWeight:700, fontFamily:"'Syne',sans-serif" }}>
            {MONTHS[month-1]} {selectedDay.day}
          </div>
          {dayEvents.map((ev, i) => {
            const cfg  = EVENT_CFG[ev.type] || EVENT_CFG.task
            const sdot = STATUS_DOT[ev.status] || '#8891b0'
            return (
              <div key={i} role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev) } }}
                aria-label={`${cfg.label}: ${ev.title}`}
                style={{ display:'flex', alignItems:'center', gap:12, padding:'11px 16px', borderBottom: i < dayEvents.length-1 ? '1px solid var(--border)' : 'none', cursor:'pointer', transition:'background .15s' }}
                onMouseEnter={e=>e.currentTarget.style.background='var(--bg-hover)'}
                onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                <span style={{ fontSize:18, flexShrink:0 }}>{cfg.icon}</span>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</div>
                  <div style={{ display:'flex', gap:6, alignItems:'center', marginTop:3 }}>
                    <div style={{ width:6, height:6, borderRadius:'50%', background:sdot }} />
                    <span style={{ fontSize:11, color:'var(--text-2)' }}>{ev.status}</span>
                    {ev.priority && <span style={{ fontSize:11, color:PRI_DOT[ev.priority] }}>● {ev.priority}</span>}
                  </div>
                </div>
                <span style={{ fontSize:11, padding:'2px 8px', borderRadius:6, background:cfg.bg, color:cfg.color, fontWeight:600, flexShrink:0 }}>{cfg.label}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Event detail modal ── */}
      {selectedEvent && (
        <div onClick={() => setSelectedEvent(null)}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.75)', backdropFilter:'blur(10px)', display:'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent:'center', zIndex:1000, padding: isMobile ? 0 : 20, animation:'fadeIn .2s ease' }}>
          <div onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label={selectedEvent.title} style={{
            background:'var(--bg-card)', border:'1px solid var(--border-2)',
            borderRadius: isMobile ? '20px 20px 0 0' : 20,
            width:'100%', maxWidth: isMobile ? '100%' : 440,
            maxHeight:'90vh', overflowY:'auto',
            animation: isMobile ? 'slideUp .35s cubic-bezier(.22,.68,0,1.2)' : 'modalIn .3s cubic-bezier(.22,.68,0,1.2)',
            boxShadow:'0 40px 100px rgba(0,0,0,.6)',
            position:'relative',
          }}>
            {/* Handle bar móvil */}
            {isMobile && <div style={{ width:40, height:4, borderRadius:100, background:'var(--border-2)', margin:'12px auto 0' }} />}

            {(() => {
              const ev  = selectedEvent
              const cfg = EVENT_CFG[ev.type] || EVENT_CFG.task
              const sdot = STATUS_DOT[ev.status] || '#8891b0'
              return (
                <>
                  {/* Header */}
                  <div style={{ padding: isMobile ? '16px 20px 14px' : '22px 24px 16px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'flex-start', gap:12 }}>
                    <div style={{ width:42, height:42, borderRadius:11, background:cfg.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0, border:`1px solid ${cfg.color}28` }}>
                      {cfg.icon}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:11, fontWeight:700, color:cfg.color, textTransform:'uppercase', letterSpacing:'.06em', marginBottom:3 }}>{cfg.label}</div>
                      <h3 style={{ fontSize: isMobile ? 16 : 17, fontWeight:700, lineHeight:1.3 }}>{ev.title}</h3>
                    </div>
                    <button onClick={() => setSelectedEvent(null)} style={{ background:'none', border:'none', color:'var(--text-2)', fontSize:20, cursor:'pointer', padding:4, lineHeight:1, flexShrink:0 }}>✕</button>
                  </div>

                  {/* Body */}
                  <div style={{ padding: isMobile ? '16px 20px 24px' : '18px 24px 24px', display:'flex', flexDirection:'column', gap:12 }}>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                      {/* Status */}
                      <div style={{ padding:'10px 12px', background:'var(--bg-input)', borderRadius:10, border:'1px solid var(--border)' }}>
                        <div style={{ fontSize:10, color:'var(--text-3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>Status</div>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <div style={{ width:8, height:8, borderRadius:'50%', background:sdot }} />
                          <span style={{ fontSize:13, fontWeight:600, color:sdot }}>{ev.status}</span>
                        </div>
                      </div>
                      {/* Priority */}
                      {ev.priority && (
                        <div style={{ padding:'10px 12px', background:'var(--bg-input)', borderRadius:10, border:'1px solid var(--border)' }}>
                          <div style={{ fontSize:10, color:'var(--text-3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>Priority</div>
                          <span style={{ fontSize:13, fontWeight:600, color:PRI_DOT[ev.priority] }}>
                            {ev.priority==='high'?'▲':ev.priority==='medium'?'◆':'▼'} {ev.priority}
                          </span>
                        </div>
                      )}
                      {/* Date */}
                      {(ev.date||ev.start) && (
                        <div style={{ padding:'10px 12px', background:'var(--bg-input)', borderRadius:10, border:'1px solid var(--border)' }}>
                          <div style={{ fontSize:10, color:'var(--text-3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>{ev.start?'Start':'Date'}</div>
                          <span style={{ fontSize:12, fontWeight:500 }}>{new Date((ev.date||ev.start)+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</span>
                        </div>
                      )}
                      {/* End */}
                      {ev.end && (
                        <div style={{ padding:'10px 12px', background:'var(--bg-input)', borderRadius:10, border:'1px solid var(--border)' }}>
                          <div style={{ fontSize:10, color:'var(--text-3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>End</div>
                          <span style={{ fontSize:12, fontWeight:500 }}>{new Date(ev.end+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</span>
                        </div>
                      )}
                      {/* Story points */}
                      {ev.story_points && (
                        <div style={{ padding:'10px 12px', background:'var(--bg-input)', borderRadius:10, border:'1px solid var(--border)' }}>
                          <div style={{ fontSize:10, color:'var(--text-3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>Story Points</div>
                          <span style={{ fontSize:18, fontWeight:800, color:'var(--amber)', fontFamily:"'Syne',sans-serif" }}>⚡ {ev.story_points}</span>
                        </div>
                      )}
                      {/* Sprint */}
                      {ev.sprint_name && (
                        <div style={{ padding:'10px 12px', background:'var(--bg-input)', borderRadius:10, border:'1px solid var(--border)' }}>
                          <div style={{ fontSize:10, color:'var(--text-3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>Sprint</div>
                          <span style={{ fontSize:12, fontWeight:600, color:'var(--teal)' }}>🚀 {ev.sprint_name}</span>
                        </div>
                      )}
                    </div>
                    {/* Goal */}
                    {ev.goal && (
                      <div style={{ padding:'12px 14px', background:'rgba(124,109,250,.07)', borderRadius:10, border:'1px solid rgba(124,109,250,.18)' }}>
                        <div style={{ fontSize:10, color:'var(--text-3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em', marginBottom:5 }}>Sprint Goal</div>
                        <p style={{ fontSize:13, color:'var(--text-2)', lineHeight:1.6, margin:0 }}>{ev.goal}</p>
                      </div>
                    )}
                    <button onClick={() => setSelectedEvent(null)} className="btn-ghost" style={{ width:'100%', justifyContent:'center', marginTop:4 }}>
                      Close
                    </button>
                  </div>
                </>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}

