import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getProjects, getAllTags } from '../api/storage.js'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'

function avgRating(project) {
  const ratings = project?.ratings || []
  if (ratings.length === 0) return 0
  const total = ratings.reduce((sum, entry) => sum + (entry.value ?? entry), 0)
  return total / ratings.length
}

function formatExcerpt(text = '', length = 160) {
  if (text.length <= length) return text
  return `${text.slice(0, length).trim()}…`
}

function useProjects() {
  const [projects, setProjects] = useState(() => getProjects())
  const [tags, setTags] = useState(() => getAllTags())

  const refresh = useCallback(() => {
    setProjects(getProjects())
    setTags(getAllTags())
  }, [])

  useEffect(() => {
    refresh()
    window.addEventListener('upp:projects-change', refresh)
    return () => window.removeEventListener('upp:projects-change', refresh)
  }, [refresh])

  return { projects, tags }
}

export default function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { projects, tags } = useProjects()
  const [query, setQuery] = useState('')
  const [selectedTags, setSelectedTags] = useState([])
  const [sortBy, setSortBy] = useState('featured')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(9)

  const metrics = useMemo(() => {
    const totalProjects = projects.length
    const totalComments = projects.reduce((sum, project) => sum + (project.comments?.length || 0), 0)
    const totalContributors = new Set(projects.map((project) => project.owner?.id).filter(Boolean)).size
    return {
      totalProjects,
      totalComments,
      totalContributors,
    }
  }, [projects])

  const trendingTags = useMemo(() => {
    const counts = new Map()
    projects.forEach((project) => {
      (project.tags || []).forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1)
      })
    })
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }))
  }, [projects])

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = projects.filter((project) => {
      const haystack = [
        project.title,
        project.description,
        (project.tags || []).join(' '),
        project.owner?.name,
      ].join(' ').toLowerCase()
      const matchesQuery = q === '' || haystack.includes(q)
      const matchesTags =
        selectedTags.length === 0 || (project.tags || []).some((tag) => selectedTags.includes(tag))
      return matchesQuery && matchesTags
    })

    return base.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'rating':
          return avgRating(b) - avgRating(a)
        case 'comments':
          return (b.comments?.length || 0) - (a.comments?.length || 0)
        case 'featured':
        default:
          return (
            (b.comments?.length || 0) + avgRating(b) * 2 - ((a.comments?.length || 0) + avgRating(a) * 2)
          )
      }
    })
  }, [projects, query, selectedTags, sortBy])

  const total = filteredProjects.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * pageSize
  const pageItems = filteredProjects.slice(start, start + pageSize)

  function toggleTag(tag) {
    setPage(1)
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    )
  }

  const heroCta = user
    ? (
      <button type="button" className="btn primary" onClick={() => navigate('/submit')}>
        Submit your build
      </button>
    )
    : (
      <Link to="/auth?mode=signup" className="btn primary">
        Join the platform
      </Link>
    )

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-text">
          <span className="hero-eyebrow">Faculty of IT</span>
          <h1 className="hero-title">Share, discover, and elevate student projects.</h1>
          <p className="hero-subtitle">
            UPP is the peer showcase hub where IT students publish their work, learn from one another,
            and surface the next cohort of innovators.
          </p>
          <div className="hero-actions">
            {heroCta}
            <Link to="/auth?mode=signin" className="btn ghost">
              Sign in to collaborate
            </Link>
          </div>
          <div className="hero-tags">
            {trendingTags.map((tag) => (
              <span key={tag.name} className="chip chip-pill">
                #{tag.name} • {tag.count}
              </span>
            ))}
          </div>
        </div>
        <div className="hero-metrics">
          <div className="metric-card">
            <span className="metric-value">{metrics.totalProjects || 0}</span>
            <span className="metric-label">Published projects</span>
          </div>
          <div className="metric-card">
            <span className="metric-value">{metrics.totalContributors || 0}</span>
            <span className="metric-label">Contributors</span>
          </div>
          <div className="metric-card">
            <span className="metric-value">{metrics.totalComments || 0}</span>
            <span className="metric-label">Peer insights shared</span>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Discover builds</h2>
          <p className="panel-subtitle">
            Search by project intent, filter by focus areas, or sort by community traction.
          </p>
        </div>
        <div className="filter-grid">
          <div className="field">
            <span className="field-label">Search</span>
            <input
              type="search"
              placeholder="AI assistants, campus apps, coursework..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="field">
            <span className="field-label">Sort</span>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="rating">Highest rated</option>
              <option value="comments">Most discussed</option>
            </select>
          </div>
          <div className="field">
            <span className="field-label">Page size</span>
            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value))
                setPage(1)
              }}
            >
              {[6, 9, 12, 18].map((size) => (
                <option key={size} value={size}>
                  {size} per view
                </option>
              ))}
            </select>
          </div>
        </div>

        {tags.length > 0 && (
          <div className="tag-rail">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`chip chip-button${selectedTags.includes(tag) ? ' chip--active' : ''}`}
                onClick={() => toggleTag(tag)}
              >
                #{tag}
              </button>
            ))}
            {selectedTags.length > 0 && (
              <button type="button" className="chip chip-button" onClick={() => setSelectedTags([])}>
                Clear tags
              </button>
            )}
          </div>
        )}
      </section>

      <section className="catalog">
        <header className="catalog-header">
          <div>
            <h2 className="catalog-title">{total} project{total === 1 ? '' : 's'} found</h2>
            <p className="catalog-subtitle">Explore what peers are prototyping, shipping, and launching.</p>
          </div>
          <div className="pagination">
            {currentPage > 1 && (
              <button type="button" className="page-btn" onClick={() => setPage((prev) => prev - 1)}>
                Prev
              </button>
            )}
            <span className="page-indicator">
              Page {currentPage} / {totalPages}
            </span>
            {currentPage < totalPages && (
              <button type="button" className="page-btn" onClick={() => setPage((prev) => prev + 1)}>
                Next
              </button>
            )}
          </div>
        </header>

        {pageItems.length === 0 ? (
          <div className="empty-state">
            <strong>No projects match that filter yet.</strong>
            <span>
              {projects.length === 0 ? (
                <>
                  Ready to kick things off?{' '}
                  <Link className="back-link" to="/submit">
                    Submit the first project →
                  </Link>
                </>
              ) : (
                'Adjust your filters or search for another topic.'
              )}
            </span>
          </div>
        ) : (
          <div className="catalog-grid">
            {pageItems.map((project) => {
              const rating = avgRating(project)
              const owner = project.owner || { name: 'Anonymous', avatarColor: '#0f172a' }

              function openProject() {
                navigate(`/projects/${project.id}`)
              }

              function openOwner(event) {
                event.stopPropagation()
                if (owner?.id) {
                  navigate(`/profiles/${owner.id}`)
                }
              }

              return (
                <article
                  key={project.id}
                  className="project-card"
                  role="button"
                  tabIndex={0}
                  onClick={openProject}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      openProject()
                    }
                  }}
                >
                  <div className="project-card__header">
                    <h3 className="project-card__title">{project.title}</h3>
                  </div>
                  {project.description && (
                    <p className="project-card__excerpt">{formatExcerpt(project.description)}</p>
                  )}
                  <div className="project-card__meta">
                    <button type="button" className="project-card__owner" onClick={openOwner}>
                      <Avatar name={owner.name} color={owner.avatarColor} size={42} />
                      <span>
                        <span className="label">Owner</span>
                        <span className="value">{owner.name}</span>
                      </span>
                    </button>
                    <div className="project-card__stats">
                      <span>⭐ {rating.toFixed(1)} ({project.ratings?.length || 0})</span>
                      <span>💬 {project.comments?.length || 0}</span>
                    </div>
                  </div>
                  <div className="project-card__tags">
                    {(project.tags || []).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className="chip chip-button"
                        onClick={(event) => {
                          event.stopPropagation()
                          toggleTag(tag)
                        }}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            {currentPage > 1 && (
              <button type="button" className="page-btn" onClick={() => setPage((prev) => prev - 1)}>
                Prev
              </button>
            )}
            <span className="page-indicator">
              Page {currentPage} / {totalPages}
            </span>
            {currentPage < totalPages && (
              <button type="button" className="page-btn" onClick={() => setPage((prev) => prev + 1)}>
                Next
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
