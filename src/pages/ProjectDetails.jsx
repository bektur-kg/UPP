import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { addComment, addRating, getProjectById } from '../api/storage.js'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import { DISCIPLINES, COMPLEXITY_LEVELS } from '../constants/catalog.js'

function computeAverage(ratings = []) {
  if (!ratings.length) return 0
  const total = ratings.reduce((sum, entry) => sum + (entry.value ?? entry), 0)
  return total / ratings.length
}

function formatExternalLink(url) {
  if (!url) return ''
  const trimmed = String(url).trim()
  if (!trimmed) return ''
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    return trimmed
  }
  return `https://${trimmed}`
}

export default function ProjectDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const [project, setProject] = useState(() => getProjectById(id))
  const [commentBody, setCommentBody] = useState('')
  const [commentError, setCommentError] = useState('')
  const [ratingHover, setRatingHover] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    setProject(getProjectById(id))
    const refresh = () => setProject(getProjectById(id))
    window.addEventListener('upp:projects-change', refresh)
    return () => window.removeEventListener('upp:projects-change', refresh)
  }, [id])

  const ratingValue = useMemo(() => computeAverage(project?.ratings || []), [project])
  const userRating = useMemo(() => {
    if (!user) return null
    return (project?.ratings || []).find((entry) => entry.userId === user.id)?.value ?? null
  }, [project, user])

  const disciplineLabel = useMemo(() => {
    if (!project?.category?.discipline) return ''
    return DISCIPLINES.find((item) => item.id === project.category.discipline)?.label || project.category.discipline
  }, [project])

  const complexityLabel = useMemo(() => {
    if (!project?.complexity || project.complexity === 'unspecified') return ''
    return COMPLEXITY_LEVELS.find((item) => item.id === project.complexity)?.label || project.complexity
  }, [project])

  if (!project) {
    return (
      <div className="project-page">
        <div className="empty-state">
          <strong>Project not found.</strong>
          <Link className="back-link" to="/">
            ↖ Back to project catalog
          </Link>
        </div>
      </div>
    )
  }

  function handleRate(value) {
    if (!user) {
      navigate(`/auth?mode=signin&redirect=${encodeURIComponent(location.pathname)}`)
      return
    }

    addRating(project.id, {
      userId: user.id,
      value,
      ratedAt: new Date().toISOString(),
    })
    setMessage('Thanks for rating this project!')
    setTimeout(() => setMessage(''), 1500)
  }

  function submitComment(event) {
    event.preventDefault()
    if (!user) {
      navigate(`/auth?mode=signin&redirect=${encodeURIComponent(location.pathname)}`)
      return
    }
    if (!commentBody.trim()) {
      setCommentError('Add a quick note before submitting.')
      return
    }
    setCommentError('')

    addComment(project.id, {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      text: commentBody.trim(),
      author: {
        id: user.id,
        name: user.fullName,
        avatarColor: user.avatarColor,
      },
      createdAt: new Date().toISOString(),
    })
    setCommentBody('')
  }

  return (
    <div className="project-page">
      <div className="crumb-row">
        <Link to="/" className="pill-link">↩ Back to catalog</Link>
        <span className="pill-muted">Project #{project.id}</span>
      </div>

      <section className="project-showcase">
        <div className="showcase-header">
          <div className="showcase-title-block">
            <p className="eyebrow">Project dossier</p>
            <h1 className="page-title">{project.title}</h1>
            <p className="project-lede">{project.description || 'No description provided yet.'}</p>
            <div className="meta-row">
              {project.owner ? (
                <div className="meta-chip">
                  <Avatar name={project.owner.name} color={project.owner.avatarColor} size={36} />
                  <div>
                    <span className="label">Owner</span>
                    <span className="value">{project.owner.name}</span>
                  </div>
                </div>
              ) : (
                <div className="meta-chip">
                  <span role="img" aria-label="anonymous">🧑‍💻</span>
                  <div>
                    <span className="label">Owner</span>
                    <span className="value">Anonymous</span>
                  </div>
                </div>
              )}
              <div className="meta-chip">
                <span role="img" aria-hidden>📅</span>
                <div>
                  <span className="label">Published</span>
                  <span className="value">{new Date(project.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              {complexityLabel && (
                <div className="meta-chip">
                  <span role="img" aria-hidden>⚙️</span>
                  <div>
                    <span className="label">Complexity</span>
                    <span className="value">{complexityLabel}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="showcase-rating">
            <p className="eyebrow muted">Community rating</p>
            <div className="rating-block">
              <div>
                <strong className="metric-value">{ratingValue.toFixed(1)} / 5</strong>
                <p className="metric-sub">{project.ratings?.length || 0} peer rating{(project.ratings?.length || 0) === 1 ? '' : 's'}</p>
                {message && <span className="success" role="status">{message}</span>}
              </div>
              <div className="rating-stars">
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = ratingHover ? value <= ratingHover : value <= (userRating || Math.round(ratingValue))
                  return (
                    <button
                      key={value}
                      type="button"
                      className={`rating-star${active ? ' active' : ''}`}
                      onMouseEnter={() => setRatingHover(value)}
                      onMouseLeave={() => setRatingHover(0)}
                      onClick={() => handleRate(value)}
                    >
                      ★
                    </button>
                  )
                })}
              </div>
              {!user && (
                <div className="auth-footnote">
                  <Link to={`/auth?mode=signin&redirect=${encodeURIComponent(location.pathname)}`}>
                    Sign in to rate this project
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="link-rail">
          {project.repoUrl && (
            <a className="btn primary" href={formatExternalLink(project.repoUrl)} target="_blank" rel="noreferrer">
              View repository
            </a>
          )}
          {project.demoUrl && (
            <a className="btn ghost" href={formatExternalLink(project.demoUrl)} target="_blank" rel="noreferrer">
              Launch demo
            </a>
          )}
          {project.media?.videoUrl && (
            <a className="btn ghost" href={formatExternalLink(project.media.videoUrl)} target="_blank" rel="noreferrer">
              Watch video demo
            </a>
          )}
        </div>

        <div className="tag-rail pill-rail">
          {(project.tags || []).length ? (
            project.tags.map((tag) => <span key={tag} className="pill">#{tag}</span>)
          ) : (
            <span className="pill pill-muted">No tags yet</span>
          )}
        </div>
      </section>

      <div className="project-grid">
        <div className="project-main">
          <section className="panel surface wide-panel">
            <header className="section-header">
              <div>
                <p className="eyebrow muted">Project overview</p>
                <h2 className="section-title">What this project offers</h2>
              </div>
              {complexityLabel && <span className="badge">{complexityLabel}</span>}
            </header>
            <div className="overview-files">
              <div className="overview-column">
                <p className="body-text">
                  {project.description || 'No description provided yet.'}
                </p>
                {(disciplineLabel || project.category?.department || project.category?.course) && (
                  <div className="info-grid">
                    {disciplineLabel && (
                      <div className="info-card">
                        <span className="detail-label">Discipline</span>
                        <strong>{disciplineLabel}</strong>
                      </div>
                    )}
                    {project.category?.department && (
                      <div className="info-card">
                        <span className="detail-label">Department</span>
                        <strong>{project.category.department}</strong>
                      </div>
                    )}
                    {project.category?.course && (
                      <div className="info-card">
                        <span className="detail-label">Course</span>
                        <strong>{project.category.course}</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="files-column stacked-files">
                <header className="subheader">
                  <p className="eyebrow muted">Files</p>
                  <h3 className="section-title">Project resources</h3>
                </header>
                {project.media?.attachments?.length > 0 ? (
                  <ul className="metadata-list metadata-list--files modern-files">
                    {project.media.attachments.map((item) => {
                      const label = item.name || item.type || 'Attachment'
                      const typeLabel = item.type ? item.type.replace(/_/g, ' ') : ''
                      return (
                        <li key={item.id} className="metadata-file">
                          <span className="metadata-file__icon" aria-hidden>📄</span>
                          <div className="metadata-file__body">
                            <a href={formatExternalLink(item.url)} target="_blank" rel="noreferrer">
                              {label}
                            </a>
                            {typeLabel && <span className="metadata-file__tag">{typeLabel}</span>}
                          </div>
                          <a className="metadata-file__action" href={formatExternalLink(item.url)} target="_blank" rel="noreferrer">
                            Open
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <div className="empty-state">
                    <strong>No files uploaded yet.</strong>
                    <span>Resources will appear here once added.</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="panel surface comments-panel">
            <header className="section-header">
              <div>
                <p className="eyebrow muted">Community</p>
                <h2 className="section-title">Comments & ideas</h2>
              </div>
              <span className="pill-muted small">{(project.comments || []).length} comment{(project.comments || []).length === 1 ? '' : 's'}</span>
            </header>
            {commentError && <div className="error" role="alert">{commentError}</div>}
            <form className="comment-form inline" onSubmit={submitComment}>
              <textarea
                placeholder={user ? 'Share feedback, ideas, or questions…' : 'Sign in to add your perspective'}
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                disabled={!user}
                rows={4}
              />
              <div className="form-actions">
                {!user && (
                  <Link
                    to={`/auth?mode=signin&redirect=${encodeURIComponent(location.pathname)}`}
                    className="btn ghost"
                  >
                    Sign in first
                  </Link>
                )}
                <button type="submit" className="btn primary" disabled={!user}>
                  Add comment
                </button>
              </div>
            </form>
            <div className="comment-list">
              {(project.comments || []).length === 0 ? (
                <div className="empty-state">
                  <strong>No comments yet.</strong>
                  <span>Be the first to share encouragement or ideas.</span>
                </div>
              ) : (
                project.comments.map((comment) => (
                  <div key={comment.id} className="comment-item">
                    <div className="comment-meta">
                      {comment.author?.name ? (
                        <Avatar name={comment.author.name} color={comment.author.avatarColor} size={34} />
                      ) : (
                        <span role="img" aria-label="anon">🗣️</span>
                      )}
                      <span>
                        <strong>{comment.author?.name || 'Anonymous'}</strong>
                        <span style={{ marginLeft: 8, color: '#94a3b8', fontSize: '0.85rem' }}>
                          {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      </span>
                    </div>
                    <p className="comment-text">{comment.text}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

      </div>
    </div>
  )
}
