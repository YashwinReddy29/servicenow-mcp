import { useState } from 'react'
import { callTool } from '../api'
import { useToast } from '../components/Toast'
import { SkeletonTable } from '../components/Skeleton'

const API_KEY = 'snow-admin-key'

export default function Changes() {
  const [changes,  setChanges]  = useState([])
  const [cmdb,     setCmdb]     = useState([])
  const [kb,       setKb]       = useState([])
  const [loading,  setLoading]  = useState({ changes:false, cmdb:false, kb:false })
  const [kbQuery,  setKbQuery]  = useState('password reset')
  const [cmdbName, setCmdbName] = useState('')
  const toast = useToast()

  const load = async (type) => {
    setLoading(l=>({...l,[type]:true}))
    try {
      if (type==='changes') {
        const r = await callTool(API_KEY,'get_change_requests',{ limit:20 })
        setChanges(r.data.result||[])
        toast.info(`Loaded ${r.data.result_count} change requests`)
      } else if (type==='cmdb') {
        const r = await callTool(API_KEY,'get_cmdb_items',{ limit:20, name_contains: cmdbName||undefined })
        setCmdb(r.data.result||[])
        toast.info(`Loaded ${r.data.result_count} CI records`)
      } else {
        const r = await callTool(API_KEY,'get_kb_articles',{ keyword:kbQuery, limit:8 })
        setKb(r.data.result||[])
        toast.info(`Found ${r.data.result_count} articles`)
      }
    } catch { toast.error(`Failed to load ${type}`) }
    setLoading(l=>({...l,[type]:false}))
  }

  const STATE_MAP = {
    '-5':'New','-4':'Assess','-3':'Authorize','-2':'Scheduled',
    '0':'Implement','3':'Review','4':'Closed'
  }
  const RISK_MAP  = { '1':'High','2':'Moderate','3':'Low','4':'None' }

  return (
    <div>
      <h1 className="page-title">Changes & CMDB</h1>
      <p className="page-sub">Change requests, configuration items, and knowledge base</p>

      <div style={{ display:'grid', gap:'1.5rem' }}>
        {/* Change Requests */}
        <div className="glass-flat">
          <div className="section-header">
            <div className="section-title">🔄 Change Requests</div>
            <button className="btn btn-primary" style={{ fontSize:'0.8rem' }}
              onClick={()=>load('changes')} disabled={loading.changes}>
              {loading.changes ? <><span className="spinner" /> Loading...</> : 'Fetch Changes'}
            </button>
          </div>
          {loading.changes ? <SkeletonTable rows={5} /> : changes.length===0 ? (
            <div style={{ textAlign:'center', padding:'2rem', color:'var(--muted)' }}>
              Click "Fetch Changes" to load change requests from ServiceNow
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Number</th><th>Description</th><th>Type</th><th>Risk</th><th>State</th><th>Start Date</th></tr></thead>
                <tbody>
                  {changes.map((c,i)=>(
                    <tr key={c.sys_id||i} style={{ animation:`slideUp 0.3s ease ${i*20}ms both` }}>
                      <td><span className="mono" style={{ color:'var(--primary)', fontSize:'0.8rem' }}>{c.number}</span></td>
                      <td style={{ fontSize:'0.78rem', maxWidth:280 }}>{c.short_description}</td>
                      <td><span className="tag">{c.type||'—'}</span></td>
                      <td style={{ fontSize:'0.78rem', color: c.risk==='1'?'var(--p1)':c.risk==='2'?'var(--p2)':'var(--p4)' }}>
                        {RISK_MAP[c.risk]||c.risk||'—'}
                      </td>
                      <td style={{ fontSize:'0.75rem', color:'var(--muted)' }}>{STATE_MAP[c.state]||c.state||'—'}</td>
                      <td style={{ fontSize:'0.72rem', color:'var(--muted)', fontFamily:'var(--mono)' }}>{c.start_date||'—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* CMDB */}
        <div className="glass-flat">
          <div className="section-header">
            <div className="section-title">🖥 CMDB Configuration Items</div>
            <div style={{ display:'flex', gap:'0.5rem', alignItems:'center' }}>
              <input className="input" style={{ width:180 }} placeholder="Filter by name..."
                value={cmdbName} onChange={e=>setCmdbName(e.target.value)} />
              <button className="btn btn-primary" style={{ fontSize:'0.8rem' }}
                onClick={()=>load('cmdb')} disabled={loading.cmdb}>
                {loading.cmdb ? <><span className="spinner" /> Loading...</> : 'Fetch CIs'}
              </button>
            </div>
          </div>
          {loading.cmdb ? <SkeletonTable rows={5} /> : cmdb.length===0 ? (
            <div style={{ textAlign:'center', padding:'2rem', color:'var(--muted)' }}>
              Click "Fetch CIs" to query the CMDB
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Class</th><th>Status</th><th>Environment</th></tr></thead>
                <tbody>
                  {cmdb.map((ci,i)=>(
                    <tr key={ci.sys_id||i} style={{ animation:`slideUp 0.3s ease ${i*20}ms both` }}>
                      <td style={{ fontWeight:600, fontSize:'0.8rem', color:'var(--cyan)' }}>{ci.name}</td>
                      <td><span className="tag">{ci.sys_class_name}</span></td>
                      <td style={{ fontSize:'0.78rem', color:'var(--p4)' }}>
                        {ci.operational_status==='1'?'Operational':ci.operational_status||'—'}
                      </td>
                      <td style={{ fontSize:'0.75rem', color:'var(--muted)' }}>{ci.environment||'—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Knowledge Base */}
        <div className="glass-flat">
          <div className="section-header">
            <div className="section-title">📖 Knowledge Base</div>
            <div style={{ display:'flex', gap:'0.5rem', alignItems:'center' }}>
              <input className="input" style={{ width:220 }} placeholder="Search articles..."
                value={kbQuery} onChange={e=>setKbQuery(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&load('kb')} />
              <button className="btn btn-primary" style={{ fontSize:'0.8rem' }}
                onClick={()=>load('kb')} disabled={loading.kb}>
                {loading.kb ? <><span className="spinner" /> Searching...</> : 'Search'}
              </button>
            </div>
          </div>
          {loading.kb ? <SkeletonTable rows={4} /> : kb.length===0 ? (
            <div style={{ textAlign:'center', padding:'2rem', color:'var(--muted)' }}>
              Search the ServiceNow knowledge base above
            </div>
          ) : (
            <div style={{ display:'grid', gap:'0.75rem' }}>
              {kb.map((art,i)=>(
                <div key={art.sys_id||i} className="glass"
                  style={{ animation:`slideUp 0.3s ease ${i*60}ms both` }}>
                  <div style={{ fontWeight:700, marginBottom:'0.375rem', color:'var(--cyan)' }}>
                    {art.number} — {art.short_description}
                  </div>
                  <div style={{ fontSize:'0.78rem', color:'var(--muted)', lineHeight:1.6 }}>
                    {(art.text||'').replace(/<[^>]+>/g,'').slice(0,200)}...
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}