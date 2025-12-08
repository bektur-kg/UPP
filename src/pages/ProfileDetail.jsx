import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { DISCIPLINES } from '../constants/catalog.js'
import { getProjectsByOwner } from '../api/storage.js'

function findDiscipline(disciplineId) {
  return DISCIPLINES.find((item) => item.id === disciplineId) || null
}

function findDepartment(disciplineId, departmentLabel) {
  const discipline = findDiscipline(disciplineId)
  if (!discipline) return null
  return discipline.departments.find((department) => department.label === departmentLabel) || null
}

function toCommaSeparated(list = []) {
  return Array.isArray(list) ? list.join(', ') : ''
}

function toArray(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function useProjects(ownerId) {
  const [projects, setProjects] = useState(() => (ownerId ? getProjectsByOwner(ownerId) : []))

  useEffect(() => {
    if (!ownerId) return
    const refresh = () => setProjects(getProjectsByOwner(ownerId))
    refresh()
    window.addEventListener('upp:projects-change', refresh)
    return () => window.removeEventListener('upp:projects-change', refresh)
  }, [ownerId])

  return projects
}

function AvgRating({ project }) {
  const ratings = project?.ratings || []
  const avg = ratings.length
    ? ratings.reduce((sum, entry) => sum + (entry.value ?? entry), 0) / ratings.length
    : 0
  return (
    <span className="profile-project__stat">⭐ {avg.toFixed(1)} ({ratings.length})</span>
  )
}

export default function ProfileDetail() {
  const { id } = useParams()
  const { users, user: currentUser, updateProfile: mutateProfile } = useAuth()
  const profileUser = useMemo(() => users.find((student) => student?.id === id) || null, [users, id])
  const projects = useProjects(id)
  const isOwner = currentUser?.id === id

  const [isEditing, setIsEditing] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const [form, setForm] = useState(() => ({
    fullName: profileUser?.fullName || '',
    headline: profileUser?.profile?.headline || '',
    bio: profileUser?.profile?.bio || '',
    discipline: profileUser?.profile?.academic?.discipline || '',
    department: profileUser?.profile?.academic?.department || '',
    course: profileUser?.profile?.academic?.course || '',
    year: profileUser?.profile?.academic?.year || '',
    skills: toCommaSeparated(profileUser?.profile?.skills),
    interests: toCommaSeparated(profileUser?.profile?.interests),
    email: profileUser?.profile?.contact?.email || profileUser?.email || '',
    phone: profileUser?.profile?.contact?.phone || '',
    website: profileUser?.profile?.contact?.website || '',
    github: profileUser?.profile?.contact?.github || '',
    linkedin: profileUser?.profile?.contact?.linkedin || '',
  }))

  useEffect(() => {
    const syncForm = () => setForm({
      fullName: profileUser?.fullName || '',
      headline: profileUser?.profile?.headline || '',
      bio: profileUser?.profile?.bio || '',
      discipline: profileUser?.profile?.academic?.discipline || '',
      department: profileUser?.profile?.academic?.department || '',
      course: profileUser?.profile?.academic?.course || '',
      year: profileUser?.profile?.academic?.year || '',
      skills: toCommaSeparated(profileUser?.profile?.skills),
      interests: toCommaSeparated(profileUser?.profile?.interests),
      email: profileUser?.profile?.contact?.email || profileUser?.email || '',
      phone: profileUser?.profile?.contact?.phone || '',
      website: profileUser?.profile?.contact?.website || '',
      github: profileUser?.profile?.contact?.github || '',
      linkedin: profileUser?.profile?.contact?.linkedin || '',
    })
    setTimeout(syncForm, 0)
  }, [profileUser])

  useEffect(() => {
    if (!profileUser && users.length > 0) {
      setTimeout(() => setError('Profile not found'), 0)
    }
  }, [profileUser, users.length])

  if (!profileUser) {
    return (
      <div className="profile-page">
        <div className="empty-state">
          <strong>Profile not found.</strong>
          <span>
            <Link className="back-link" to="/projects">← Back to catalog</Link>
          </span>
        </div>
      </div>
    )
  }

  const disciplineMeta = findDiscipline(form.discipline)
  const departments = disciplineMeta?.departments || []
  const courseSuggestions = findDepartment(form.discipline, form.department)?.courses || []

  async function handleSubmit(event) {
    event.preventDefault()
    if (!isOwner) return
    try {
      setError('')
      setStatus('')
      await mutateProfile({
        fullName: form.fullName,
        profile: {
          headline: form.headline,
          bio: form.bio,
          academic: {
            discipline: form.discipline,
            department: form.department,
            course: form.course,
            year: form.year,
          },
          skills: toArray(form.skills),
          interests: toArray(form.interests),
          contact: {
            email: form.email,
            phone: form.phone,
            website: form.website,
            github: form.github,
            linkedin: form.linkedin,
          },
        },
      })
      setStatus('Profile updated')
      setIsEditing(false)
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      setError(err?.message === 'not_authenticated' ? 'You need to sign in again.' : 'Could not update profile.')
    }
  }

  function handleDisciplineChange(value) {
    setForm((prev) => ({
      ...prev,
      discipline: value,
      department: '',
      course: '',
    }))
  }

  function handleInputChange(field, value) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  return (
    <div className="profile-page">
      <header className="profile-hero">
        <div className="profile-hero__top">
          <Avatar name={profileUser.fullName} color={profileUser.avatarColor} size={86} />
          <div>
            <h1 className="page-title">{profileUser.fullName}</h1>
            {profileUser.profile?.headline && (
              <p className="profile-hero__headline">{profileUser.profile.headline}</p>
            )}
          </div>
          <div className="profile-hero__actions">
            <Link to="/projects" className="btn ghost">Back to catalog</Link>
            {isOwner && (
              <button type="button" className="btn primary" onClick={() => setIsEditing((prev) => !prev)}>
                {isEditing ? 'Cancel edit' : 'Edit profile'}
              </button>
            )}
          </div>
        </div>
        <div className="profile-hero__meta">
          {profileUser.profile?.academic?.discipline && (
            <span className="chip">
              {disciplineMeta?.label || profileUser.profile.academic.discipline}
            </span>
          )}
          {profileUser.profile?.academic?.department && (
            <span className="chip">{profileUser.profile.academic.department}</span>
          )}
          {profileUser.profile?.academic?.course && (
            <span className="chip">{profileUser.profile.academic.course}</span>
          )}
          {profileUser.profile?.academic?.year && (
            <span className="chip">Year {profileUser.profile.academic.year}</span>
          )}
          <span className="chip">
            {projects.length} project{projects.length === 1 ? '' : 's'}
          </span>
        </div>
      </header>

      {profileUser.profile?.bio && (
        <section className="profile-section">
          <h2 className="profile-section__title">About</h2>
          <p className="profile-section__body">{profileUser.profile.bio}</p>
        </section>
      )}

      <section className="profile-section">
        <h2 className="profile-section__title">Contact</h2>
        <div className="profile-contact">
          {profileUser.profile?.contact?.email && (
            <a href={`mailto:${profileUser.profile.contact.email}`}>{profileUser.profile.contact.email}</a>
          )}
          {profileUser.profile?.contact?.phone && <span>{profileUser.profile.contact.phone}</span>}
          {profileUser.profile?.contact?.website && (
            <a href={profileUser.profile.contact.website} target="_blank" rel="noreferrer">Website</a>
          )}
          {profileUser.profile?.contact?.github && (
            <a href={profileUser.profile.contact.github} target="_blank" rel="noreferrer">GitHub</a>
          )}
          {profileUser.profile?.contact?.linkedin && (
            <a href={profileUser.profile.contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          )}
        </div>
      </section>

      {(profileUser.profile?.skills?.length || profileUser.profile?.interests?.length) && (
        <section className="profile-section">
          <div className="profile-section__header">
            {profileUser.profile?.skills?.length > 0 && <h3>Skills</h3>}
            {profileUser.profile?.interests?.length > 0 && <h3>Interests</h3>}
          </div>
          <div className="profile-section__chips">
            {(profileUser.profile?.skills || []).map((skill) => (
              <span key={skill} className="chip chip-pill">#{skill}</span>
            ))}
            {(profileUser.profile?.interests || []).map((interest) => (
              <span key={interest} className="chip">{interest}</span>
            ))}
          </div>
        </section>
      )}

      {isOwner && isEditing && (
        <section className="profile-editor">
          <h2 className="profile-section__title">Edit profile</h2>
          {error && <div className="error" role="alert">{error}</div>}
          {status && <div className="success" role="status">{status}</div>}
          <form className="form-grid" onSubmit={handleSubmit}>
            <section className="form-section">
              <h3 className="form-section-title">Basics</h3>
              <div className="field">
                <span className="field-label">Full name</span>
                <input value={form.fullName} onChange={(event) => handleInputChange('fullName', event.target.value)} />
              </div>
              <div className="field">
                <span className="field-label">Headline</span>
                <input
                  value={form.headline}
                  onChange={(event) => handleInputChange('headline', event.target.value)}
                  placeholder="AI researcher and full-stack engineer"
                />
              </div>
              <div className="field">
                <span className="field-label">Bio</span>
                <textarea
                  rows={5}
                  value={form.bio}
                  onChange={(event) => handleInputChange('bio', event.target.value)}
                  placeholder="Share your mission, experience, and aspirations..."
                />
              </div>
            </section>

            <section className="form-section">
              <h3 className="form-section-title">Academic profile</h3>
              <div className="field">
                <span className="field-label">Discipline</span>
                <select value={form.discipline} onChange={(event) => handleDisciplineChange(event.target.value)}>
                  <option value="">Select discipline</option>
                  {DISCIPLINES.map((discipline) => (
                    <option key={discipline.id} value={discipline.id}>{discipline.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <span className="field-label">Department</span>
                <select
                  value={form.department}
                  onChange={(event) => handleInputChange('department', event.target.value)}
                  disabled={!departments.length}
                >
                  <option value="">Select department</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.label}>{department.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <span className="field-label">Course</span>
                {courseSuggestions.length > 0 ? (
                  <select value={form.course} onChange={(event) => handleInputChange('course', event.target.value)}>
                    <option value="">Select course</option>
                    {courseSuggestions.map((course) => (
                      <option key={course} value={course}>{course}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={form.course}
                    onChange={(event) => handleInputChange('course', event.target.value)}
                    placeholder="Course name"
                  />
                )}
              </div>
              <div className="field">
                <span className="field-label">Academic year</span>
                <input
                  value={form.year}
                  onChange={(event) => handleInputChange('year', event.target.value)}
                  placeholder="e.g. 3"
                />
              </div>
            </section>

            <section className="form-section">
              <h3 className="form-section-title">Expertise & interests</h3>
              <div className="field">
                <span className="field-label">Skills</span>
                <input
                  value={form.skills}
                  onChange={(event) => handleInputChange('skills', event.target.value)}
                  placeholder="react, python, security, devops"
                />
              </div>
              <div className="field">
                <span className="field-label">Interests</span>
                <input
                  value={form.interests}
                  onChange={(event) => handleInputChange('interests', event.target.value)}
                  placeholder="hackathons, research, UI/UX"
                />
              </div>
            </section>

            <section className="form-section">
              <h3 className="form-section-title">Contact</h3>
              <div className="field">
                <span className="field-label">Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => handleInputChange('email', event.target.value)}
                  placeholder="student@upp.edu"
                />
              </div>
              <div className="field">
                <span className="field-label">Phone</span>
                <input
                  value={form.phone}
                  onChange={(event) => handleInputChange('phone', event.target.value)}
                  placeholder="+7 777 777 77 77"
                />
              </div>
              <div className="row">
                <div className="field">
                  <span className="field-label">Website</span>
                  <input
                    value={form.website}
                    onChange={(event) => handleInputChange('website', event.target.value)}
                    placeholder="https://portfolio.me"
                  />
                </div>
                <div className="field">
                  <span className="field-label">GitHub</span>
                  <input
                    value={form.github}
                    onChange={(event) => handleInputChange('github', event.target.value)}
                    placeholder="https://github.com/username"
                  />
                </div>
              </div>
              <div className="field">
                <span className="field-label">LinkedIn</span>
                <input
                  value={form.linkedin}
                  onChange={(event) => handleInputChange('linkedin', event.target.value)}
                  placeholder="https://linkedin.com/in/username"
                />
              </div>
            </section>

            <div className="form-actions">
              <button type="button" className="btn ghost" onClick={() => setIsEditing(false)}>Cancel</button>
              <button type="submit" className="btn primary">Save profile</button>
            </div>
          </form>
        </section>
      )}

      <section className="profile-section">
        <div className="profile-section__header">
          <h2>Project portfolio</h2>
          {isOwner && (
            <Link to="/submit" className="btn ghost">Add project</Link>
          )}
        </div>
        {projects.length === 0 ? (
          <div className="empty-state">
            <strong>No projects published yet.</strong>
            {isOwner ? (
              <span>
                Ready to publish?{' '}
                <Link className="back-link" to="/submit">Submit your first project →</Link>
              </span>
            ) : (
              <span>This student has not published any projects yet.</span>
            )}
          </div>
        ) : (
          <div className="catalog-grid">
            {projects.map((project) => (
              <article key={project.id} className="project-card profile-project">
                <Link to={`/projects/${project.id}`} className="project-card__title">{project.title}</Link>
                {project.description && (
                  <p className="project-card__excerpt">{project.description.slice(0, 160)}{project.description.length > 160 ? '…' : ''}</p>
                )}
                <div className="profile-project__meta">
                  <AvgRating project={project} />
                  <span className="profile-project__stat">💬 {project.comments?.length || 0}</span>
                  {project.complexity && project.complexity !== 'unspecified' && (
                    <span className="profile-project__stat">Complexity: {project.complexity}</span>
                  )}
                </div>
                <div className="project-card__tags">
                  {(project.tags || []).map((tag) => (
                    <span key={tag} className="chip chip-pill">#{tag}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
