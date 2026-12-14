import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { DS } from '@/lib/design-system'
import { PrivateRoute } from '@/components/shared/PrivateRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { AppToaster } from '@/components/shared/AppToaster'
import { useAuthStore } from '@/stores/authStore'
import { useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/toast'
import { translate } from '@/i18n'
import { refreshSession } from '@/lib/api'

const Dashboard = lazy(() => import('@/pages/Dashboard'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/RegisterPage'))
const OAuthCallbackPage = lazy(() => import('@/pages/OAuthCallbackPage'))
const PricingPage = lazy(() => import('@/pages/PricingPage'))
const DevKit = lazy(() => import('@/pages/DevKit'))
const ExpensesPage = lazy(() => import('@/pages/ExpensesPage'))
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'))
const SettingPsage = lazy(() => import('@/pages/SettingsPage'))
const CategoriesPage = lazy(() => import('@/pages/CategoriesPage'))
const WalletsPage = lazy(() => import('@/pages/WalletsPage'))
const GoalsPage = lazy(() => import('@/pages/GoalsPage'))
const PaymentSuccessPage = lazy(() => import('@/pages/PaymentSuccessPage'))
const PaymentCancelPage = lazy(() => import('@/pages/PaymentCancelPage'))
const PaymentSimulatePage = lazy(() => import('@/pages/PaymentSimulatePage'))
const HouseholdPage = lazy(() => import('@/pages/HouseholdPage'))
const HouseholdItemDetailPage = lazy(() => import('@/pages/HouseholdItemDetailPage'))
const RemindersPage = lazy(() => import('@/pages/RemindersPage'))
const PriceTrackerPage = lazy(() => import('@/pages/PriceTrackerPage'))
const FamilyPage = lazy(() => import('@/pages/FamilyPage'))
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'))

const PlaceholderPage = ({ title }: { title: string }) => (
  <div className="p-8">
    <h1 className={DS.heading1}>{title}</h1>
    <p className={DS.muted}>{translate('misc.comingSoon')}</p>
  </div>
)

/**
 * Hook theo dõi token expiry.
 *
 * Vấn đề #6: Sau một khoảng thời gian không focus vào tab, JWT hết hạn (15 phút)
 * nhưng PrivateRoute không re-check vì không re-render.
 *
 * Fix: check token mỗi 60s và khi window focus lại.
 * Nếu expired → logout + redirect → tránh tình trạng "app im lặng không hiển thị data".
 */
function useTokenExpiryWatcher() {
  const logout = useAuthStore(s => s.logout)
  const queryClient = useQueryClient()

  useEffect(() => {
    const checkTokenExpiry = async () => {
      const token = useAuthStore.getState().token
      if (!token) return // chưa đăng nhập → không cần check

      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        // Sắp hết hạn (< 2 phút) hoặc đã hết → làm mới trước bằng refresh token
        const expiresSoon = payload.exp * 1000 - Date.now() < 2 * 60 * 1000
        if (!expiresSoon) return

        if (!(await refreshSession())) {
          // Không làm mới được (refresh token cũng hết hạn) → logout sạch
          logout(queryClient)
          notify.error(translate('misc.sessionExpired'))
          // Redirect về login
          window.location.href = '/login'
        }
      } catch {
        // Token corrupt → logout
        logout(queryClient)
        window.location.href = '/login'
      }
    }

    // Check ngay lúc mount
    checkTokenExpiry()

    // Check mỗi phút (phòng trường hợp tab active liên tục)
    const interval = setInterval(checkTokenExpiry, 60 * 1000)

    // Check khi user quay lại tab (document.visibilitychange + window.focus)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkTokenExpiry()
      }
    }
    const handleFocus = () => checkTokenExpiry()

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleFocus)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleFocus)
    }
  }, [logout, queryClient])
}

function App() {
  // Fix #6: Watch token expiry
  useTokenExpiryWatcher()

  return (
    <>
      <AppToaster />
      <Suspense
        fallback={
          <div className="h-screen flex items-center justify-center">
            <p className={DS.muted}>{translate('ui.loading')}</p>
          </div>
        }
      >
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/auth/callback" element={<OAuthCallbackPage />} />
          <Route path="/pricing" element={<PricingPage />} />

          {/* Private routes — bọc trong AppLayout */}
          <Route element={<PrivateRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/wallets" element={<WalletsPage />} />
              <Route path="/goals" element={<GoalsPage />} />
              <Route path="/ai" element={<PlaceholderPage title="🤖 AI Assistant" />} />
              <Route path="/household" element={<HouseholdPage />} />
              <Route path="/household/:id" element={<HouseholdItemDetailPage />} />
              <Route path="/reminders" element={<RemindersPage />} />
              <Route path="/price-tracker" element={<PriceTrackerPage />} />
              <Route path="/family" element={<FamilyPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<SettingPsage />} />
              <Route path="/payment/success" element={<PaymentSuccessPage />} />
              <Route path="/payment/cancel" element={<PaymentCancelPage />} />
              <Route path="/payment/simulate" element={<PaymentSimulatePage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

          {import.meta.env.DEV && (
            <Route path="/dev" element={<DevKit />} />
          )}
        </Routes>
      </Suspense>
    </>
  )
}

export default App