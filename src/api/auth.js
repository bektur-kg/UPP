const USERS_KEY = 'upp_users'
const SESSION_KEY = 'upp_session'

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function sanitize(user) {
  if (!user) return null
  const { password: _password, ...safe } = user
  return safe
}

function emit(eventName, payload) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName, { detail: payload }))
  }
}

function emitAuthChange(user) {
  emit('upp:auth-change', sanitize(user))
}

function emitProfileChange(user) {
  emit('upp:profile-change', sanitize(user))
}

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function buildColorSeed(value) {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash)
  }
  const hue = Math.abs(hash) % 360
  return `hsl(${hue} 65% 45%)`
}

function defaultProfile(email) {
  return {
    headline: '',
    bio: '',
    academic: {
      discipline: '',
      department: '',
      course: '',
      year: '',
    },
    skills: [],
    interests: [],
    contact: {
      email,
      phone: '',
      website: '',
      github: '',
      linkedin: '',
    },
  }
}

export function registerUser({ fullName, email, password }) {
  const trimmedName = fullName.trim()
  const trimmedEmail = email.trim().toLowerCase()
  if (!trimmedName) throw new Error('name_required')
  if (!trimmedEmail) throw new Error('email_required')
  if (!password.trim()) throw new Error('password_required')

  const users = readUsers()
  if (users.some((u) => u.email === trimmedEmail)) {
    throw new Error('account_exists')
  }

  const user = {
    id: generateId(),
    fullName: trimmedName,
    email: trimmedEmail,
    password: password.trim(),
    avatarColor: buildColorSeed(trimmedName || trimmedEmail),
    role: 'student',
    joinedAt: new Date().toISOString(),
    profile: defaultProfile(trimmedEmail),
  }

  users.push(user)
  writeUsers(users)
  localStorage.setItem(SESSION_KEY, user.id)
  emitAuthChange(user)
  emitProfileChange(user)
  return sanitize(user)
}

export function loginUser(email, password) {
  const trimmedEmail = email.trim().toLowerCase()
  const trimmedPassword = password.trim()
  const users = readUsers()
  const user = users.find((u) => u.email === trimmedEmail && u.password === trimmedPassword)
  if (!user) throw new Error('invalid_credentials')
  localStorage.setItem(SESSION_KEY, user.id)
  emitAuthChange(user)
  return sanitize(user)
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY)
  emitAuthChange(null)
}

export function getCurrentUser() {
  try {
    const sessionId = localStorage.getItem(SESSION_KEY)
    if (!sessionId) return null
    const users = readUsers()
    const user = users.find((u) => u.id === sessionId)
    return sanitize(user || null)
  } catch {
    return null
  }
}

export function getUserById(id) {
  const users = readUsers()
  const user = users.find((u) => u.id === id)
  return sanitize(user || null)
}

export function getAllUsers() {
  return readUsers().map(sanitize).filter(Boolean)
}

function mergeProfile(currentProfile = defaultProfile(''), updates = {}) {
  return {
    ...defaultProfile(currentProfile?.contact?.email || ''),
    ...currentProfile,
    ...updates,
    academic: {
      ...defaultProfile('').academic,
      ...(currentProfile?.academic || {}),
      ...(updates?.academic || {}),
    },
    contact: {
      ...defaultProfile(updates?.contact?.email || currentProfile?.contact?.email || '').contact,
      ...(currentProfile?.contact || {}),
      ...(updates?.contact || {}),
    },
    skills: Array.isArray(updates?.skills)
      ? updates.skills
      : Array.isArray(currentProfile?.skills)
        ? currentProfile.skills
        : [],
    interests: Array.isArray(updates?.interests)
      ? updates.interests
      : Array.isArray(currentProfile?.interests)
        ? currentProfile.interests
        : [],
  }
}

export function updateProfile(userId, payload) {
  const users = readUsers()
  const index = users.findIndex((u) => u.id === userId)
  if (index === -1) throw new Error('user_not_found')

  const current = users[index]
  const nextProfile = mergeProfile(current.profile, payload.profile)
  const nextUser = {
    ...current,
    fullName: payload.fullName?.trim() || current.fullName,
    avatarColor: payload.avatarColor || current.avatarColor,
    profile: nextProfile,
  }

  users[index] = nextUser
  writeUsers(users)
  emitAuthChange(nextUser)
  emitProfileChange(nextUser)
  return sanitize(nextUser)
}

export function updateContactEmail(userId, email) {
  const users = readUsers()
  const index = users.findIndex((u) => u.id === userId)
  if (index === -1) throw new Error('user_not_found')
  const trimmed = email.trim().toLowerCase()
  users[index] = {
    ...users[index],
    email: trimmed,
    profile: mergeProfile(users[index].profile, {
      contact: { email: trimmed },
    }),
  }
  writeUsers(users)
  emitAuthChange(users[index])
  emitProfileChange(users[index])
  return sanitize(users[index])
}

export function deleteUser(userId) {
  const users = readUsers()
  const next = users.filter((u) => u.id !== userId)
  writeUsers(next)
  const sessionId = localStorage.getItem(SESSION_KEY)
  if (sessionId === userId) {
    localStorage.removeItem(SESSION_KEY)
    emitAuthChange(null)
  }
  emitProfileChange(null)
}
