import { useState, useEffect, useCallback } from 'react'

let _add = null
export const useToast = () => {
  const t = useCallback((m, type='info', dur=4000) => { if (_add) _add(m,type,dur) }, [])
  return { success: m=>t(m,'success'), error: m=>t(m,'error'), info: m=>t(m,'info'), warning: m=>t(m,'warning') }
}

export function ToastContainer() {
  const [toasts, setToasts] = useState([])
  useEffect(() => {
    _add = (msg, type, dur) => {
      const id = Date.now()
      setToasts(t => [...t, { id, msg, type }])
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), dur)
    }
    return () => { _add = null }
  }, [])
  const icons = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' }
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}
          onClick={() => setToasts(ts => ts.filter(x => x.id !== t.id))}>
          <span>{icons[t.type]}</span><span>{t.msg}</span>
        </div>
      ))}
    </div>
  )
}