import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { PageErrorBoundary } from '@/components/layout/PageErrorBoundary'
import { StorefrontLayout } from '@/components/layout/StorefrontLayout'
import { GuestOnly, RequireAuth, RequireRole } from '@/features/auth/components/RouteGuards'

// Every page loads in its own chunk; admin chunks are fetched only once RequireRole lets the user in
const AdminCatalogPage = lazy(() => import('@/pages/AdminCatalogPage'))
const AdminCategoriesPage = lazy(() => import('@/pages/AdminCategoriesPage'))
const AdminOrdersPage = lazy(() => import('@/pages/AdminOrdersPage'))
const AdminReportsPage = lazy(() => import('@/pages/AdminReportsPage'))
const AdminRolesPage = lazy(() => import('@/pages/AdminRolesPage'))
const CartPage = lazy(() => import('@/pages/CartPage'))
const CatalogPage = lazy(() => import('@/pages/CatalogPage'))
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'))
const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const OrderDetailPage = lazy(() => import('@/pages/OrderDetailPage'))
const OrdersPage = lazy(() => import('@/pages/OrdersPage'))
const PaymentFinishPage = lazy(() => import('@/pages/PaymentFinishPage'))
const ProductDetailPage = lazy(() => import('@/pages/ProductDetailPage'))
const RegisterPage = lazy(() => import('@/pages/RegisterPage'))

function App() {
  return (
    // The layouts handle their own pages; these cover the bare login/register routes
    <PageErrorBoundary>
      <Suspense fallback={null}>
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
            <Route path="/products/:id" element={<ProductDetailPage />} />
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
      </Suspense>
    </PageErrorBoundary>
  )
}

export default App
