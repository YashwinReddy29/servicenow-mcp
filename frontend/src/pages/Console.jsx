import { useState, useRef, useEffect } from 'react'
import { callTool, getTools } from '../api'
import { useToast } from '../components/Toast'

const API_KEY = 'snow-admin-key'
const DEFAULTS = {
  get_incidents:       '{"limit": 5, "priority": 1}',
  get_incident:        '{"number": "INC0000003"}',
  search_incidents:    '{"keyword": "network", "limit": 5}',
  create_incident:     '{"short_description": "Test from MCP console", "priority": 3, "category": "inquiry"}',
  update_incident:     '{"sys_id": "YOUR_SYS_ID", "work_notes": "Updated via MCP console"}',
  add_work_note:       '{"table": "incident", "sys_id": "YOUR_SYS_ID", "note": "Note from AI agent"}',
  get_stats:           '{}',
  get_change_requests: '{"limit": 5}',
  get_cmdb_items:      '{"limit": 10}',
  get_kb_articles:     '{"keyword": "password reset", "limit": 3}',
  get_user:            '{"name_or_email": "admin"}',
  run_snow_query:      '{"table": "incident", "query": "active=true^priority=1", "fields": "number,short_description,priority", "limit": 5}',
}

function syntaxColor(json) {
  return json
    .replace(/(".*?")\s*:/g, '<span class="term-json-key">$1</span>:')
    .replace(/:\s*(".*?")/g, ': <span class="term-json-str">$1</span>')
    .replace(/:\s*(\d+\.?\d*)/g, ': <span class="term-json-num">$1</span>')
    .replace(/:\s*(true|false|null)/g, ': <span class="term-json-bool">$1</span>')
}

