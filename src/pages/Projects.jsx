import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getProjects, getAllTags } from '../api/storage.js'
import { DISCIPLINES, COMPLEXITY_LEVELS } from '../constants/catalog.js'
import Avatar from '../components/Avatar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function avgRating(project) {
  const ratings = project?.ratings || []
  if (ratings.length === 0) return 0
  const total = ratings.reduce((sum, entry) => sum + (entry.value ?? entry), 0)
  return total / ratings.length
}

function formatExcerpt(text = '', length = 140) {
  if (!text) return ''
  if (text.length <= length) return text
  return `${text.slice(0, length).trim()}…`
}

function useCatalog() {
  const [projects, setProjects] = useState(() => getProjects())
  const [allTags, setAllTags] = useState(() => getAllTags())

  useEffect(() => {
    const refresh = () => {
      setProjects(getProjects())
      setAllTags(getAllTags())
    }
    refresh()
    window.addEventListener('upp:projects-change', refresh)
    return () => window.removeEventListener('upp:projects-change', refresh)
  }, [])

  return { projects, allTags }
}

function resolveDepartments(disciplineId) {
  const match = DISCIPLINES.find((item) => item.id === disciplineId)
  return match ? match.departments : []
}

function resolveComplexityLabel(value) {
  const match = COMPLEXITY_LEVELS.find((item) => item.id === value)
  return match?.label ?? 'Not specified'
}

