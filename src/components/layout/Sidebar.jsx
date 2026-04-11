import { NavLink } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { NAV_ITEMS, CLIENT_NAV_ITEMS } from '@/constants'
import {
  LayoutDashboard, ClipboardList, Calculator, Package, Users,
  BarChart3, MessageSquare, Settings, Shield, LogOut,
} from 'lucide-react'

// Map des icônes par ID
const ICONS = {
  LayoutDashboard: <LayoutDashboard size={20} />,
  ClipboardList: <ClipboardList size={20} />,
  Calculator: <Calculator size={20} />,
  Package: <Package size={20} />,
  Users: <Users size={20} />,
  BarChart3: <BarChart3 size={20} />,
  MessageSquare: <MessageSquare size={20} />,
  Settings: <Settings size={20} />,
  Shield: <Shield size={20} />,
}

export default function Sidebar() {
  const { role, isClient, logout } = useAuth()
  const toast = useToast()

  const navItems = isClient ? CLIENT_NAV_ITEMS : NAV_ITEMS.filter(
    item => item.roles.includes(role)
  )

  async function handleLogout() {
    try {
      await logout()
    } catch (err) {
      toast.error('Erreur lors de la déconnexion : ' + err.message)
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1>SIMPACT</h1>
        <p>Imprimerie digitale</p>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <NavLink
            key={item.id}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <span className="icon">{ICONS[item.icon] || null}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-link" onClick={handleLogout}>
          <span className="icon"><LogOut size={20} /></span>
          Déconnexion
        </button>
      </div>
    </aside>
  )
}
