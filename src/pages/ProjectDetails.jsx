import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { addComment, addRating, getProjectById } from '../api/storage.js'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'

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
      <Link to="/" className="back-link">← Back to catalog</Link>
      <section className="project-hero">
        <div className="project-hero__header">
          <h1 className="page-title">{project.title}</h1>
          <p className="project-hero__lede">{project.description || 'No description provided yet.'}</p>
        </div>
        <div className="project-hero__meta">
          {project.owner ? (
            <div className="project-hero__meta-block">
              <Avatar name={project.owner.name} color={project.owner.avatarColor} size={40} />
              <span>
                <span className="label">Owner</span>
                <span className="value">{project.owner.name}</span>
              </span>
            </div>
          ) : (
            <div className="project-hero__meta-block">
              <span role="img" aria-label="anonymous">🧑‍💻</span>
              <span>
                <span className="label">Owner</span>
                <span className="value">Anonymous</span>
              </span>
            </div>
          )}
          <div className="project-hero__meta-block">
            <span role="img" aria-hidden>📅</span>
            <span>
              <span className="label">Published</span>
              <span className="value">{new Date(project.createdAt).toLocaleDateString()}</span>
            </span>
          </div>
          <div className="project-hero__meta-block">
            <span role="img" aria-hidden>🏷️</span>
            <span>
              <span className="label">Focus</span>
              <span className="value">{(project.tags || []).length ? project.tags.join(', ') : 'Not yet tagged'}</span>
            </span>
          </div>
        </div>
        <div className="project-hero__links">
          {project.repoUrl && (
            <a className="btn ghost" href={formatExternalLink(project.repoUrl)} target="_blank" rel="noreferrer">
              View repository
            </a>
          )}
          {project.demoUrl && (
            <a className="btn ghost" href={formatExternalLink(project.demoUrl)} target="_blank" rel="noreferrer">
              Launch demo
            </a>
          )}
        </div>
      </section>

      <div className="project-body">
        <section className="card">
          <header className="rating-summary">
            <h2 className="card-title">Community rating</h2>
            <span>Average score</span>
            <strong className="metric-value">{ratingValue.toFixed(1)} / 5</strong>
            <span>{project.ratings?.length || 0} peer rating{(project.ratings?.length || 0) === 1 ? '' : 's'}</span>
            {message && <span className="success" role="status">{message}</span>}
          </header>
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
        </section>

        <aside className="card project-sidebar">
          <h2 className="card-title">Project metadata</h2>
          <div className="stat-block">
            <span className="label">Tags</span>
            <div className="tag-rail">
              {(project.tags || []).length ? (
                project.tags.map((tag) => <span key={tag} className="chip chip-pill">#{tag}</span>)
              ) : (
                <span className="chip">No tags yet</span>
              )}
            </div>
          </div>
          <div className="stat-block">
            <span className="label">Links</span>
            <div className="tag-rail">
              {project.repoUrl ? <span className="chip">Repository linked</span> : <span className="chip">Repo pending</span>}
              {project.demoUrl ? <span className="chip">Demo available</span> : <span className="chip">Demo pending</span>}
            </div>
          </div>
        </aside>
      </div>

      <section className="card">
        <h2 className="card-title">Comments</h2>
        {commentError && <div className="error" role="alert">{commentError}</div>}
        <form className="comment-form" onSubmit={submitComment}>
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
  )
}
