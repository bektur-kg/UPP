import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import { DISCIPLINES } from '../constants/catalog.js'
import { getProjectsByOwner } from '../api/storage.js'

function disciplineOptions() {
  return DISCIPLINES.map((discipline) => ({
    value: discipline.id,
    label: discipline.label,
  }))
}

function findDisciplineMeta(disciplineId) {
  const discipline = DISCIPLINES.find((entry) => entry.id === disciplineId)
  if (!discipline) return null
  return discipline
}

export default function Profiles() {
  const navigate = useNavigate()
  const { users, user: currentUser } = useAuth()
  const [query, setQuery] = useState('')
  const [disciplineFilter, setDisciplineFilter] = useState('')
  const [projectsMap, setProjectsMap] = useState({})

  const refreshProjects = useCallback(() => {
    const map = {}
    users.forEach((student) => {
      if (!student) return
      map[student.id] = getProjectsByOwner(student.id)
    })
    setProjectsMap(map)
  }, [users])

  useEffect(() => {
    setTimeout(refreshProjects, 0)
    const handler = () => refreshProjects()
    window.addEventListener('upp:projects-change', handler)
    return () => window.removeEventListener('upp:projects-change', handler)
  }, [refreshProjects])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return users
      .filter(Boolean)
      .filter((student) => {
        const profile = student.profile || {}
        const haystack = [
          student.fullName,
          profile.headline,
          profile.bio,
          profile.academic?.discipline,
          profile.academic?.department,
          profile.academic?.course,
          ...(profile.skills || []),
          ...(profile.interests || []),
        ]
          .join(' ')
          .toLowerCase()
        const matchesQuery = q === '' || haystack.includes(q)
        const matchesDiscipline =
          !disciplineFilter || profile.academic?.discipline === disciplineFilter
        return matchesQuery && matchesDiscipline
      })
  }, [users, query, disciplineFilter])

  return (
    <div className="profiles-page">
      <header className="page-header">
        <div className="page-header__top">
          <h1 className="page-title">Student profiles</h1>
          {currentUser && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => navigate(`/profiles/${currentUser.id}`)}
            >
              View my profile
            </button>
          )}
        </div>
        <p className="page-subtitle">
          Explore peers by discipline, discover collaborators, and browse their published projects.
        </p>
      </header>

      <section className="panel">
        <div className="filter-grid">
          <div className="field">
            <span className="field-label">Search</span>
            <input
              type="search"
              placeholder="AI, cybersecurity, React, mobile..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="field">
            <span className="field-label">Discipline</span>
            <select
              value={disciplineFilter}
              onChange={(event) => setDisciplineFilter(event.target.value)}
            >
              <option value="">All disciplines</option>
              {disciplineOptions().map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="profiles-grid">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <strong>No students found.</strong>
            <span>Try adjusting your filters or search keywords.</span>
          </div>
        ) : (
          filtered.map((student) => {
            const profile = student.profile || {}
            const meta = findDisciplineMeta(profile.academic?.discipline)
            const projects = projectsMap[student.id] || []
            const projectCount = projects.length
            const highlightSkills = (profile.skills || []).slice(0, 4)
            return (
              <article key={student.id} className="profile-card">
                <Link to={`/profiles/${student.id}`} className="profile-card__link" aria-label={student.fullName}>
                  <Avatar name={student.fullName} color={student.avatarColor} size={64} />
                  <div className="profile-card__body">
                    <h2>{student.fullName}</h2>
                    {profile.headline && <p className="profile-card__headline">{profile.headline}</p>}
                    <div className="profile-card__meta">
                      {meta && <span className="chip">{meta.label}</span>}
                      {profile.academic?.department && (
                        <span className="chip">{profile.academic.department}</span>
                      )}
                      <span className="chip">{projectCount} project{projectCount === 1 ? '' : 's'}</span>
                    </div>
                    {highlightSkills.length > 0 && (
                      <div className="profile-card__skills">
                        {highlightSkills.map((skill) => (
                          <span key={skill} className="chip chip-pill">
                            #{skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              </article>
            )
          })
        )}
      </section>
    </div>
  )
}
