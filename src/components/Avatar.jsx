import './Avatar.css'

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? '?'
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function Avatar({ name = 'Anonymous', color = '#0f172a', size = 36 }) {
  const style = {
    '--avatar-bg': color,
    '--avatar-size': `${size}px`,
  }

  return (
    <span className="avatar" style={style} title={name}>
      {getInitials(name)}
    </span>
  )
}