export default function Console() {
  const [lines,   setLines]   = useState([])
  const [input,   setInput]   = useState('')
  const [tools,   setTools]   = useState([])
  const [history, setHistory] = useState([])
  const [histIdx, setHistIdx] = useState(-1)
  const [running, setRunning] = useState(false)
  const bodyRef  = useRef(null)
  const inputRef = useRef(null)
  const toast    = useToast()

  useEffect(() => {
    getTools().then(r => setTools(r.data.map(t=>t.name))).catch(()=>{})
    push('info',  '╔════════════════════════════════════════╗')
    push('info',  '║   ServiceNow MCP Console  v1.0.0       ║')
    push('info',  '╚════════════════════════════════════════╝')
    push('output','')
    push('output','Type a tool name to execute it. Examples:')
    push('success','  get_incidents {"limit": 5, "priority": 1}')
    push('success','  search_incidents {"keyword": "network"}')
    push('success','  get_stats {}')
    push('output','')
    push('info',  'Type "help" for all available tools.')
    push('output','')
  }, [])

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  }, [lines])

  const push = (type, content) => setLines(l => [...l, { type, content, id: Date.now()+Math.random() }])

  const execute = async (cmd) => {
    const trimmed = cmd.trim()
    if (!trimmed) return
    push('output', '')
    push('prompt', `> ${trimmed}`)
    setHistory(h => [trimmed, ...h.slice(0,49)])
    setHistIdx(-1)

    if (trimmed === 'help') {
      push('info', 'Available tools:')
      tools.forEach(t => push('success', `  ${t}  ${DEFAULTS[t]||'{}'}`))
      push('output', '')
      return
    }
    if (trimmed === 'clear') { setLines([]); return }
    if (trimmed === 'keys') {
      push('output', 'API Keys:  snow-admin-key  |  snow-ops-key  |  snow-reader-key')
      return
    }

    const parts     = trimmed.split(/\s+(.+)/)
    const toolName  = parts[0]
    const paramsStr = parts[1] || '{}'

    if (!tools.includes(toolName)) {
      push('error', `Unknown tool: "${toolName}". Type "help" for available tools.`)
      push('output', '')
      return
    }

    let params = {}
    try { params = JSON.parse(paramsStr) } catch {
      push('error', 'Invalid JSON params. Example: get_incidents {"limit": 5}')
      push('output', '')
      return
    }

    setRunning(true)
    push('info', `⟳ Executing ${toolName}...`)
    const t0 = Date.now()

    try {
      const r = await callTool(API_KEY, toolName, params)
      const ms = Date.now() - t0
      push('success', `✓ ${r.data.result_count} result(s) in ${ms}ms`)
      push('output', '')

      const formatted = JSON.stringify(r.data.result, null, 2)
      const lines_    = formatted.split('\n')
      if (lines_.length > 40) {
        lines_.slice(0, 40).forEach(line => push('json', line))
        push('info', `... ${lines_.length-40} more lines (${r.data.result_count} total records)`)
      } else {
        lines_.forEach(line => push('json', line))
      }
    } catch (e) {
      push('error', `✗ Error: ${e.response?.data?.detail || e.message}`)
    }

    push('output', '')
    setRunning(false)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') { execute(input); setInput('') }
    else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const idx = Math.min(histIdx+1, history.length-1)
      setHistIdx(idx)
      setInput(history[idx]||'')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const idx = Math.max(histIdx-1, -1)
      setHistIdx(idx)
      setInput(idx===-1?'':history[idx]||'')
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const match = tools.find(t=>t.startsWith(input))
      if (match) setInput(match + ' ' + (DEFAULTS[match]||'{}'))
    }
  }

  const renderLine = ({ type, content, id }) => {
    const styles = {
      prompt:  { color:'var(--primary)', fontWeight:600 },
      output:  { color:'var(--muted)' },
      success: { color:'var(--p4)' },
      error:   { color:'var(--p1)' },
      info:    { color:'var(--cyan)' },
      json:    {},
    }
    return (
      <div key={id} className="term-line" style={styles[type]||{}}>
        {type==='json'
          ? <span dangerouslySetInnerHTML={{ __html: syntaxColor(content) }} />
          : content
        }
      </div>
    )
  }

  return (
    <div>
      <h1 className="page-title">MCP Console</h1>
      <p className="page-sub">Terminal interface for all 12 ServiceNow tools — Tab to autocomplete, ↑↓ for history</p>

      <div className="terminal">
        <div className="terminal-header">
          <div className="term-dot" style={{ background:'#ff5f57' }} />
          <div className="term-dot" style={{ background:'#febc2e' }} />
          <div className="term-dot" style={{ background:'#28c840' }} />
          <span style={{ marginLeft:'0.75rem', fontSize:'0.75rem', color:'var(--muted)', fontFamily:'var(--mono)' }}>
            servicenow-mcp — snow-admin-key
          </span>
          {running && (
            <span style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:'0.375rem', fontSize:'0.72rem', color:'var(--cyan)' }}>
              <span className="spinner" style={{ width:12, height:12 }} /> executing...
            </span>
          )}
        </div>

        <div className="term-body" ref={bodyRef}>
          {lines.map(renderLine)}
          {!running && <div className="term-line"><span className="cursor" /></div>}
        </div>

        <div className="term-input-row">
          <span className="term-prompt" style={{ fontWeight:600 }}>❯</span>
          <input ref={inputRef} className="term-input"
            value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="tool_name {params}  |  Tab to autocomplete  |  ↑↓ history"
            spellCheck={false} autoComplete="off" autoFocus
          />
        </div>
      </div>

      {/* Quick commands */}
      <div style={{ marginTop:'1.25rem' }}>
        <div className="section-title" style={{ marginBottom:'0.875rem' }}>⚡ Quick Commands</div>
        <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
          {Object.entries(DEFAULTS).map(([tool, params])=>(
            <button key={tool} className="btn btn-ghost"
              style={{ fontSize:'0.72rem', padding:'0.35rem 0.7rem', fontFamily:'var(--mono)' }}
              onClick={()=>{ execute(`${tool} ${params}`) }}>
              {tool}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}