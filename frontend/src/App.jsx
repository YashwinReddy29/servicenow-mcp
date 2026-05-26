import { Routes, Route, NavLink } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Particles       from './components/Particles'
import { ToastContainer } from './components/Toast'
import LiveOps         from './pages/LiveOps'
import Incidents       from './pages/Incidents'
import Console         from './pages/Console'
import Changes         from './pages/Changes'
import Audit           from './pages/Audit'
import ApiKeys         from './pages/ApiKeys'
import { getHealth }   from './api'

const NAV = [
  { section: 'Monitor',  items: [
    { path: '/',           dot: true, label: 'Live Operations' },
    { path: '/incidents',  dot: true, label: 'Incidents'       },
  ]},
  { section: 'Tools',    items: [
    { path: '/console',   dot: false, label: 'MCP Console'    },
    { path: '/changes',   dot: false, label: 'Changes & CMDB' },
  ]},
  { section: 'System',   items: [
    { path: '/audit',     dot: false, label: 'Audit Stream'   },
    { path: '/keys',      dot: false, label: 'API Keys'       },
  ]},
]

export default function App() {
  const [conn, setConn] = useState(null)

  useEffect(() => {
    const check = () => getHealth().then(r=>setConn(r.data.servicenow?.connected)).catch(()=>setConn(false))
    check()
    const t = setInterval(check, 30000)
    return () => clearInterval(t)
  }, [])

  return (
    <>
      <Particles />
      <div className="layout" style={{ position:'relative', zIndex:1 }}>
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-name">ServiceNow MCP</div>
            <div className="brand-sub">Model Context Protocol</div>
          </div>

          {NAV.map(sec => (
            <div key={sec.section} className="nav-section">
              <div className="nav-section-label">{sec.section}</div>
              {sec.items.map(n => (
                <NavLink key={n.path} to={n.path} end={n.path=='/'}
                  className={({isActive})=>`nav-item${isActive?' active':''}`}>
                  <div className="nav-dot" />
                  {n.label}
                </NavLink>
              ))}
            </div>
          ))}

          <div className="sidebar-footer">
            <div className="conn-status">
              <div className={`conn-dot ${conn===null?'checking':conn?'live':'dead'}`} />
              <div>
                <div style={{ fontWeight:600, fontSize:'0.72rem', color: conn?'var(--p4)':'var(--p1)' }}>
                  {conn===null ? 'Connecting...' : conn ? 'SNOW Connected' : 'Disconnected'}
                </div>
                <div style={{ fontSize:'0.62rem', color:'var(--muted)' }}>dev371350.service-now.com</div>
              </div>
            </div>
          </div>
        </aside>

        <main className="main">
          <Routes>
            <Route path="/"          element={<LiveOps />}   />
            <Route path="/incidents" element={<Incidents />} />
            <Route path="/console"   element={<Console />}   />
            <Route path="/changes"   element={<Changes />}   />
            <Route path="/audit"     element={<Audit />}     />
            <Route path="/keys"      element={<ApiKeys />}   />
          </Routes>
        </main>
      </div>
      <ToastContainer />
    </>
  )
}