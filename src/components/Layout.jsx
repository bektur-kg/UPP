import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from './Avatar.jsx'

const links = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'Projects' },
  { to: '/submit', label: 'Submit Project', protected: true },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()

  return (
    <div className="shell">
      <header className="masthead">
        <div className="brandmark">
          <Link to="/">
            <span className="brand-logo">UPP</span>
            <span className="brand-copy">University Projects Platform</span>
          </Link>
        </div>
        <nav className="primary-nav">
          {links.map((link) => {
            if (link.protected && !user) {
              return (
                <button key={link.to} type="button" className="nav-pill nav-pill--disabled" disabled>
                  {link.label}
                </button>
              )
            }
            if (link.disabled) {
              return (
                <button key={link.to} type="button" className="nav-pill nav-pill--disabled" disabled>
                  {link.label}
                </button>
              )
            }
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) => `nav-pill${isActive ? ' nav-pill--active' : ''}`}
              >
                {link.label}
              </NavLink>
            )
          })}
        </nav>
        <div className="account">
          {user ? (
            <div className="account-auth">
              <Link to={`/profiles/${user.id}`} className="account-profile">
                <Avatar name={user.fullName} color={user.avatarColor} size={42} />
                <div className="account-meta">
                  <span className="account-name">{user.fullName}</span>
                  <span className="account-role">{user.role === 'student' ? 'Student' : user.role}</span>
                </div>
              </Link>
              <button type="button" className="btn ghost" onClick={logout}>
                Sign out
              </button>
            </div>
          ) : (
            <div className="account-actions">
              <Link to="/auth?mode=signin" className="btn ghost">Sign in</Link>
              <Link to="/auth?mode=signup" className="btn primary">Create account</Link>
            </div>
          )}
        </div>
      </header>
      <main className="shell-body">{children}</main>
      <footer className="shell-footer">
        <div>
          <span className="brand-logo">UPP</span>
          <span>Peer showcase hub for IT faculty projects.</span>
        </div>
        <div className="footer-links">
          <a href="https://github.com" target="_blank" rel="noreferrer">Guidelines</a>
          <a href="https://github.com" target="_blank" rel="noreferrer">Handbook</a>
          <a href="mailto:projects@upp.edu">Contact</a>
        </div>
      </footer>
    </div>
  )
}
