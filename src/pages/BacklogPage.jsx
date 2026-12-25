import { useState, useEffect, useCallback } from 'react'
import {
  getSprints, getBacklogItems, moveItemToSprint,
} from '../services/backlogApi'
import { getTeams } from '../services/api'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import Modal         from '../components/ui/Modal'
import Spinner       from '../components/ui/Spinner'
import Icon          from '../components/ui/Icon'
import SprintCard     from '../backlog/SprintCard'
import BacklogItemRow from '../backlog/BacklogItemRow'
import ItemForm       from '../backlog/ItemForm'
import SprintForm     from '../backlog/SprintForm'

export default function BacklogPage() {
  const { toast } = useToast()
  const { userId } = useAuth()

  const [sprints,  setSprints]  = useState([])
  const [items,    setItems]    = useState([])
  const [teams,    setTeams]    = useState([])
  const [loading,  setLoading]  = useState(true)

  const [selectedSprint, setSelectedSprint] = useState(null)  // sprint id filter
  const [filterType,  setFilterType]  = useState('')
  const [filterPri,   setFilterPri]   = useState('')
  const [search,      setSearch]      = useState('')

  const [showSprintForm, setShowSprintForm] = useState(false)
  const [editSprint,     setEditSprint]     = useState(null)
  const [showItemForm,   setShowItemForm]   = useState(false)
  const [editItem,       setEditItem]       = useState(null)
  const [defaultSprintId, setDefaultSprintId] = useState(null)

  // drag state
  const [dragItem, setDragItem] = useState(null)
  const [dropTarget, setDropTarget] = useState(null)  // sprint id or 'backlog'

  // El backend decide; la UI solo refleja quién puede administrar.
  const ownedTeams = teams.filter(t => t.owner_id === userId)
  const canManageAnyBacklog = ownedTeams.length > 0
  const canManageResource = (resource) => {
    if (!resource) return false
    if (resource.team_id == null) return resource.owner_id === userId
    return teams.some(t => t.id === resource.team_id && t.owner_id === userId)
  }

  // ── load ───────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [sp, it, tm] = await Promise.all([
        getSprints(),
        getBacklogItems(),
        getTeams().catch(() => []),
      ])
      setSprints(sp  || [])
      setItems(it    || [])
      setTeams(tm    || [])
    } catch (e) { toast(e.message, 'error') }
    finally { setLoading(false) }
  }, [toast])

  useEffect(() => { load() }, [load])

  // ── derived ────────────────────────────────────────────────────────────
  const itemsForSprint   = (sprintId) => items.filter(i => i.sprint_id === sprintId)
  const pureBacklogItems = items.filter(i => !i.sprint_id)

  const applyFilters = (list) => list.filter(i =>
    (!filterType || i.item_type === filterType) &&
    (!filterPri  || i.priority  === filterPri)  &&
    (!search     || i.title.toLowerCase().includes(search.toLowerCase()))
  )

  // ── drag & drop ────────────────────────────────────────────────────────
  const handleDrop = async (e, targetSprintId) => {
    e.preventDefault()
    if (!dragItem) return
    if (!canManageResource(dragItem)) { toast('Solo el propietario puede organizar el backlog.', 'warn'); return }
    const newSprintId = targetSprintId === 'backlog' ? null : Number(targetSprintId)
    if (dragItem.sprint_id === newSprintId) { setDragItem(null); setDropTarget(null); return }
    try {
      await moveItemToSprint(dragItem.id, newSprintId)
      toast(`Moved to ${newSprintId ? sprints.find(s=>s.id===newSprintId)?.name : 'Backlog'}`)
      load()
    } catch (e) { toast(e.message, 'error') }
    setDragItem(null); setDropTarget(null)
  }

  // ── summary stats ──────────────────────────────────────────────────────
  const totalPts     = items.reduce((s,i) => s + (i.story_points||0), 0)
  const activeSprint = sprints.find(s => s.status === 'active')

  if (loading) return (
    <div className="center-loading">
      <Spinner size={34} /><p>Loading backlog...</p>
    </div>
  )

  return (
    <div className="page-wrap">

      {/* ── Page header ── */}
      <div className="page-header-row" style={{ alignItems:'flex-start', marginBottom:22 }}>
        <div>
          <div className="eyebrow a-fadein" style={{ marginBottom:7, display:'flex', alignItems:'center', gap:7 }}>
            <span className="badge-dot" style={{ background:'var(--accent)' }} /> Product planning
          </div>
          <h1 className="a-slidel page-title">Backlog</h1>
          <p className="page-subtitle" style={{ display:'flex',alignItems:'center',gap:10,flexWrap:'wrap' }}>
            {`${items.length} items · ${sprints.length} sprints · ${totalPts} story points`}
            {activeSprint && (
              <span className="badge" style={{ background:'var(--green-soft)',color:'var(--green)',border:'var(--green-border)' }}>
                <Icon name="play" size={10} /> {activeSprint.name} active
              </span>
            )}
          </p>
        </div>
        {canManageAnyBacklog && (
          <div className="header-actions">
            <button type="button" className="btn-ghost" onClick={() => { setEditSprint(null); setShowSprintForm(true) }}>
              <Icon name="plus" size={14} /> New Sprint
            </button>
            <button type="button" className="btn-primary" onClick={() => { setEditItem(null); setDefaultSprintId(null); setShowItemForm(true) }}>
              <Icon name="plus" size={14} /> New Item
            </button>
          </div>
        )}
      </div>

      {/* ── Stats bar ── */}
      <div className="stat-strip a-fadeup" style={{ animationDelay:'.04s' }}>
        {[
          [items.length,                                   'Total Items',    'var(--accent)'],
          [items.filter(i=>i.status==='done').length,      'Done',           'var(--green)'],
          [items.filter(i=>!i.sprint_id).length,           'In Backlog',     'var(--violet)'],
          [sprints.filter(s=>s.status==='active').length,  'Active Sprints', 'var(--amber)'],
          [totalPts,                                       'Story Points',   'var(--text)'],
        ].map(([v,l,c]) => (
          <div key={l} className="stat-tile" style={{ borderTop:`2px solid ${c}` }}>
            <div className="stat-tile-value" style={{ color:c }}>{v}</div>
            <div className="stat-tile-label">{l}</div>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="filters-row a-fadeup" style={{ animationDelay:'.08s' }}>
        <div className="filter-search">
          <Icon name="search" size={15} />
          <input className="input" type="search" aria-label="Search backlog items" placeholder="Search items..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input" aria-label="Filter by type" style={{ width:140, flexShrink:0 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          <option value="story">Story</option>
          <option value="bug">Bug</option>
          <option value="task">Task</option>
          <option value="epic">Epic</option>
        </select>
        <select className="input" aria-label="Filter by priority" style={{ width:145, flexShrink:0 }} value={filterPri} onChange={e => setFilterPri(e.target.value)}>
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        {(search || filterType || filterPri) && (
          <button className="btn-ghost" onClick={() => { setSearch(''); setFilterType(''); setFilterPri('') }} aria-label="Clear filters">
            <Icon name="close" size={13} /> Clear
          </button>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════
          SPRINTS SECTION
      ══════════════════════════════════════════════════════════ */}
      {sprints.length > 0 && (
        <section style={{ marginBottom:34 }}>
          <div className="section-label" style={{ marginBottom:14 }}>{`Sprints (${sprints.length})`}</div>

          {/* Sprint cards grid */}
          <div className="sprints-grid" style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:14, marginBottom:20 }}>
            {sprints.map(sprint => (
              <SprintCard
                key={sprint.id}
                sprint={sprint}
                items={itemsForSprint(sprint.id)}
                onRefresh={load}
                onSelectSprint={(id) => setSelectedSprint(prev => prev === id ? null : id)}
                selected={selectedSprint === sprint.id}
                canManage={canManageResource(sprint)}
              />
            ))}
          </div>

          {/* Sprint items table (shown when a sprint is selected) */}
          {selectedSprint && (() => {
            const sprint = sprints.find(s => s.id === selectedSprint)
            const sprintItems = applyFilters(itemsForSprint(selectedSprint))
            return (
              <div className={`a-fadeup ${dropTarget === `sprint-${selectedSprint}` ? 'col-dragover' : ''}`}
                onDragOver={e => { e.preventDefault(); setDropTarget(`sprint-${selectedSprint}`) }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={e => handleDrop(e, selectedSprint)}
                style={{
                  border: `1px solid ${dropTarget === `sprint-${selectedSprint}` ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius:14, overflow:'hidden', background:'var(--surface)',
                  transition:'border-color .15s',
                }}>
                {/* Sprint table header */}
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'13px 16px', background:'var(--surface-elev)', borderBottom:'1px solid var(--border)', gap:10, flexWrap:'wrap' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <span style={{ fontSize:14, fontWeight:600 }}>{sprint?.name}</span>
                    <span className="badge" style={{ background:'var(--surface-input)',color:'var(--text-2)',border:'var(--border)' }}>
                      {`${sprintItems.length} items`}
                    </span>
                  </div>
                  {canManageResource(sprint) && (
                    <button className="btn-ghost" style={{ fontSize:12, padding:'6px 12px' }}
                      onClick={() => { setEditItem(null); setDefaultSprintId(selectedSprint); setShowItemForm(true) }}>
                      <Icon name="plus" size={13} /> Add to Sprint
                    </button>
                  )}
                </div>

                {/* Column labels */}
                <div className="backlog-head">
                  <span/><span>Type</span><span>Title</span>
                  <span style={{ textAlign:'center' }}>Pts</span>
                  <span>Pri</span><span className="col-hide-mobile">Sprint</span><span className="col-hide-mobile"/>
                </div>

                {sprintItems.length === 0 ? (
                  <div style={{ textAlign:'center', padding:'32px', color:'var(--text-3)', fontSize:13 }}>
                    No items in this sprint yet. Drag from backlog or click "Add to Sprint".
                  </div>
                ) : sprintItems.map(item => (
                  <BacklogItemRow
                    key={item.id}
                    item={item}
                    sprints={sprints}
                    onRefresh={load}
                    onEdit={(it) => { setEditItem(it); setShowItemForm(true) }}
                    isDragging={dragItem?.id === item.id}
                    onDragStart={() => setDragItem(item)}
                    onDragEnd={() => { setDragItem(null); setDropTarget(null) }}
                    canManage={canManageResource(item)}
                  />
                ))}
              </div>
            )
          })()}
        </section>
      )}

      {/* ══════════════════════════════════════════════════════════
          PURE BACKLOG SECTION
      ══════════════════════════════════════════════════════════ */}
      <section>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, gap:10 }}>
          <div className="section-label">{`Backlog (${applyFilters(pureBacklogItems).length} items)`}</div>
          {canManageAnyBacklog && (
            <button className="btn-ghost" style={{ fontSize:12, padding:'6px 12px' }}
              onClick={() => { setEditItem(null); setDefaultSprintId(null); setShowItemForm(true) }}>
              <Icon name="plus" size={13} /> Add Item
            </button>
          )}
        </div>

        {/* Drop zone for backlog */}
        <div
          onDragOver={e => { e.preventDefault(); setDropTarget('backlog') }}
          onDragLeave={() => setDropTarget(null)}
          onDrop={e => handleDrop(e, 'backlog')}
          className={dropTarget === 'backlog' ? 'col-dragover' : 'list-panel'}
          style={{ minHeight:120, transition:'border-color .15s,background-color .15s' }}>

          {/* Column labels */}
          <div className="backlog-head">
            <span/><span>Type</span><span>Title</span>
            <span style={{ textAlign:'center' }}>Pts</span>
            <span>Pri</span><span className="col-hide-mobile">Sprint</span><span className="col-hide-mobile"/>
          </div>

          {applyFilters(pureBacklogItems).length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Icon name="backlog" size={24} /></div>
              <p className="empty-title">{search || filterType || filterPri ? 'No matching items' : 'Your backlog is empty'}</p>
              <p className="empty-desc">{search || filterType || filterPri ? 'Try adjusting your filters.' : 'Add items to plan upcoming work.'}</p>
              {!search && !filterType && !filterPri && canManageAnyBacklog && (
                <button className="btn-primary" onClick={() => { setEditItem(null); setDefaultSprintId(null); setShowItemForm(true) }}>
                  <Icon name="plus" size={14} /> Create First Item
                </button>
              )}
            </div>
          ) : applyFilters(pureBacklogItems).map(item => (
            <BacklogItemRow
              key={item.id}
              item={item}
              sprints={sprints}
              onRefresh={load}
              onEdit={(it) => { setEditItem(it); setShowItemForm(true) }}
              isDragging={dragItem?.id === item.id}
              onDragStart={() => setDragItem(item)}
              onDragEnd={() => { setDragItem(null); setDropTarget(null) }}
              canManage={canManageResource(item)}
            />
          ))}
        </div>
      </section>

      {/* ── Modals ── */}
      <Modal open={showSprintForm} onClose={() => setShowSprintForm(false)} title={editSprint ? 'Edit Sprint' : 'New Sprint'}>
        <SprintForm
          sprint={editSprint}
          teams={ownedTeams}
          toast={toast}
          onClose={() => setShowSprintForm(false)}
          onSave={() => { setShowSprintForm(false); load() }}
        />
      </Modal>

      <Modal open={showItemForm} onClose={() => setShowItemForm(false)} title={editItem ? 'Edit Item' : 'New Backlog Item'} width={560}>
        <ItemForm
          item={editItem ? editItem : (defaultSprintId ? { sprint_id: defaultSprintId } : null)}
          sprints={sprints}
          teams={ownedTeams}
          toast={toast}
          onClose={() => setShowItemForm(false)}
          onSave={() => { setShowItemForm(false); load() }}
        />
      </Modal>
    </div>
  )
}
