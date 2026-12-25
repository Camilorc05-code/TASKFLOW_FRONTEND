import Icon from '../ui/Icon'

const ICONS = { total:'layers', progress:'bolt', done:'check', high:'alert' }
const TONES = {
  Total:          { tint:'var(--accent-soft)', border:'var(--accent-border)' },
  'In Progress':  { tint:'var(--accent-soft)', border:'var(--accent-border)' },
  Done:           { tint:'var(--green-soft)',  border:'var(--green-border)' },
  'High Priority':{ tint:'var(--red-soft)',    border:'var(--red-border)' },
}

export default function StatCard({ label, value, color, icon, sub, delay = 0 }) {
  const iconName = ICONS[label === 'Total' ? 'total'
    : label === 'In Progress' ? 'progress'
    : label === 'Done' ? 'done'
    : label === 'High Priority' ? 'high' : 'spark']
  const tone = TONES[label] || { tint:'var(--surface-raised)', border:'var(--border-2)' }

  return (
    <div className="stat-card a-fadeup" style={{
      animationDelay:`${delay}s`,
      '--stat-color':color, '--stat-tint':tone.tint, '--stat-border':tone.border,
    }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12 }}>
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:11.5, color:'var(--text-2)', marginBottom:9, fontWeight:600, letterSpacing:'.02em' }}>{label}</div>
          <div style={{ fontSize:30, fontWeight:600, letterSpacing:'-.035em', lineHeight:1.05, color:'var(--text)' }}>{value}</div>
        </div>
        <div className="stat-icon">
          <Icon name={icon || iconName} size={16} />
        </div>
      </div>
      {sub && (
        <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:11.5, color:'var(--text-3)', marginTop:12, paddingTop:10, borderTop:'1px solid var(--border-subtle)' }}>
          <span className="badge-dot" style={{ background:color, opacity:.8 }} />
          {sub}
        </div>
      )}
    </div>
  )
}
