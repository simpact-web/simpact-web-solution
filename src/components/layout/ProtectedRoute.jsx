// ═══════════════════════════════════════════════════════════
// Route protégée — redirige vers /login si non connecté
// Vérifie aussi le rôle si spécifié
// ═══════════════════════════════════════════════════════════
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { ROLES } from '@/constants'
import Spinner from '@/components/ui/Spinner'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, role, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spinner size={40} />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Redirige les clients vers le portail, les autres vers le dashboard
    return <Navigate to={role === ROLES.CLIENT ? '/portal' : '/dashboard'} replace />
  }

  return children
}
