import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { addProject, getAllTags } from '../api/storage.js'
import { useAuth } from '../context/AuthContext.jsx'
import { DISCIPLINES, COMPLEXITY_LEVELS, RESOURCE_TYPES } from '../constants/catalog.js'

function getDepartments(disciplineId) {
  const match = DISCIPLINES.find((item) => item.id === disciplineId)
  return match ? match.departments : []
}

function getCourses(disciplineId, departmentLabel) {
  const department = getDepartments(disciplineId).find((item) => item.label === departmentLabel)
  return department ? department.courses : []
}

export default function Submit() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [availableTags, setAvailableTags] = useState(() => getAllTags())
  const [selectedTags, setSelectedTags] = useState([])
  const [tagQuery, setTagQuery] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [demoUrl, setDemoUrl] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [attachments, setAttachments] = useState([])
  const [attachmentDraft, setAttachmentDraft] = useState({
    id: '',
    name: '',
    url: '',
    type: RESOURCE_TYPES[0]?.id || 'document',
  })
  const [discipline, setDiscipline] = useState('')
  const [department, setDepartment] = useState('')
  const [course, setCourse] = useState('')
  const [complexity, setComplexity] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const refresh = () => setAvailableTags(getAllTags())
    window.addEventListener('upp:projects-change', refresh)
    return () => window.removeEventListener('upp:projects-change', refresh)
  }, [])

  const departments = useMemo(() => getDepartments(discipline), [discipline])
  const courseOptions = useMemo(() => getCourses(discipline, department), [discipline, department])

  const safeCourse = courseOptions.includes(course) ? course : ''

  const tagSuggestions = useMemo(() => {
    const query = tagQuery.trim().toLowerCase()
    if (!query) return []
    return availableTags
      .filter((tag) => tag.includes(query) && !selectedTags.includes(tag))
      .slice(0, 6)
  }, [tagQuery, availableTags, selectedTags])

  function addTag(rawTag) {
    const value = rawTag.trim().toLowerCase()
    if (!value) return
    setSelectedTags((prev) => (prev.includes(value) ? prev : [...prev, value]))
    setAvailableTags((prev) => (prev.includes(value) ? prev : [...prev, value].sort()))
    setTagQuery('')
  }

  function removeTag(tag) {
    setSelectedTags((prev) => prev.filter((item) => item !== tag))
  }

  function handleTagInputKeyDown(event) {
    if (event.key === 'Enter' || event.key === ',' || event.key === 'Tab') {
      if (tagQuery.trim()) {
        event.preventDefault()
        addTag(tagQuery)
      }
    } else if (event.key === 'Backspace' && !tagQuery) {
      setSelectedTags((prev) => prev.slice(0, -1))
    }
  }

  function addAttachment() {
    if (!attachmentDraft.name.trim() || !attachmentDraft.url.trim()) {
      setError('Provide both attachment title and link before adding.')
      return
    }
    setError('')
    setAttachments((prev) => ([
      ...prev,
      {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        name: attachmentDraft.name.trim(),
        url: attachmentDraft.url.trim(),
        type: attachmentDraft.type,
      },
    ]))
    setAttachmentDraft({
      id: '',
      name: '',
      url: '',
      type: attachmentDraft.type,
    })
  }

  function removeAttachment(id) {
    setAttachments((prev) => prev.filter((item) => item.id !== id))
  }

  function onSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!title.trim()) {
      setError('Give your project a title that pops.')
      return
    }
    if (!description.trim()) {
      setError('Share a short description so peers understand the build.')
      return
    }
    if (!selectedTags.length) {
      setError('Select at least one focus tag so peers can discover it.')
      return
    }

    const project = {
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      createdAt: new Date().toISOString(),
      title: title.trim(),
      description: description.trim(),
      tags: selectedTags,
      repoUrl: repoUrl.trim() || null,
      demoUrl: demoUrl.trim() || null,
      media: {
        videoUrl: videoUrl.trim() || '',
        attachments,
      },
      category: {
        discipline,
        department,
        course: course.trim(),
      },
      complexity: complexity || 'unspecified',
      owner: user ? { id: user.id, name: user.fullName, avatarColor: user.avatarColor } : null,
      comments: [],
      ratings: [],
    }

    addProject(project)
    setSuccess('Project submitted. Redirecting to detail view…')

    setTimeout(() => {
      navigate(`/projects/${project.id}`)
    }, 800)
  }

  return (
    <div className="submit-page">
      <div className="page-header">
        <Link to="/" className="back-link">← Back to catalog</Link>
        <h1 className="page-title">Publish your build</h1>
        <p className="page-subtitle">
          Showcase coursework, hackathon wins, and passion projects to inspire other students and invite
          collaboration.
        </p>
      </div>

      <form className="form-grid" onSubmit={onSubmit}>
        <section className="form-section">
          <h2 className="form-section-title">Project overview</h2>
          {error && <div className="error" role="alert">{error}</div>}
          {success && <div className="success" role="status">{success}</div>}
          <div className="field">
            <span className="field-label">Title</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Campus Navigation AR" />
          </div>
          <div className="field">
            <span className="field-label">Description</span>
            <textarea
              rows={6}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Outline the problem, tech stack, and who this project is for."
            />
          </div>
          <div className="field">
            <span className="field-label">Focus tags</span>
            <div className="tag-input">
              <div className="tag-rail">
                {selectedTags.map((tag) => (
                  <button key={tag} type="button" className="chip chip-pill" onClick={() => removeTag(tag)}>
                    #{tag} ✕
                  </button>
                ))}
              </div>
              <input
                value={tagQuery}
                onChange={(event) => setTagQuery(event.target.value)}
                onKeyDown={handleTagInputKeyDown}
                placeholder="Add or create tags"
              />
              {tagSuggestions.length > 0 && (
                <div className="tag-suggestions">
                  {tagSuggestions.map((tag) => (
                    <button key={tag} type="button" onClick={() => addTag(tag)}>
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="form-section">
          <h2 className="form-section-title">Links & resources</h2>
          <div className="row">
            <div className="field">
              <span className="field-label">Repository</span>
              <input
                value={repoUrl}
                onChange={(event) => setRepoUrl(event.target.value)}
                placeholder="https://github.com/upp/projects/platform"
              />
            </div>
            <div className="field">
              <span className="field-label">Live demo</span>
              <input
                value={demoUrl}
                onChange={(event) => setDemoUrl(event.target.value)}
                placeholder="https://demo.upp.edu/platform"
              />
            </div>
          </div>
          <div className="field">
            <span className="field-label">Owner</span>
            <input value={user?.fullName ?? 'Anonymous'} readOnly disabled />
          </div>
          <div className="field">
            <span className="field-label">Video demo</span>
            <input
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
              placeholder="https://youtu.be/demo"
            />
          </div>
          <div className="field">
            <span className="field-label">Project files</span>
            <div className="attachment-grid">
              <div className="attachment-row">
                <input
                  value={attachmentDraft.name}
                  onChange={(event) => setAttachmentDraft((prev) => ({ ...prev, name: event.target.value }))}
                  placeholder="Design doc, pitch deck..."
                />
                <input
                  value={attachmentDraft.url}
                  onChange={(event) => setAttachmentDraft((prev) => ({ ...prev, url: event.target.value }))}
                  placeholder="https://docs.google.com/..."
                />
                <select
                  value={attachmentDraft.type}
                  onChange={(event) => setAttachmentDraft((prev) => ({ ...prev, type: event.target.value }))}
                >
                  {RESOURCE_TYPES.map((resource) => (
                    <option key={resource.id} value={resource.id}>{resource.label}</option>
                  ))}
                </select>
                <button type="button" className="btn primary" onClick={addAttachment}>Add</button>
              </div>
              {attachments.length > 0 && (
                <ul className="attachment-list">
                  {attachments.map((item) => (
                    <li key={item.id}>
                      <span>{item.name}</span>
                      <span>{item.type}</span>
                      <a href={item.url} target="_blank" rel="noreferrer">Open</a>
                      <button type="button" onClick={() => removeAttachment(item.id)}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section className="form-section">
          <h2 className="form-section-title">Academic context</h2>
          <div className="field">
            <span className="field-label">Discipline</span>
            <select
              value={discipline}
              onChange={(event) => {
                const nextDiscipline = event.target.value
                setDiscipline(nextDiscipline)
                setDepartment('')
                setCourse('')
              }}
            >
              <option value="">Select discipline</option>
              {DISCIPLINES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Department</span>
            <select
              value={department}
              onChange={(event) => {
                setDepartment(event.target.value)
                setCourse('')
              }}
              disabled={!discipline}
            >
              <option value="">Select department</option>
              {departments.map((item) => (
                <option key={item.id} value={item.label}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Course</span>
            {courseOptions.length > 0 ? (
              <select value={safeCourse} onChange={(event) => setCourse(event.target.value)}>
                <option value="">Select course</option>
                {courseOptions.map((entry) => (
                  <option key={entry} value={entry}>{entry}</option>
                ))}
              </select>
            ) : (
              <select
                value={safeCourse}
                onChange={(event) => setCourse(event.target.value)}
                disabled={!department}
              />
            )}
          </div>
          <div className="field">
            <span className="field-label">Complexity</span>
            <select value={complexity} onChange={(event) => setComplexity(event.target.value)}>
              <option value="">Select complexity</option>
              {COMPLEXITY_LEVELS.map((level) => (
                <option key={level.id} value={level.id}>{level.label}</option>
              ))}
            </select>
          </div>
        </section>

        <section className="form-section">
          <h2 className="form-section-title">Preview links</h2>
          <div className="field">
            <span className="field-label">Owner</span>
            <input value={user?.fullName ?? 'Anonymous'} readOnly disabled />
          </div>
        </section>

        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={() => navigate('/projects')}>Cancel</button>
          <button type="submit" className="btn primary">Publish project</button>
        </div>
      </form>
    </div>
  )
}
