// ═══════════════════════════════════════════════════════════
// SIMPACT ERP v2 — Application principale & Routing
// ═══════════════════════════════════════════════════════════
import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { ToastProvider } from '@/contexts/ToastContext'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import AppLayout from '@/components/layout/AppLayout'
import Spinner from '@/components/ui/Spinner'
import { ROLES } from '@/constants'

// Pages — lazy loaded pour réduire la taille du bundle initial
const LoginPage        = lazy(() => import('@/pages/LoginPage'))
const DashboardPage    = lazy(() => import('@/pages/DashboardPage'))
const OrdersPage       = lazy(() => import('@/pages/OrdersPage'))
const ClientsPage      = lazy(() => import('@/pages/ClientsPage'))
const ConfiguratorPage = lazy(() => import('@/pages/ConfiguratorPage'))
const StockPage        = lazy(() => import('@/pages/StockPage'))
const ReportingPage    = lazy(() => import('@/pages/ReportingPage'))
const MessagesPage     = lazy(() => import('@/pages/MessagesPage'))
const CostsPage        = lazy(() => import('@/pages/CostsPage'))
const AdminPage        = lazy(() => import('@/pages/AdminPage'))
const PortalPage       = lazy(() => import('@/pages/PortalPage'))

const PageLoader = (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
    <Spinner size={40} />
  </div>
)

function AppRoutes() {
  const { isAuthenticated, isClient, loading } = useAuth()

  // Wait for auth to initialise before rendering any routes.
  // Without this guard the catch-all route fires immediately and redirects
  // authenticated users to /login on every hard refresh.
  if (loading) return PageLoader

  return (
    <Suspense fallback={PageLoader}>
      <Routes>
        {/* Login public */}
        <Route path="/login" element={
          isAuthenticated
            ? <Navigate to={isClient ? '/portal' : '/dashboard'} replace />
            : <LoginPage />
        } />

        {/* Routes internes (superadmin + team) */}
        <Route element={
          <ProtectedRoute allowedRoles={[ROLES.SUPERADMIN, ROLES.TEAM]}>
            <AppLayout />
          </ProtectedRoute>
        }>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/configurator" element={<ConfiguratorPage />} />
          <Route path="/stock" element={<StockPage />} />
          <Route path="/messages" element={<MessagesPage />} />
        </Route>

        {/* Routes admin uniquement */}
        <Route element={
          <ProtectedRoute allowedRoles={[ROLES.SUPERADMIN]}>
            <AppLayout />
          </ProtectedRoute>
        }>
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/reporting" element={<ReportingPage />} />
          <Route path="/costs" element={<CostsPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Route>

        {/* Routes portail client */}
        <Route element={
          <ProtectedRoute allowedRoles={[ROLES.CLIENT]}>
            <AppLayout />
          </ProtectedRoute>
        }>
          <Route path="/portal" element={<PortalPage />} />
          <Route path="/portal/quote" element={<ConfiguratorPage />} />
          <Route path="/portal/messages" element={<MessagesPage />} />
        </Route>

        {/* Redirection par défaut */}
        <Route path="*" element={
          <Navigate to={isAuthenticated ? (isClient ? '/portal' : '/dashboard') : '/login'} replace />
        } />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
