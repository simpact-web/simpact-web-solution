import { useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { NAV_ITEMS, CLIENT_NAV_ITEMS, ROLE_LABELS } from '@/constants'
import { Bell } from 'lucide-react'

// Derive the page title from the current route path
function usePageTitle() {
  const { pathname } = useLocation()
  const allItems = [...NAV_ITEMS, ...CLIENT_NAV_ITEMS]
  const match = allItems.find(item => item.path === pathname)
  return match?.label || ''
}

export default function Topbar() {
  const { user, role } = useAuth()
  const title = usePageTitle()

  return (
    <header className="topbar">
      <h2 className="topbar-title">{title}</h2>
      <div className="topbar-actions">
        <button className="btn btn-outline btn-sm" aria-label="Notifications">
          <Bell size={16} />
        </button>
        <div className="user-chip">
          <span className="avatar" role="img" aria-label="Avatar">
            {user?.avatar || '?'}
          </span>
          <span>{user?.name}</span>
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
            {ROLE_LABELS[role]}
          </span>
        </div>
      </div>
    </header>
  )
}
