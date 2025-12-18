const KEY = 'upp_projects'

function read() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function write(list) {
  localStorage.setItem(KEY, JSON.stringify(list))
  emitProjectsChange(list)
}

function emitProjectsChange(payload) {
  if (typeof window !== 'undefined') {
    const event = new CustomEvent('upp:projects-change', { detail: payload })
    window.dispatchEvent(event)
  }
}

function normalizeRatings(ratings = []) {
  return ratings.map((entry) => {
    if (entry && typeof entry === 'object') return entry
    return { value: Number(entry) || 0 }
  }).filter((entry) => !Number.isNaN(entry.value))
}

function ensureArray(source) {
  return Array.isArray(source) ? source : []
}

function normalizeTags(tags = []) {
  const items = ensureArray(tags)
    .map((tag) => (typeof tag === 'string' ? tag.trim().toLowerCase() : ''))
    .filter(Boolean)
  return Array.from(new Set(items))
}

function normalizeProject(project) {
  const base = {
    id: project.id,
    owner: project.owner || null,
    createdAt: project.createdAt || new Date().toISOString(),
    updatedAt: project.updatedAt || project.createdAt || new Date().toISOString(),
    title: project.title?.trim() || 'Untitled project',
    description: project.description?.trim() || '',
    repoUrl: project.repoUrl?.trim() || '',
    demoUrl: project.demoUrl?.trim() || '',
    category: {
      discipline: project.category?.discipline || '',
      department: project.category?.department || '',
      course: project.category?.course || '',
    },
    complexity: project.complexity || 'unspecified',
    tags: normalizeTags(project.tags),
    resources: ensureArray(project.resources).map((resource) => ({
      id: resource.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      label: resource.label?.trim() || 'Resource',
      type: resource.type || 'link',
      url: resource.url || '',
    })),
    media: {
      videoUrl: project.media?.videoUrl?.trim?.() || project.videoUrl?.trim?.() || '',
      attachments: ensureArray(project.media?.attachments || project.attachments).map((attachment) => ({
        id: attachment.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        name: attachment.name?.trim() || attachment.label?.trim() || 'Attachment',
        type: attachment.type || 'file',
        url: attachment.url?.trim() || '',
      })),
    },
    comments: ensureArray(project.comments),
    ratings: normalizeRatings(project.ratings),
  }
  return base
}

export function getProjects() {
  return read()
}

export function getProjectById(id) {
  return read().find((p) => String(p.id) === String(id)) || null
}

export function addProject(project) {
  const list = read()
  list.unshift(normalizeProject({
    comments: [],
    ratings: [],
    ...project,
  }))
  write(list)
  return project
}

export function updateProject(updated) {
  const list = read()
  const i = list.findIndex((p) => String(p.id) === String(updated.id))
  if (i !== -1) {
    list[i] = normalizeProject({
      ...list[i],
      ...updated,
      id: list[i].id,
      createdAt: list[i].createdAt,
      owner: updated.owner || list[i].owner,
      comments: list[i].comments,
      ratings: list[i].ratings,
      updatedAt: new Date().toISOString(),
    })
    write(list)
    return list[i]
  }
  return null
}

export function addComment(projectId, comment) {
  const list = read()
  const i = list.findIndex((p) => String(p.id) === String(projectId))
  if (i === -1) return null
  const proj = list[i]
  proj.comments = [...(proj.comments || []), {
    id: comment.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text: comment.text?.trim() || '',
    author: comment.author || null,
    createdAt: comment.createdAt || new Date().toISOString(),
  }]
  write(list)
  return comment
}

export function addRating(projectId, rating) {
  const list = read()
  const i = list.findIndex((p) => String(p.id) === String(projectId))
  if (i === -1) return null
  const proj = list[i]
  const normalized = normalizeRatings(proj.ratings)
  if (proj.owner?.id && rating.userId && proj.owner.id === rating.userId) {
    throw new Error('cannot_rate_own_project')
  }
  if (rating.userId) {
    const existing = normalized.findIndex((entry) => entry.userId === rating.userId)
    if (existing >= 0) {
      normalized[existing] = { ...normalized[existing], ...rating }
    } else {
      normalized.push(rating)
    }
  } else {
    normalized.push(rating)
  }
  proj.ratings = normalized
  write(list)
  return rating
}

export function getAllTags() {
  const set = new Set()
  for (const p of read()) {
    ;(p.tags || []).forEach((t) => set.add(t))
  }
  return Array.from(set).sort()
}

export function getProjectsByOwner(ownerId) {
  return read().filter((project) => project.owner?.id === ownerId)
}

export function deleteProject(projectId) {
  const list = read()
  const next = list.filter((project) => String(project.id) !== String(projectId))
  write(next)
  return list.length !== next.length
}

export function deleteComment(projectId, commentId) {
  const list = read()
  const index = list.findIndex((project) => String(project.id) === String(projectId))
  if (index === -1) return false
  const originalComments = ensureArray(list[index].comments)
  const nextComments = originalComments.filter((comment) => String(comment.id) !== String(commentId))
  if (nextComments.length === originalComments.length) return false
  list[index].comments = nextComments
  write(list)
  return true
}

