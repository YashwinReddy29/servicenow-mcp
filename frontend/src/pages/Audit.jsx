import { useState, useEffect, useRef } from 'react'
import { getAudit } from '../api'

export default function Audit() {
  const [logs,    setLogs]    = useState([])
  const [live,    setLive]    = useState(true)
  const [filter,  setFilter]  = useState('')
  const [loading, setLoading] = useState(true)
  const prevLen = useRef(0)

  const load = async () => {
    try {
      const r = await getAudit(100)
      setLogs(r.data || [])
      setLoading(false)
    } catch {}
  }

  useEffect(() => {
    load()
    const t = setInterval(() => { if (live) load() }, 10000)
    return () => clearInterval(t)
  }, [live])

  const displayed = filter
    ? logs.filter(l => l.tool?.includes(filter) || l.client?.includes(filter))
    : logs

  const toolCounts = logs.reduce((acc, l) => {
    acc[l.tool] = (acc[l.tool]||0) + 1; return acc
  }, {})

  const topTools = Object.entries(toolCounts).sort((a,b)=>b[1]-a[1]).slice(0,6)

  return (
    <div>
      <h1 className="page-title">Audit Stream</h1>
      <p className="page-sub">Every MCP tool call logged with client, latency, and result count</p>

      {/* Stats row */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'1rem', marginBottom:'1.5rem' }}>
        {[
          { label:'Total Calls',   value: logs.length,                              color:'var(--primary)' },
          { label:'Successful',    value: logs.filter(l=>l.success).length,          color:'var(--p4)' },
          { label:'Failed',        value: logs.filter(l=>!l.success).length,         color:'var(--p1)' },
          { label:'Avg Latency',   value: logs.length ? `${(logs.reduce((a,l)=>a+(l.latency_ms||0),0)/logs.length).toFixed(0)}ms` : '—', color:'var(--p3)' },
        ].map((s,i)=>(
          <div key={i} className="glass" style={{ animation:`slideUp 0.4s ease ${i*80}ms both` }}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ fontSize:'1.5rem', color:s.color, fontFamily:'var(--mono)' }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Top tools */}
      {topTools.length > 0 && (
        <div className="glass-flat" style={{ marginBottom:'1.25rem' }}>
          <div className="section-title" style={{ marginBottom:'0.875rem' }}>🔥 Most Called Tools</div>
          <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
            {topTools.map(([tool, count])=>(
              <div key={tool} style={{
                padding:'0.4rem 0.875rem',
                background:`rgba(14,165,233,0.08)`,
                border:'1px solid var(--border)',
                borderRadius:8, fontSize:'0.78rem',
                display:'flex', gap:'0.5rem', alignItems:'center',
              }}>
                <span className="mono" style={{ color:'var(--primary)' }}>{tool}</span>
                <span style={{
                  background:'var(--primary)', color:'#fff',
                  padding:'0.1rem 0.45rem', borderRadius:99,
                  fontSize:'0.65rem', fontWeight:700,
                }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log stream */}
      <div className="glass-flat">
        <div className="section-header">
          <div className="section-title">
            📋 Tool Call Log
            {live && <span className="live-dot" style={{ marginLeft:6 }} />}
          </div>
          <div style={{ display:'flex', gap:'0.5rem', alignItems:'center' }}>
            <input className="input" style={{ width:180 }} placeholder="Filter by tool or client..."
              value={filter} onChange={e=>setFilter(e.target.value)} />
            <button className={`btn ${live?'btn-primary':'btn-ghost'}`}
              style={{ fontSize:'0.78rem' }} onClick={()=>setLive(l=>!l)}>
              {live ? '⏸ Pause' : '▶ Live'}
            </button>
            <button className="btn btn-ghost" style={{ fontSize:'0.78rem' }} onClick={load}>↻</button>
          </div>
        </div>

        {loading ? (
          <div style={{ padding:'2rem', textAlign:'center', color:'var(--muted)' }}>Loading audit log...</div>
        ) : displayed.length === 0 ? (
          <div style={{ padding:'2rem', textAlign:'center', color:'var(--muted)' }}>
            No tool calls logged yet. Use the Console or Incidents page to generate activity.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Client</th><th>Tool</th><th>Params</th><th>Results</th><th>Latency</th><th>Status</th></tr></thead>
              <tbody>
                {[...displayed].reverse().map((log,i)=>(
                  <tr key={i} style={{ animation:`slideUp 0.25s ease ${Math.min(i,10)*15}ms both` }}>
                    <td><span style={{ fontSize:'0.75rem', color:'var(--cyan)', fontFamily:'var(--mono)' }}>{log.client}</span></td>
                    <td><span className="tag">{log.tool}</span></td>
                    <td style={{ fontSize:'0.7rem', color:'var(--muted)', maxWidth:200, fontFamily:'var(--mono)' }}>
                      {JSON.stringify(log.params||{}).slice(0,60)}
                    </td>
                    <td><span className="mono" style={{ fontSize:'0.8rem' }}>{log.rows}</span></td>
                    <td><span className="mono" style={{ fontSize:'0.78rem', color:'var(--p3)' }}>{log.latency_ms?.toFixed(0)}ms</span></td>
                    <td>{log.success
                      ? <span style={{ color:'var(--p4)', fontSize:'0.75rem' }}>✓ OK</span>
                      : <span style={{ color:'var(--p1)', fontSize:'0.75rem' }}>✗ ERR</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}