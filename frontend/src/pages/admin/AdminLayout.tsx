import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function AdminLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-black">
      <header className="bg-zinc-950 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link to="/admin" className="text-xl font-bold text-white tracking-tight">
            DCMP <span className="text-zinc-500 font-normal text-sm">Admin</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/admin/data" className="text-sm text-zinc-400 hover:text-white transition-colors">Data</Link>
            <Link to="/" className="text-sm text-zinc-400 hover:text-white transition-colors">View Site</Link>
            <button onClick={handleLogout} className="text-sm text-zinc-500 hover:text-red-400 transition-colors">
              Sign Out
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
