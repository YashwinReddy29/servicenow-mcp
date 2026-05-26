import { useState, useEffect } from 'react'
import { callTool, triageIncident } from '../api'
import { useToast } from '../components/Toast'
import { SkeletonTable } from '../components/Skeleton'

const API_KEY  = 'snow-admin-key'
const PRI_LABEL = { 1:'P1 Critical', 2:'P2 High', 3:'P3 Moderate', 4:'P4 Low' }
const PRI_CLS   = { '1':'badge-p1', '2':'badge-p2', '3':'badge-p3', '4':'badge-p4', '5':'badge-p4' }

export default function Incidents() {
  const [incidents,  setIncidents]  = useState([])
  const [loading,    setLoading]    = useState(true)
  const [triaging,   setTriaging]   = useState(false)
  const [progress,   setProgress]   = useState(0)
  const [current,    setCurrent]    = useState('')
  const [results,    setResults]    = useState([])
  const [filter,     setFilter]     = useState({ priority:'', category:'', limit:20 })
  const [creating,   setCreating]   = useState(false)
  const [newForm,    setNewForm]    = useState({ short_description:'', description:'', category:'inquiry', priority:3 })
  const toast = useToast()

  const load = async () => {
    setLoading(true)
    try {
      const params = { limit: filter.limit }
      if (filter.priority) params.priority = parseInt(filter.priority)
      if (filter.category) params.category  = filter.category
      const r = await callTool(API_KEY, 'get_incidents', params)
      setIncidents(r.data.result || [])
    } catch { toast.error('Failed to load incidents') }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const autoTriage = async () => {
    if (!incidents.length) return
    setTriaging(true); setProgress(0); setResults([])
    const res = []

    for (let i = 0; i < incidents.length; i++) {
      const inc = incidents[i]
      setCurrent(`${inc.number} — ${(inc.short_description||'').slice(0,50)}`)
      setProgress(Math.round((i / incidents.length) * 100))

      try {
        // Step 1: AI triage
        const tr = await triageIncident({
          short_description: inc.short_description || '',
          description:       inc.description || '',
          push_to_snow: false,
        })
        const t = tr.data

        // Step 2: Push to SNOW via MCP
        await callTool(API_KEY, 'update_incident', {
          sys_id:     inc.sys_id,
          priority:   t.predicted_priority,
          work_notes: `AI Triage Result:\nPriority: ${PRI_LABEL[t.predicted_priority]} (${(t.confidence*100).toFixed(1)}% confidence)\nCategory: ${t.predicted_category}\nAssign to: ${t.predicted_group}\n${t.runbook_title ? `Runbook: ${t.runbook_title}` : ''}`,
        })

        res.push({
          number:     inc.number,
          desc:       (inc.short_description||'').slice(0,45)+'...',
          was:        inc.priority,
          now:        String(t.predicted_priority),
          category:   t.predicted_category,
          group:      t.predicted_group,
          confidence: (t.confidence*100).toFixed(0),
          runbook:    t.runbook_title||'—',
          latency:    t.latency_ms?.toFixed(0),
        })
      } catch {}
    }

    setResults(res); setProgress(100); setCurrent(''); setTriaging(false)
    toast.success(`AI-triaged ${res.length} incidents and pushed to ServiceNow!`)
    load()
  }

  const createIncident = async () => {
    setCreating(true)
    try {
      const r = await callTool(API_KEY, 'create_incident', newForm)
      toast.success(`Created ${r.data.result?.number||'incident'}`)
      setNewForm({ short_description:'', description:'', category:'inquiry', priority:3 })
      load()
    } catch { toast.error('Create failed') }
    setCreating(false)
  }

  const badge = (p) => <span className={`badge ${PRI_CLS[p]||'badge-p4'}`}>● P{p}</span>

  return (
    <div>
      <h1 className="page-title">Incident Intelligence</h1>
      <p className="page-sub">Fetch from ServiceNow → AI triage → auto-push back in one click</p>

      {/* Filters + actions */}
      <div className="glass-flat" style={{ marginBottom:'1.25rem' }}>
        <div style={{ display:'flex', gap:'1rem', flexWrap:'wrap', alignItems:'flex-end' }}>
          <div>
            <label className="form-label">Priority</label>
            <select className="select" style={{ width:130 }} value={filter.priority}
              onChange={e=>setFilter(f=>({...f, priority:e.target.value}))}>
              <option value="">All</option>
              {[1,2,3,4].map(p=><option key={p} value={p}>P{p}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Category</label>
            <select className="select" style={{ width:140 }} value={filter.category}
              onChange={e=>setFilter(f=>({...f, category:e.target.value}))}>
              <option value="">All</option>
              {['network','software','hardware','database','inquiry','security'].map(c=>(
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Limit</label>
            <input type="number" className="input" style={{ width:80 }} min={5} max={100}
              value={filter.limit} onChange={e=>setFilter(f=>({...f, limit:Number(e.target.value)}))} />
          </div>
          <button className="btn btn-primary" onClick={load}>↻ Fetch</button>
          <button className="btn btn-violet" onClick={autoTriage}
            disabled={triaging || !incidents.length} style={{ marginLeft:'auto' }}>
            {triaging ? <><span className="spinner" /> Triaging + Pushing to SNOW...</> : '⚡ AI Triage All → Push to SNOW'}
          </button>
        </div>

        {triaging && (
          <div style={{ marginTop:'1.25rem' }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'0.4rem' }}>
              <span style={{ fontSize:'0.72rem', color:'var(--muted)', fontFamily:'var(--mono)' }}>{current}</span>
              <span style={{ fontSize:'0.72rem', color:'var(--primary)', fontFamily:'var(--mono)' }}>{progress}%</span>
            </div>
            <div className="progress-track"><div className="progress-fill" style={{ width:`${progress}%` }} /></div>
          </div>
        )}
      </div>

      {/* Triage results */}
      {results.length > 0 && (
        <div className="glass-flat" style={{ marginBottom:'1.25rem' }}>
          <div className="section-header">
            <div className="section-title">✅ Triage Results — Pushed to ServiceNow</div>
            <span style={{ fontSize:'0.7rem', color:'var(--muted)' }}>{results.length} incidents updated</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Number</th><th>Description</th><th>Was</th><th>Now (AI)</th><th>Category</th><th>Group</th><th>Confidence</th><th>Runbook</th></tr></thead>
              <tbody>
                {results.map((r,i)=>(
                  <tr key={i} style={{ animation:`slideUp 0.3s ease ${i*20}ms both` }}>
                    <td><span className="mono" style={{ color:'var(--primary)', fontSize:'0.8rem' }}>{r.number}</span></td>
                    <td style={{ fontSize:'0.78rem', maxWidth:200 }}>{r.desc}</td>
                    <td>{badge(r.was)}</td>
                    <td>{badge(r.now)}</td>
                    <td><span className="tag">{r.category}</span></td>
                    <td style={{ fontSize:'0.78rem' }}>{r.group}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:'0.4rem' }}>
                        <div className="progress-track" style={{ width:45 }}>
                          <div className="progress-fill" style={{ width:`${r.confidence}%` }} />
                        </div>
                        <span className="mono" style={{ fontSize:'0.7rem' }}>{r.confidence}%</span>
                      </div>
                    </td>
                    <td style={{ fontSize:'0.7rem', color:'var(--muted)', maxWidth:160 }}>{r.runbook}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ alignItems:'start' }}>
        {/* Incident list */}
        <div>
          <div className="glass-flat">
            <div className="section-header">
              <div className="section-title">🎫 Incidents from ServiceNow</div>
              <span style={{ fontSize:'0.7rem', color:'var(--muted)' }}>{incidents.length} loaded</span>
            </div>
            {loading ? <SkeletonTable rows={8} /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Number</th><th>Description</th><th>Priority</th><th>Category</th></tr></thead>
                  <tbody>
                    {incidents.map((inc,i)=>(
                      <tr key={inc.sys_id} style={{ animation:`slideUp 0.25s ease ${i*15}ms both` }}>
                        <td><span className="mono" style={{ color:'var(--primary)', fontSize:'0.8rem', cursor:'pointer' }}
                          onClick={()=>navigator.clipboard.writeText(inc.number||'')} title="Copy">{inc.number}</span></td>
                        <td style={{ fontSize:'0.78rem', maxWidth:200 }}>{(inc.short_description||'').slice(0,50)}</td>
                        <td>{badge(inc.priority)}</td>
                        <td><span className="tag">{inc.category||'—'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Create incident */}
        <div>
          <div className="glass">
            <div className="section-title" style={{ marginBottom:'1.25rem' }}>➕ Create Incident in ServiceNow</div>
            <div className="form-group">
              <label className="form-label">Short Description *</label>
              <input className="input" placeholder="Brief description..."
                value={newForm.short_description}
                onChange={e=>setNewForm(f=>({...f, short_description:e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="textarea" rows={3} placeholder="Full details..."
                value={newForm.description}
                onChange={e=>setNewForm(f=>({...f, description:e.target.value}))} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="select" value={newForm.category}
                  onChange={e=>setNewForm(f=>({...f, category:e.target.value}))}>
                  {['inquiry','software','hardware','network','database','security'].map(c=>(
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="select" value={newForm.priority}
                  onChange={e=>setNewForm(f=>({...f, priority:Number(e.target.value)}))}>
                  {[1,2,3,4].map(p=><option key={p} value={p}>{PRI_LABEL[p]}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center' }}
              onClick={createIncident} disabled={creating || !newForm.short_description.trim()}>
              {creating ? <><span className="spinner" /> Creating...</> : '+ Create in ServiceNow'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}