import { useEffect, useState, useRef } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts'
import StatCard from '../components/StatCard'
import { SkeletonStats, SkeletonTable } from '../components/Skeleton'
import { callTool, getAudit } from '../api'

const COLORS  = ['#ef4444','#f97316','#eab308','#22c55e']
const PRI_MAP = { '1':'P1','2':'P2','3':'P3','4':'P4','5':'P5' }
const API_KEY = 'snow-admin-key'
const REFRESH = 30

export default function LiveOps() {
  const [stats,     setStats]     = useState(null)
  const [incidents, setIncidents] = useState([])
  const [audit,     setAudit]     = useState([])
  const [loading,   setLoading]   = useState(true)
  const [countdown, setCountdown] = useState(REFRESH)
  const [prevIds,   setPrevIds]   = useState(new Set())
  const timerRef = useRef(null)

  const load = async () => {
    try {
      const [sRes, iRes, aRes] = await Promise.all([
        callTool(API_KEY, 'get_stats',     {}),
        callTool(API_KEY, 'get_incidents', { limit: 15 }),
        getAudit(20),
      ])
      setStats(sRes.data.result)
      const newIncs = iRes.data.result || []
      const newIds  = new Set(newIncs.map(i => i.sys_id))
      setPrevIds(newIds)
      setIncidents(newIncs.map(i => ({ ...i, isNew: !prevIds.has(i.sys_id) })))
      setAudit(aRes.data || [])
      setLoading(false)
    } catch { setLoading(false) }
  }

  useEffect(() => {
    load()
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { load(); return REFRESH }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  const pieData = stats ? [
    { name:'P1', value: parseInt(stats.p1_active)||0 },
    { name:'P2', value: parseInt(stats.p2_active)||0 },
    { name:'P3', value: parseInt(stats.p3_active)||0 },
    { name:'P4', value: parseInt(stats.p4_active)||0 },
  ] : []
  const total = pieData.reduce((a,b)=>a+b.value, 0)

  const auditChart = [...audit].reverse().slice(0,12).map((a,i)=>({
    name: `#${i+1}`, latency: a.latency_ms||0
  }))

  const priorityBadge = (p) => {
    const cls = { '1':'badge-p1','2':'badge-p2','3':'badge-p3','4':'badge-p4' }
    return <span className={`badge ${cls[p]||'badge-p4'}`}>● {PRI_MAP[p]||p}</span>
  }

  return (
    <div>
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'1.75rem' }}>
        <div>
          <h1 className="page-title">Live Operations</h1>
          <p className="page-sub">
            <span className="live-dot" />
            Real-time ServiceNow feed — auto-refreshes every {REFRESH}s
          </p>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ fontFamily:'var(--mono)', fontSize:'0.72rem', color:'var(--muted)',
            background:'var(--surface)', padding:'0.5rem 0.875rem',
            borderRadius:8, border:'1px solid var(--border)', marginBottom:'0.4rem' }}>
            {new Date().toLocaleString()}
          </div>
          <div style={{ fontSize:'0.68rem', color:'var(--muted)' }}>
            Next refresh in <span style={{ color:'var(--primary)', fontFamily:'var(--mono)', fontWeight:700 }}>{countdown}s</span>
          </div>
          <div className="countdown-bar">
            <div className="countdown-fill" style={{ width:`${(countdown/REFRESH)*100}%` }} />
          </div>
        </div>
      </div>

      {loading ? <SkeletonStats /> : stats && (
        <div className="stat-grid">
          <StatCard label="Total Active"   value={stats.total_active||0} color="var(--primary)" variant="blue"   delay={0}   delta="incidents open" />
          <StatCard label="P1 Critical"    value={stats.p1_active||0}    color="var(--p1)"     variant="red"    delay={80}  delta="immediate action" />
          <StatCard label="P2 High"        value={stats.p2_active||0}    color="var(--p2)"     variant="yellow" delay={160} delta="urgent attention" />
          <StatCard label="P3 Moderate"    value={stats.p3_active||0}    color="var(--p3)"     variant="yellow" delay={240} delta="scheduled fix" />
          <StatCard label="P4 Low"         value={stats.p4_active||0}    color="var(--p4)"     variant="green"  delay={320} delta="low priority" />
        </div>
      )}

      <div className="grid-2" style={{ marginBottom:'1.5rem' }}>
        <div className="glass">
          <div className="section-header">
            <div className="section-title">🎯 Priority Distribution</div>
            <span style={{ fontFamily:'var(--mono)', fontSize:'0.7rem', color:'var(--muted)' }}>{total} active</span>
          </div>
          {loading ? <div className="skeleton skeleton-card" /> : (
            <>
              <div style={{ position:'relative' }}>
                <ResponsiveContainer width="100%" height={210}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={52} outerRadius={90}
                      paddingAngle={3} dataKey="value">
                      {pieData.map((_,i) => (
                        <Cell key={i} fill={COLORS[i]} style={{ filter:`drop-shadow(0 0 8px ${COLORS[i]})` }} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:10, color:'var(--text)', fontSize:'0.8rem' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', textAlign:'center', pointerEvents:'none' }}>
                  <div style={{ fontFamily:'var(--mono)', fontWeight:800, fontSize:'1.5rem', color:'var(--primary)' }}>{total}</div>
                  <div style={{ fontSize:'0.58rem', color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.1em' }}>active</div>
                </div>
              </div>
              <div style={{ display:'flex', justifyContent:'center', gap:'1rem', flexWrap:'wrap', marginTop:'0.25rem' }}>
                {['P1 Critical','P2 High','P3 Moderate','P4 Low'].map((l,i)=>(
                  <div key={l} style={{ display:'flex', alignItems:'center', gap:'0.35rem', fontSize:'0.7rem', color:'var(--muted)' }}>
                    <span style={{ width:8, height:8, borderRadius:'50%', background:COLORS[i], boxShadow:`0 0 6px ${COLORS[i]}`, display:'inline-block' }} />
                    {l}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="glass">
          <div className="section-header">
            <div className="section-title">⚡ Tool Call Latency</div>
            <span style={{ fontFamily:'var(--mono)', fontSize:'0.7rem', color:'var(--muted)' }}>last 12 calls</span>
          </div>
          {loading ? <div className="skeleton skeleton-card" /> : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={auditChart} margin={{ top:5, right:5, bottom:5, left:-15 }}>
                <defs>
                  <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="var(--primary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.07)" />
                <XAxis dataKey="name" stroke="var(--muted)" tick={{ fontSize:10, fontFamily:'var(--mono)' }} />
                <YAxis stroke="var(--muted)" tick={{ fontSize:10, fontFamily:'var(--mono)' }} unit="ms" />
                <Tooltip contentStyle={{ background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:10, color:'var(--text)', fontSize:'0.8rem' }}
                  formatter={v=>[`${v.toFixed(1)}ms`,'Latency']} />
                <Area type="monotone" dataKey="latency" stroke="var(--primary)" strokeWidth={2}
                  fill="url(#lg)" style={{ filter:'drop-shadow(0 0 4px var(--primary))' }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="glass-flat">
        <div className="section-header">
          <div className="section-title">
            📡 Live Incident Feed
            <span className="live-dot" style={{ marginLeft:6 }} />
          </div>
          <div style={{ display:'flex', gap:'0.5rem', alignItems:'center' }}>
            <span style={{ fontSize:'0.7rem', color:'var(--muted)' }}>last 15 from SNOW</span>
            <button className="btn btn-ghost" style={{ padding:'0.3rem 0.7rem', fontSize:'0.75rem' }} onClick={load}>↻ Refresh</button>
          </div>
        </div>
        {loading ? <SkeletonTable rows={7} /> : incidents.length===0 ? (
          <div style={{ textAlign:'center', padding:'3rem', color:'var(--muted)' }}>
            <div style={{ fontSize:'2.5rem', marginBottom:'0.75rem', animation:'float 3s ease-in-out infinite' }}>📭</div>
            No incidents found
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Number</th><th>Description</th><th>Priority</th><th>Category</th><th>State</th><th>Updated</th></tr></thead>
              <tbody>
                {incidents.map((inc,i) => (
                  <tr key={inc.sys_id} style={{ animation:`slideUp 0.3s ease ${i*20}ms both` }}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                        <span className="mono" style={{ fontSize:'0.8rem', color:'var(--primary)', cursor:'pointer' }}
                          onClick={()=>navigator.clipboard.writeText(inc.number||'')}
                          title="Click to copy">
                          {inc.number}
                        </span>
                        {inc.isNew && <span className="new-badge">NEW</span>}
                      </div>
                    </td>
                    <td style={{ fontSize:'0.8rem', maxWidth:320 }}>{inc.short_description}</td>
                    <td>{priorityBadge(inc.priority)}</td>
                    <td><span className="tag">{inc.category||'—'}</span></td>
                    <td style={{ fontSize:'0.78rem', color:'var(--muted)' }}>
                      {{ '1':'New','2':'In Progress','3':'On Hold','6':'Resolved','7':'Closed' }[inc.state]||inc.state}
                    </td>
                    <td style={{ fontSize:'0.72rem', color:'var(--muted)', fontFamily:'var(--mono)' }}>
                      {inc.sys_updated_on?.slice(0,16)||'—'}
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