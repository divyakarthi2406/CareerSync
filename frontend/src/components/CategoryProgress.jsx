import { useMemo } from 'react'

const colors = {
  DSA: 'violet',
  SQL: 'blue',
  LeetCode: 'orange',
  Aptitude: 'green',
  GATE: 'pink',
  Other: 'slate',
}

function CategoryProgress({ stats, tasks }) {
  const completedByCategory = useMemo(() => {
    return tasks.reduce((counts, task) => {
      if (task.status === 'Completed') {
        counts[task.category] = (counts[task.category] || 0) + 1
      }
      return counts
    }, {})
  }, [tasks])

  return (
    <section className="panel category-panel">
      <div className="panel-heading">
        <div>
          <h2>Category progress</h2>
          <p>A look at your preparation areas</p>
        </div>
        <span className="heading-tag">ALL AREAS</span>
      </div>
      <div className="category-list">
        {(stats || []).map(({ category, count }) => {
          const completed = completedByCategory[category] || 0
          const percentage = count ? Math.round((completed / count) * 100) : 0
          return (
            <div className="category-item" key={category}>
              <div className={`category-symbol ${colors[category] || 'slate'}`}>
                {category === 'LeetCode' ? 'LC' : category.slice(0, 1)}
              </div>
              <div className="category-info">
                <div className="category-line">
                  <strong>{category}</strong>
                  <span>{completed}<span className="muted-count"> / {count} completed</span></span>
                </div>
                <div
                  className="progress-track small"
                  role="progressbar"
                  aria-label={`${category} progress`}
                  aria-valuenow={percentage}
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <span className={`progress-fill ${colors[category] || 'slate'}`} style={{ width: `${percentage}%` }} />
                </div>
              </div>
              <span className="category-percent">{percentage}%</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default CategoryProgress
