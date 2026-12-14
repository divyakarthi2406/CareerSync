const colors = ['violet', 'blue', 'orange', 'green', 'pink', 'slate']

function CategoryProgress({ stats }) {
  const categories = stats || []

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
        {categories.length ? categories.map(({ category, count, completed, completionPercentage, color }, index) => {
          const percentage = completionPercentage ?? (count ? Math.round((completed / count) * 100) : 0)
          const tone = colors[index % colors.length]
          return (
            <div className="category-item" key={category}>
              <div className="category-symbol" style={{ backgroundColor: `${color || '#9695aa'}20`, color: color || '#9695aa' }}>
                {category === 'LeetCode' ? 'LC' : category.slice(0, 1).toUpperCase()}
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
                  <span className={`progress-fill ${tone}`} style={{ width: `${percentage}%`, backgroundColor: color || undefined }} />
                </div>
              </div>
              <span className="category-percent">{percentage}%</span>
            </div>
          )
        }) : <p className="category-empty">Create a category and add a task to track progress.</p>}
      </div>
    </section>
  )
}

export default CategoryProgress