export default function Projects() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const { projects, allTags } = useCatalog()
  const [searchTerm, setSearchTerm] = useState(() => params.get('q') || '')
  const [selectedTags, setSelectedTags] = useState(() => {
    const paramTags = params.get('tags')
    return paramTags ? paramTags.split(',').filter(Boolean) : []
  })
  const [discipline, setDiscipline] = useState(() => params.get('discipline') || '')
  const [department, setDepartment] = useState(() => params.get('department') || '')
  const [complexity, setComplexity] = useState(() => params.get('complexity') || '')
  const [sortBy, setSortBy] = useState(() => params.get('sort') || 'featured')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const departments = useMemo(() => resolveDepartments(discipline), [discipline])
  const activeDepartment = discipline ? department : ''

  useEffect(() => {
    const next = new URLSearchParams()
    if (searchTerm.trim()) next.set('q', searchTerm.trim())
    if (selectedTags.length) next.set('tags', selectedTags.join(','))
    if (discipline) next.set('discipline', discipline)
    if (activeDepartment) next.set('department', activeDepartment)
    if (complexity) next.set('complexity', complexity)
    if (sortBy !== 'featured') next.set('sort', sortBy)
    setParams(next, { replace: true })
  }, [searchTerm, selectedTags, discipline, activeDepartment, complexity, sortBy, setParams])
  const popularTags = useMemo(() => {
    const counts = new Map()
    projects.forEach((project) => {
      (project.tags || []).forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1)
      })
    })
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag, count]) => ({ tag, count }))
  }, [projects])

  const filteredProjects = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    const requiredTags = selectedTags.map((tag) => tag.toLowerCase())

    const filtered = projects.filter((project) => {
      if (term) {
        const haystack = [
          project.title,
          project.description,
          (project.tags || []).join(' '),
          project.owner?.name,
          project.category?.course,
          project.category?.department,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(term)) return false
      }

      if (requiredTags.length > 0) {
        const projectTags = (project.tags || []).map((tag) => tag.toLowerCase())
        const matchesAll = requiredTags.every((tag) => projectTags.includes(tag))
        if (!matchesAll) return false
      }

      if (discipline && project.category?.discipline !== discipline) return false
      if (activeDepartment && project.category?.department !== activeDepartment) return false
      if (complexity && project.complexity !== complexity) return false

      return true
    })

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'rating':
          return avgRating(b) - avgRating(a)
        case 'comments':
          return (b.comments?.length || 0) - (a.comments?.length || 0)
        case 'alpha':
          return a.title.localeCompare(b.title)
        case 'featured':
        default: {
          const score = (project) => (project.comments?.length || 0) * 0.6 + avgRating(project) * 2.4
          return score(b) - score(a)
        }
      }
    })
  }, [projects, searchTerm, selectedTags, discipline, activeDepartment, complexity, sortBy])

  const total = filteredProjects.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * pageSize
  const pageItems = filteredProjects.slice(start, start + pageSize)

  function toggleTag(tag) {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) return prev.filter((item) => item !== tag)
      return [...prev, tag]
    })
    setPage(1)
  }

  function clearAllFilters() {
    setSearchTerm('')
    setSelectedTags([])
    setDiscipline('')
    setDepartment('')
    setComplexity('')
    setSortBy('featured')
    setPage(1)
  }

  return (
    <div className="projects-page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Projects catalog</h1>
          <p className="page-subtitle">
            Filter by academic track, complexity, and popular tags to surface the right inspiration.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn ghost" onClick={clearAllFilters}>
            Reset filters
          </button>
          {user ? (
            <button type="button" className="btn primary" onClick={() => navigate('/submit')}>
              Submit project
            </button>
          ) : (
            <Link to="/auth?mode=signin" className="btn primary">
              Sign in to publish
            </Link>
          )}
        </div>
      </header>

      <section className="panel projects-controls">
        <div className="search-bar">
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search titles, technologies, owners..."
          />
        </div>
        <div className="filter-grid">
          <div className="field">
            <span className="field-label">Sort by</span>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="rating">Highest rated</option>
              <option value="comments">Most discussed</option>
              <option value="alpha">Alphabetical</option>
            </select>
          </div>
          <div className="field">
            <span className="field-label">Discipline</span>
            <select
              value={discipline}
              onChange={(event) => {
                setDiscipline(event.target.value)
                setDepartment('')
              }}
            >
              <option value="">All disciplines</option>
              {DISCIPLINES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Department</span>
            <select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              disabled={!discipline}
            >
              <option value="">Any department</option>
              {departments.map((item) => (
                <option key={item.id} value={item.label}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Complexity</span>
            <select value={complexity} onChange={(event) => setComplexity(event.target.value)}>
              <option value="">Any level</option>
              {COMPLEXITY_LEVELS.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Page size</span>
            <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
              {[6, 9, 12, 18, 24].map((size) => (
                <option key={size} value={size}>{size} per page</option>
              ))}
            </select>
          </div>
        </div>
        {popularTags.length > 0 && (
          <div className="tag-rail tag-rail--scroll">
            {popularTags.map((item) => (
              <button
                key={item.tag}
                type="button"
                className={`chip chip-button${selectedTags.includes(item.tag) ? ' chip--active' : ''}`}
                onClick={() => toggleTag(item.tag)}
              >
                #{item.tag} • {item.count}
              </button>
            ))}
            {selectedTags.length > 0 && (
              <button type="button" className="chip chip-button" onClick={() => setSelectedTags([])}>
                Clear tag filters
              </button>
            )}
          </div>
        )}
        {allTags.length > 0 && selectedTags.length > 0 && (
          <div className="tag-rail">
            {selectedTags.map((tag) => (
              <span key={tag} className="chip chip-pill">#{tag}</span>
            ))}
          </div>
        )}
      </section>

      <section className="catalog">
        <header className="catalog-header">
          <div>
            <h2 className="catalog-title">
              {total} project{total === 1 ? '' : 's'}
            </h2>
            <p className="catalog-subtitle">
              {searchTerm || selectedTags.length || discipline || complexity
                ? 'Fine-tuned to your filters.'
                : 'Browse everything the community is shipping.'}
            </p>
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
            <strong>No projects fit that combination yet.</strong>
            <span>Adjust your filters or broaden the search query.</span>
          </div>
        ) : (
          <div className="catalog-grid">
            {pageItems.map((project) => {
              const owner = project.owner || { name: 'Anonymous', avatarColor: '#0f172a' }
              const rating = avgRating(project)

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
                  <p className="project-card__excerpt">{formatExcerpt(project.description)}</p>
                  <div className="project-card__meta">
                    <button type="button" className="project-card__owner" onClick={openOwner}>
                      <Avatar name={owner.name} color={owner.avatarColor} size={44} />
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
                  <div className="project-card__chips">
                    {project.category?.discipline && (
                      <span className="chip">
                        {DISCIPLINES.find((item) => item.id === project.category.discipline)?.label || project.category.discipline}
                      </span>
                    )}
                    {project.complexity && project.complexity !== 'unspecified' && (
                      <span className="chip chip-pill">{resolveComplexityLabel(project.complexity)}</span>
                    )}
                    {(project.tags || []).slice(0, 4).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className={`chip chip-button${selectedTags.includes(tag) ? ' chip--active' : ''}`}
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
      </section>
    </div>
  )
}
