import { useState, useEffect } from 'react'
import { getApiKeys, callTool } from '../api'
import { useToast } from '../components/Toast'

const TOOLS_LIST = [
  'get_incidents','get_incident','search_incidents','create_incident',
  'update_incident','add_work_note','get_stats','get_change_requests',
  'get_cmdb_items','get_kb_articles','get_user','run_snow_query',
]

export default function ApiKeys() {
  const [keys,    setKeys]    = useState([])
  const [testing, setTesting] = useState(null)
  const [result,  setResult]  = useState({})
  const toast = useToast()

  useEffect(() => {
    getApiKeys().then(r=>setKeys(r.data||[])).catch(()=>{})
  }, [])

  const testKey = async (key, tool) => {
    setTesting(`${key}-${tool}`)
    try {
      const r = await callTool(key, tool, {})
      setResult(prev=>({...prev, [`${key}-${tool}`]: { ok:true, ms:r.data.latency_ms, rows:r.data.result_count }}))
      toast.success(`${key} → ${tool}: ✓`)
    } catch(e) {
      const msg = e.response?.data?.detail||'Error'
      setResult(prev=>({...prev, [`${key}-${tool}`]: { ok:false, msg }}))
      if (msg.includes('cannot access')) toast.warning(`RBAC blocked: ${msg}`)
      else toast.error(`${key} → ${tool}: ✗`)
    }
    setTesting(null)
  }

  const TIER_COLORS = { admin:'var(--p4)', ops:'var(--primary)', reader:'var(--muted)' }

  return (
    <div>
      <h1 className="page-title">API Keys & RBAC</h1>
      <p className="page-sub">Tool-level access control — 3 tiers, 12 tools</p>

      <div style={{ display:'grid', gap:'1.25rem' }}>
        {keys.map((k,i)=>(
          <div key={k.key} className="glass" style={{ animation:`slideUp 0.4s ease ${i*100}ms both` }}>
            <div style={{ display:'flex', alignItems:'center', gap:'1rem', marginBottom:'1.25rem' }}>
              <div style={{
                width:44, height:44, borderRadius:10, flexShrink:0,
                background:`${TIER_COLORS[k.tier]}15`,
                border:`1px solid ${TIER_COLORS[k.tier]}40`,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:'1.25rem',
              }}>
                {k.tier==='admin'?'👑':k.tier==='ops'?'⚙️':'👁'}
              </div>
              <div>
                <div style={{ fontWeight:700, marginBottom:'0.2rem' }}>{k.name}</div>
                <div style={{ display:'flex', gap:'0.5rem', alignItems:'center' }}>
                  <code style={{
                    background:'rgba(14,165,233,0.08)', border:'1px solid var(--border)',
                    padding:'0.15rem 0.5rem', borderRadius:5,
                    fontFamily:'var(--mono)', fontSize:'0.78rem', color:'var(--primary)',
                  }}>{k.key}</code>
                  <span style={{
                    padding:'0.2rem 0.6rem', borderRadius:99,
                    background:`${TIER_COLORS[k.tier]}15`,
                    border:`1px solid ${TIER_COLORS[k.tier]}40`,
                    fontSize:'0.68rem', fontWeight:700, color:TIER_COLORS[k.tier],
                  }}>{k.tier.toUpperCase()}</span>
                </div>
              </div>
            </div>

            <div style={{ marginBottom:'0.875rem' }}>
              <div style={{ fontSize:'0.68rem', color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:'0.5rem' }}>
                Tool Access ({k.tools.includes('*')?'ALL':k.tools.length} tools)
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem' }}>
                {TOOLS_LIST.map(t=>{
                  const allowed = k.tools.includes('*')||k.tools.includes(t)
                  return (
                    <span key={t} style={{
                      padding:'0.18rem 0.55rem', borderRadius:5, fontFamily:'var(--mono)', fontSize:'0.68rem', fontWeight:600,
                      background: allowed?'rgba(34,197,94,0.1)':'rgba(239,68,68,0.08)',
                      border:`1px solid ${allowed?'rgba(34,197,94,0.3)':'rgba(239,68,68,0.2)'}`,
                      color: allowed?'var(--p4)':'rgba(239,68,68,0.5)',
                    }}>{allowed?'✓':'-'} {t}</span>
                  )
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize:'0.68rem', color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:'0.5rem' }}>
                Test RBAC
              </div>
              <div style={{ display:'flex', gap:'0.4rem', flexWrap:'wrap' }}>
                {['get_incidents','create_incident','update_incident','run_snow_query'].map(tool=>{
                  const testKey_ = `${k.key}-${tool}`
                  const res = result[testKey_]
                  return (
                    <button key={tool} className="btn btn-ghost"
                      style={{ fontSize:'0.72rem', padding:'0.35rem 0.7rem', fontFamily:'var(--mono)',
                        borderColor: res?.ok===true?'rgba(34,197,94,0.4)':res?.ok===false?'rgba(239,68,68,0.4)':'var(--border)',
                        color: res?.ok===true?'var(--p4)':res?.ok===false?'var(--p1)':'var(--muted)',
                      }}
                      onClick={()=>testKey(k.key, tool)}
                      disabled={testing===testKey_}>
                      {testing===testKey_ ? <span className="spinner" style={{ width:10, height:10 }} /> :
                        res?.ok===true ? `✓ ${res.ms?.toFixed(0)}ms` :
                        res?.ok===false ? '✗ 403' : tool}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}