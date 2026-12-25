import { useState, useEffect, useCallback } from 'react'
import { getCalendarEvents } from '../services/backlogApi'
import { useToast } from '../context/ToastContext'
import { useMobile } from '../hooks/useMobile'
import Spinner from '../components/ui/Spinner'
import Icon from '../components/ui/Icon'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const DAYS_DESKTOP = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const DAYS_MOBILE  = ['S','M','T','W','T','F','S']

const EVENT_CFG = {
  sprint:       { color:'var(--green)',  bg:'var(--green-soft)',  border:'var(--green-border)',  icon:'play',  label:'Sprint' },
  task:         { color:'var(--violet)', bg:'var(--violet-soft)', border:'rgba(156,134,245,.26)',icon:'check', label:'Task'   },
  backlog_item: { color:'var(--amber)',  bg:'var(--amber-soft)',  border:'var(--amber-border)',  icon:'layers',label:'Item'   },
}
const PRI_DOT    = { high:'var(--red)', medium:'var(--amber)', low:'var(--text-2)' }
const STATUS_DOT = {
  done:'var(--green)', in_progress:'var(--accent)', todo:'var(--text-2)',
  backlog:'var(--border-2)', active:'var(--green)', planning:'var(--text-2)', completed:'var(--violet)',
}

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
  }, [year, month, toast])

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
    <div className="page-content" style={{ flex:1, overflowY:'auto', padding: isMobile ? '16px 14px' : '28px 32px' }}>

      {/* ── Header ── */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:10 }}>
        <div>
          <div className="eyebrow a-fadein" style={{ marginBottom:6, display:'flex', alignItems:'center', gap:7 }}>
            <span className="badge-dot" style={{ background:'var(--accent)' }} /> Schedule
          </div>
          <h1 className="a-slidel page-title" style={isMobile ? { fontSize:20 } : undefined}>Calendar</h1>
          <p className="page-subtitle">{`${events.length} events this month`}</p>
        </div>
        <div className="header-actions">
          <div style={{ display:'flex', background:'var(--surface-input)', borderRadius:8, padding:3, gap:3, border:'1px solid var(--border)' }}>
            {[['month', isMobile ? 'Month' : 'Month'], ['list', isMobile ? 'List' : 'List']].map(([v,l]) => (
              <button key={v} onClick={() => setView(v)}
                className={`tab ${view===v?'active':''}`}
                style={{ padding:'6px 12px', fontSize:12.5, display:'inline-flex',alignItems:'center',gap:6 }}>
                <Icon name={v==='month'?'grid':'list'} size={13} /> {l}
              </button>
            ))}
          </div>
          <button className="btn-ghost" onClick={goToday} style={{ fontSize:12.5, padding:'8px 12px' }}>Today</button>
          <button className="btn-ghost" onClick={load} style={{ padding:'8px 10px' }} title="Refresh" aria-label="Refresh">
            <Icon name="refresh" size={15} />
          </button>
        </div>
      </div>

      {/* ── Stats bar — scrollable en móvil ── */}
      <div className="stat-strip" style={{ marginBottom:18, flexWrap:'nowrap', overflowX:'auto', paddingBottom:2 }}>
        {[
          [events.length,  'Events',   'var(--accent)'],
          [totalTasks,     'Tasks',    'var(--violet)'],
          [totalSprints,   'Sprints',  'var(--green)'],
          [totalItems,     'Items',    'var(--amber)'],
          [doneCount,      'Done',     'var(--green)'],
        ].map(([v,l,c]) => (
          <div key={l} className="stat-tile" style={{ flexShrink:0, minWidth: isMobile ? 76 : 96, padding: isMobile ? '10px 10px' : undefined, borderTop:`2px solid ${c}` }}>
            <div className="stat-tile-value" style={{ fontSize: isMobile ? 18 : 22, color:c }}>{v}</div>
            <div className="stat-tile-label">{l}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="center-loading" style={{ padding:60 }}>
          <Spinner size={34} /><p>Loading calendar...</p>
        </div>
      ) : view === 'month' ? (

        /* ══════════════════════════════════════
           MONTH VIEW
        ══════════════════════════════════════ */
        <div className="cal-shell">

          {/* Calendar grid */}
          <div className="cal-panel">
            {/* Nav */}
            <div className="cal-nav">
              <button onClick={prevMonth} aria-label="Previous month" className="cal-nav-btn">
                <Icon name="chevronL" size={16} />
              </button>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize: isMobile ? 16 : 18, fontWeight:600, letterSpacing:'-.02em' }}>{MONTHS[month-1]}</div>
                <div style={{ fontSize:11.5, color:'var(--text-2)', marginTop:1 }}>{year}</div>
              </div>
              <button onClick={nextMonth} aria-label="Next month" className="cal-nav-btn">
                <Icon name="chevronR" size={16} />
              </button>
            </div>

            {/* Day headers */}
            <div className="cal-weekdays">
              {(isMobile ? DAYS_MOBILE : DAYS_DESKTOP).map((d,i) => <div key={i}>{d}</div>)}
            </div>

            {/* Cells */}
            <div className="cal-grid">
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
                    className={`cal-cell ${cell.currentMonth ? '' : 'muted'} ${isSelect ? 'selected' : ''}`}
                    style={{ minHeight: isMobile ? 54 : 84, padding: isMobile ? '6px 3px' : '8px 6px' }}>

                    {/* Day number */}
                    <div className={`cal-num ${isTd ? 'today' : ''} ${!cell.currentMonth ? 'muted' : ''}`}
                      style={{ width: isMobile ? 22 : 26, height: isMobile ? 22 : 26, margin: isMobile ? '0 auto 4px' : '0 0 5px' }}>
                      {cell.day}
                    </div>

                    {/* Events */}
                    <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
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
                            {evts.length > 3 && <span className="cal-dot" style={{ background:'var(--text-3)' }} />}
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
                              className="cal-chip"
                              style={{ background:cfg.bg, color:cfg.color, borderColor:cfg.border }}>
                              <Icon name={cfg.icon} size={10} />
                              {ev.title}
                            </button>
                          )
                        })
                      )}
                      {!isMobile && evts.length > 2 && (
                        <div style={{ fontSize:10, color:'var(--text-2)', paddingLeft:3 }}>{`+${evts.length-2} more`}</div>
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
                <section className="panel a-scale">
                  <div className="panel-header" style={{ padding:'12px 16px' }}>
                    <div className="panel-title" style={{ fontSize:13 }}>
                      <Icon name="calendar" size={15} style={{ color:'var(--accent)' }} />
                      {`${MONTHS[month-1]} ${selectedDay.day}`}
                    </div>
                    <span className="col-count" style={{ fontSize:11, padding:'1px 7px' }}>{dayEvents.length}</span>
                  </div>
                  <div className="panel-body" style={{ padding:'12px 14px' }}>
                  {dayEvents.length === 0 ? (
                    <div style={{ color:'var(--text-3)', fontSize:13, textAlign:'center', padding:'14px 0' }}>No events</div>
                  ) : dayEvents.map((ev,i) => {
                    const cfg  = EVENT_CFG[ev.type] || EVENT_CFG.task
                    const sdot = STATUS_DOT[ev.status] || 'var(--text-2)'
                    return (
                      <div key={i} role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev) } }}
                        aria-label={`${cfg.label}: ${ev.title}`}
                        style={{ padding:'9px 10px', borderRadius:9, background:cfg.bg, border:`1px solid ${cfg.border}`, marginBottom:6, cursor:'pointer' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4 }}>
                          <Icon name={cfg.icon} size={13} style={{ color:cfg.color }} />
                          <span style={{ fontSize:12, fontWeight:600, color:cfg.color, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</span>
                        </div>
                        <div style={{ display:'flex', gap:7, alignItems:'center' }}>
                          <span className="badge-dot" style={{ background:sdot }} />
                          <span style={{ fontSize:11, color:'var(--text-2)' }}>{ev.status}</span>
                          {ev.priority && <span style={{ fontSize:11, color:PRI_DOT[ev.priority], fontWeight:500, display:'inline-flex',alignItems:'center',gap:4 }}><span className="badge-dot" style={{ background:PRI_DOT[ev.priority] }} />{ev.priority}</span>}
                        </div>
                      </div>
                    )
                  })}
                  </div>
                </section>
              ) : (
                <section className="panel">
                  <div className="panel-header" style={{ padding:'12px 16px' }}>
                    <div className="panel-title" style={{ fontSize:13 }}><Icon name="layers" size={15} style={{ color:'var(--accent)' }} /> Legend</div>
                  </div>
                  <div className="panel-body" style={{ padding:'12px 16px' }}>
                    {Object.entries(EVENT_CFG).map(([type, cfg]) => (
                      <div key={type} style={{ display:'flex', alignItems:'center', gap:9, marginBottom:9 }}>
                        <span style={{ width:24, height:24, borderRadius:6, background:cfg.bg, border:`1px solid ${cfg.border}`, display:'inline-flex', alignItems:'center', justifyContent:'center', color:cfg.color }}>
                          <Icon name={cfg.icon} size={13} />
                        </span>
                        <span style={{ fontSize:12.5, color:'var(--text-2)' }}>{cfg.label}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Upcoming */}
              <section className="panel">
                <div className="panel-header" style={{ padding:'12px 16px' }}>
                  <div className="panel-title" style={{ fontSize:13 }}><Icon name="clock" size={15} style={{ color:'var(--accent)' }} /> Upcoming</div>
                </div>
                <div className="panel-body" style={{ padding:'6px 16px 12px' }}>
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
                        style={{ display:'flex', gap:9, alignItems:'flex-start', padding:'8px 0', borderBottom:i<4?'1px solid var(--border-subtle)':'none', cursor:'pointer' }}>
                        <Icon name={cfg.icon} size={14} style={{ color:cfg.color, marginTop:2 }} />
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:12.5, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</div>
                          <div style={{ fontSize:11, color:'var(--text-2)' }}>{d ? new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}) : ''}</div>
                        </div>
                      </div>
                    )
                  })}
                {events.length === 0 && <div style={{ color:'var(--text-3)', fontSize:13 }}>No events</div>}
                </div>
              </section>
            </div>
          )}
        </div>

      ) : (

        /* ══════════════════════════════════════
           LIST VIEW (default en móvil)
        ══════════════════════════════════════ */
        <div className="list-panel">
          {/* Nav */}
          <div className="cal-nav">
            <button onClick={prevMonth} aria-label="Previous month" className="cal-nav-btn">
              <Icon name="chevronL" size={15} />
            </button>
            <span style={{ fontSize: isMobile ? 15 : 17, fontWeight:600 }}>{`${MONTHS[month-1]} ${year}`}</span>
            <button onClick={nextMonth} aria-label="Next month" className="cal-nav-btn">
              <Icon name="chevronR" size={15} />
            </button>
          </div>

          {sortedDates.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Icon name="calendar" size={24} /></div>
              <p className="empty-title">No events this month</p>
            </div>
          ) : sortedDates.map(date => (
            <div key={date}>
              {/* Date label */}
              <div style={{ padding: isMobile ? '8px 14px 5px' : '9px 18px 5px', fontSize:11, fontWeight:600, color:'var(--text-3)', textTransform:'uppercase', letterSpacing:'.06em', background:'var(--surface-input)', borderBottom:'1px solid var(--border-subtle)' }}>
                {new Date(date+'T00:00:00').toLocaleDateString('en-US',{ weekday:'long', month:'long', day:'numeric' })}
              </div>

              {eventsByDate[date].map((ev, i) => {
                const cfg  = EVENT_CFG[ev.type] || EVENT_CFG.task
                const sdot = STATUS_DOT[ev.status] || 'var(--text-2)'
                return (
                  <div key={i} role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev) } }}
                    aria-label={`${cfg.label}: ${ev.title}`}
                    style={{ display:'flex', alignItems:'center', gap: isMobile ? 11 : 14, padding: isMobile ? '11px 14px' : '12px 18px', borderBottom:'1px solid var(--border-subtle)', cursor:'pointer', transition:'background .14s' }}>
                    <Icon name={cfg.icon} size={16} style={{ color:cfg.color, flexShrink:0 }} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13.5, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</div>
                      {ev.sprint_name && <div style={{ fontSize:11, color:'var(--text-2)' }}>{`Sprint: ${ev.sprint_name}`}</div>}
                    </div>
                    <div style={{ display:'flex', gap:6, alignItems:'center', flexShrink:0 }}>
                      {ev.priority && !isMobile && (
                        <span style={{ fontSize:11, color:PRI_DOT[ev.priority]||'var(--text-2)', background:'var(--surface-input)', padding:'2px 7px', borderRadius:5, fontWeight:600, border:'1px solid var(--border)' }}>
                          {ev.priority}
                        </span>
                      )}
                      {ev.story_points && !isMobile && (
                        <span className="pts-pill" style={{ display:'inline-flex',alignItems:'center',gap:3 }}>
                          <Icon name="bolt" size={10} /> {ev.story_points}
                        </span>
                      )}
                      <span className="badge-dot" style={{ background:sdot }} />
                      <span className="badge" style={{ background:cfg.bg, color:cfg.color, border:`1px solid ${cfg.border}` }}>
                        {isMobile ? <Icon name={cfg.icon} size={11} /> : cfg.label}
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
        <div className="a-fadeup list-panel" style={{ marginTop:14 }}>
          <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--border)', fontSize:14, fontWeight:600 }}>
            {`${MONTHS[month-1]} ${selectedDay.day}`}
          </div>
          {dayEvents.map((ev, i) => {
            const cfg  = EVENT_CFG[ev.type] || EVENT_CFG.task
            const sdot = STATUS_DOT[ev.status] || 'var(--text-2)'
            return (
              <div key={i} role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev) } }}
                aria-label={`${cfg.label}: ${ev.title}`}
                style={{ display:'flex', alignItems:'center', gap:11, padding:'11px 16px', borderBottom: i < dayEvents.length-1 ? '1px solid var(--border-subtle)' : 'none', cursor:'pointer' }}>
                <Icon name={cfg.icon} size={16} style={{ color:cfg.color, flexShrink:0 }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13.5, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{ev.title}</div>
                  <div style={{ display:'flex', gap:6, alignItems:'center', marginTop:3 }}>
                    <span className="badge-dot" style={{ background:sdot }} />
                    <span style={{ fontSize:11, color:'var(--text-2)' }}>{ev.status}</span>
                    {ev.priority && <span style={{ fontSize:11, color:PRI_DOT[ev.priority], display:'inline-flex',alignItems:'center',gap:4 }}><span className="badge-dot" style={{ background:PRI_DOT[ev.priority] }} />{ev.priority}</span>}
                  </div>
                </div>
                <span className="badge" style={{ background:cfg.bg, color:cfg.color, border:`1px solid ${cfg.border}`, flexShrink:0 }}>{cfg.label}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Event detail modal ── */}
      {selectedEvent && (
        <div onClick={() => setSelectedEvent(null)}
          style={{ position:'fixed', inset:0, background:'rgba(4,7,12,.78)', display:'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent:'center', zIndex:1000, padding: isMobile ? 0 : 20, animation:'fadeIn .18s ease' }}>
          <div onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label={selectedEvent.title} style={{
            background:'var(--surface)', border:'1px solid var(--border-2)',
            borderRadius: isMobile ? '16px 16px 0 0' : 16,
            width:'100%', maxWidth: isMobile ? '100%' : 440,
            maxHeight:'90vh', overflowY:'auto',
            animation: isMobile ? 'slideUp .22s ease' : 'modalIn .2s ease',
            boxShadow:'var(--shadow-lg)',
          }}>
            {/* Handle bar móvil */}
            {isMobile && <div style={{ width:40, height:4, borderRadius:100, background:'var(--border-2)', margin:'12px auto 0' }} />}

            {(() => {
              const ev  = selectedEvent
              const cfg = EVENT_CFG[ev.type] || EVENT_CFG.task
              const sdot = STATUS_DOT[ev.status] || 'var(--text-2)'
              return (
                <>
                  {/* Header */}
                  <div style={{ padding: isMobile ? '16px 20px 14px' : '20px 22px 16px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'flex-start', gap:12 }}>
                    <div style={{ width:40, height:40, borderRadius:10, background:cfg.bg, border:`1px solid ${cfg.border}`, display:'flex', alignItems:'center', justifyContent:'center', color:cfg.color, flexShrink:0 }}>
                      <Icon name={cfg.icon} size={18} />
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:11, fontWeight:600, color:cfg.color, textTransform:'uppercase', letterSpacing:'.06em', marginBottom:3 }}>{cfg.label}</div>
                      <h3 style={{ fontSize:16, fontWeight:600, lineHeight:1.35 }}>{ev.title}</h3>
                    </div>
                    <button onClick={() => setSelectedEvent(null)} aria-label="Close" className="icon-btn" style={{ color:'var(--text-2)' }}>
                      <Icon name="close" size={17} />
                    </button>
                  </div>

                  {/* Body */}
                  <div style={{ padding: isMobile ? '16px 20px 24px' : '18px 22px 22px', display:'flex', flexDirection:'column', gap:12 }}>
                    <div className="detail-grid">
                      {/* Status */}
                      <div className="detail-tile">
                        <div className="detail-label">Status</div>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <span className="badge-dot" style={{ background:sdot }} />
                          <span style={{ fontSize:12.5, fontWeight:600, color:sdot }}>{ev.status}</span>
                        </div>
                      </div>
                      {/* Priority */}
                      {ev.priority && (
                        <div className="detail-tile">
                          <div className="detail-label">Priority</div>
                          <span style={{ fontSize:12.5, fontWeight:600, color:PRI_DOT[ev.priority], display:'inline-flex',alignItems:'center',gap:5 }}>
                            <Icon name={ev.priority==='high'?'arrowUp':ev.priority==='medium'?'minus':'arrowDown'} size={12} /> {ev.priority}
                          </span>
                        </div>
                      )}
                      {/* Date */}
                      {(ev.date||ev.start) && (
                        <div className="detail-tile">
                          <div className="detail-label">{ev.start?'Start':'Date'}</div>
                          <span style={{ fontSize:12.5, fontWeight:500, display:'inline-flex',alignItems:'center',gap:5 }}>
                            <Icon name="calendar" size={12} /> {new Date((ev.date||ev.start)+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                          </span>
                        </div>
                      )}
                      {/* End */}
                      {ev.end && (
                        <div className="detail-tile">
                          <div className="detail-label">End</div>
                          <span style={{ fontSize:12.5, fontWeight:500, display:'inline-flex',alignItems:'center',gap:5 }}>
                            <Icon name="flag" size={12} /> {new Date(ev.end+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                          </span>
                        </div>
                      )}
                      {/* Story points */}
                      {ev.story_points && (
                        <div className="detail-tile">
                          <div className="detail-label">Story Points</div>
                          <span style={{ fontSize:16, fontWeight:600, color:'var(--amber)', display:'inline-flex',alignItems:'center',gap:5 }}>
                            <Icon name="bolt" size={14} /> {ev.story_points}
                          </span>
                        </div>
                      )}
                      {/* Sprint */}
                      {ev.sprint_name && (
                        <div className="detail-tile">
                          <div className="detail-label">Sprint</div>
                          <span style={{ fontSize:12.5, fontWeight:600, color:'var(--green)', display:'inline-flex',alignItems:'center',gap:5 }}>
                            <Icon name="play" size={12} /> {ev.sprint_name}
                          </span>
                        </div>
                      )}
                    </div>
                    {/* Goal */}
                    {ev.goal && (
                      <div className="info-box">
                        <div className="detail-label" style={{ marginBottom:6 }}>Sprint Goal</div>
                        <p style={{ fontSize:12.5, color:'var(--text-2)', lineHeight:1.6 }}>{ev.goal}</p>
                      </div>
                    )}
                    <button onClick={() => setSelectedEvent(null)} className="btn-ghost" style={{ width:'100%', justifyContent:'center' }}>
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
