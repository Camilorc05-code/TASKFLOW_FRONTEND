import Icon from '../ui/Icon'

const ICONS = { total:'layers', progress:'bolt', done:'check', high:'alert' }

export default function StatCard({ label, value, color, icon, sub, delay = 0 }) {
  const iconName = ICONS[label === 'Total' ? 'total'
    : label === 'In Progress' ? 'progress'
    : label === 'Done' ? 'done'
    : label === 'High Priority' ? 'high' : 'spark']
  return (
    <div className="card a-fadeup" style={{ cursor:'default', animationDelay:`${delay}s`, padding:'16px 18px' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12 }}>
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:12, color:'var(--text-2)', marginBottom:8, fontWeight:500 }}>{label}</div>
          <div style={{ fontSize:28, fontWeight:600, letterSpacing:'-.03em', lineHeight:1.1, color:'var(--text)' }}>{value}</div>
          {sub && <div style={{ fontSize:12, color:'var(--text-2)', marginTop:6 }}>{sub}</div>}
        </div>
        <div style={{
          width:32,height:32,borderRadius:8,
          background:'var(--surface-elev)',border:'1px solid var(--border)',
          display:'flex',alignItems:'center',justifyContent:'center',color,
        }}>
          <Icon name={iconName} size={16} />
        </div>
      </div>
    </div>
  )
}
