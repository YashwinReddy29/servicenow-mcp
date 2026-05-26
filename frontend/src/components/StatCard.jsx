import { useEffect, useState } from 'react'

export default function StatCard({ label, value, delta, color, delay = 0, variant = 'blue' }) {
  const [disp, setDisp] = useState('0')

  useEffect(() => {
    const str = String(value)
    const num = parseFloat(str.replace(/[^0-9.]/g, '')) || 0
    const sfx = str.replace(/[0-9.]/g, '')
    let s = 0, i = 0
    const timer = setInterval(() => {
      i++; s = Math.min((num / 40) * i, num)
      setDisp((Number.isInteger(num) ? Math.floor(s) : s.toFixed(1)) + sfx)
      if (i >= 40) clearInterval(timer)
    }, 20)
    return () => clearInterval(timer)
  }, [value])

  return (
    <div className={`stat-card ${variant}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color: color || 'var(--text)' }}>{disp}</div>
      {delta && <div className="stat-delta">{delta}</div>}
    </div>
  )
}