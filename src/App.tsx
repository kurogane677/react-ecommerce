import { Navigate, Route, Routes } from 'react-router'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { StorefrontLayout } from '@/components/layout/StorefrontLayout'
import { GuestOnly, RequireAuth, RequireRole } from '@/features/auth/components/RouteGuards'
import AdminCatalogPage from '@/pages/AdminCatalogPage'
import AdminCategoriesPage from '@/pages/AdminCategoriesPage'
import AdminOrdersPage from '@/pages/AdminOrdersPage'
import AdminReportsPage from '@/pages/AdminReportsPage'
import AdminRolesPage from '@/pages/AdminRolesPage'
import CartPage from '@/pages/CartPage'
import CatalogPage from '@/pages/CatalogPage'
import CheckoutPage from '@/pages/CheckoutPage'
import DashboardPage from '@/pages/DashboardPage'
import LoginPage from '@/pages/LoginPage'
import OrderDetailPage from '@/pages/OrderDetailPage'
import OrdersPage from '@/pages/OrdersPage'
import PaymentFinishPage from '@/pages/PaymentFinishPage'
import RegisterPage from '@/pages/RegisterPage'

function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AdminLayout />}>
          <Route path="/" element={<DashboardPage />} />
          {/* Older membership finish URL; Midtrans should now point to /payment/finish */}
          <Route path="/membership/payment/finish" element={<PaymentFinishPage />} />
          <Route element={<RequireRole roles={['SELLER', 'ADMIN']} />}>
            <Route path="/admin/catalog" element={<AdminCatalogPage />} />
          </Route>
          <Route element={<RequireRole roles={['ADMIN']} />}>
            <Route path="/admin/roles" element={<AdminRolesPage />} />
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/orders" element={<AdminOrdersPage />} />
            <Route path="/admin/reports" element={<AdminReportsPage />} />
          </Route>
        </Route>
      </Route>
      <Route element={<StorefrontLayout />}>
        <Route path="/catalog" element={<CatalogPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          {/* The Midtrans finish URL for every payment, orders and memberships alike */}
          <Route path="/payment/finish" element={<PaymentFinishPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
