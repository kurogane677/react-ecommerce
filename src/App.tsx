import { Navigate, Route, Routes } from 'react-router'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { StorefrontLayout } from '@/components/layout/StorefrontLayout'
import { GuestOnly, RequireAuth, RequireRole } from '@/features/auth/components/RouteGuards'
import AdminCatalogPage from '@/pages/AdminCatalogPage'
import AdminRolesPage from '@/pages/AdminRolesPage'
import CatalogPage from '@/pages/CatalogPage'
import DashboardPage from '@/pages/DashboardPage'
import LoginPage from '@/pages/LoginPage'
import MembershipPaymentFinishPage from '@/pages/MembershipPaymentFinishPage'
import MembershipPaymentSimulatorPage from '@/pages/MembershipPaymentSimulatorPage'
import RegisterPage from '@/pages/RegisterPage'

function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        {/* Full-page stand-in for the Midtrans page, used while membership payments are mocked */}
        <Route path="/membership/payment/simulator" element={<MembershipPaymentSimulatorPage />} />
        <Route element={<AdminLayout />}>
          <Route path="/" element={<DashboardPage />} />
          {/* Midtrans redirects here after payment (finish URL) */}
          <Route path="/membership/payment/finish" element={<MembershipPaymentFinishPage />} />
          <Route element={<RequireRole roles={['SELLER', 'ADMIN']} />}>
            <Route path="/admin/catalog" element={<AdminCatalogPage />} />
          </Route>
          <Route element={<RequireRole roles={['ADMIN']} />}>
            <Route path="/admin/roles" element={<AdminRolesPage />} />
          </Route>
        </Route>
      </Route>
      <Route element={<StorefrontLayout />}>
        <Route path="/catalog" element={<CatalogPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
