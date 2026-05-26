export const SkeletonStats = () => (
  <div className="stat-grid">
    {[...Array(5)].map((_,i) => (
      <div key={i} className="stat-card" style={{ animationDelay: `${i*80}ms` }}>
        <div className="skeleton skeleton-text" style={{ width:'55%' }} />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-text" style={{ width:'35%' }} />
      </div>
    ))}
  </div>
)

export const SkeletonTable = ({ rows=5 }) => (
  <div style={{ padding:'0.5rem 1rem' }}>
    {[...Array(rows)].map((_,i) => (
      <div key={i} className="skeleton skeleton-row"
        style={{ animationDelay:`${i*70}ms`, marginBottom:5 }} />
    ))}
  </div>
)