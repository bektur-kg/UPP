import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="gate">
        <div className="gate-card">
          <p>Loading your session…</p>
        </div>
      </div>
    )
  }

  if (!user) {
    const params = new URLSearchParams({
      mode: 'signin',
      redirect: location.pathname + location.search,
    })
    return <Navigate to={`/auth?${params.toString()}`} replace />
  }

  return children
}
