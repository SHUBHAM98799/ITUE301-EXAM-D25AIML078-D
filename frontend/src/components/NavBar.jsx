import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function NavBar() {
  const { user, token, role, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const home = role === 'doctor' ? '/doctor' : '/book'

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="site-header">
      <nav className="navigation" aria-label="Main navigation">
        <Link className="brand" to={token ? home : '/'}>
          <span className="brand-mark" aria-hidden="true">+</span>
          MediSlot
        </Link>
        {token && (
          <>
            <div className="nav-links">
              {role === 'doctor' ? (
                <Link to="/doctor" aria-current={pathname === '/doctor' ? 'page' : undefined}>Doctor Panel</Link>
              ) : (
                <>
                  <Link to="/book" aria-current={pathname === '/book' ? 'page' : undefined}>Book Appointment</Link>
                  <Link to="/my-appointments" aria-current={pathname === '/my-appointments' ? 'page' : undefined}>My Appointments</Link>
                </>
              )}
            </div>
            <div className="nav-account">
              <span>{user.name}</span>
              <button className="button-secondary" type="button" onClick={handleLogout}>Logout</button>
            </div>
          </>
        )}
      </nav>
    </header>
  )
}
