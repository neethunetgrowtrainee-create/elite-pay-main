import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { PwaInstallPrompt } from '@/components/pwa/PwaInstallPrompt'
import { ServiceWorkerReset } from '@/components/system/ServiceWorkerReset'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { LandingPage } from '@/pages/landing/LandingPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { PaymentsPage } from '@/pages/payments/PaymentsPage'
import { LedgerPage } from '@/pages/ledger/LedgerPage'
import { WithdrawalsPage } from '@/pages/withdrawals/WithdrawalsPage'
import { PlatformsPage } from '@/pages/platforms/PlatformsPage'
import { PlatformDetailPage } from '@/pages/platforms/PlatformDetailPage'
import { FraudPage } from '@/pages/fraud/FraudPage'
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage'
import { ApiKeysPage } from '@/pages/settings/ApiKeysPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { SignupPage } from '@/pages/auth/SignupPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { DocsPage } from '@/pages/docs/DocsPage'
import { NotFoundPage } from '@/pages/error/NotFoundPage'
import { PaymentLinkPage } from '@/pages/payment-links/PaymentLinkPage'
import { PaymentLinksListPage } from '@/pages/payment-links/PaymentLinksListPage'
import { MerchantDisputes } from '@/pages/disputes/MerchantDisputes'
import { ProfilePage } from '@/pages/settings/ProfilePage'
import { NotificationsPage } from '@/pages/settings/NotificationsPage'
import { AuditLogsPage } from '@/pages/admin/AuditLogsPage'

// Admin Pages
import { AdminDashboardLayout } from '@/components/layout/AdminDashboardLayout'
import { AdminTransactions } from '@/pages/admin/AdminTransactions'
import { AdminSettlements } from '@/pages/admin/AdminSettlements'
import { AdminWithdrawals } from '@/pages/admin/AdminWithdrawals'
import { AdminOtc } from '@/pages/admin/AdminOtc'
import { AdminRisk } from '@/pages/admin/AdminRisk'
import { AdminSettings } from '@/pages/admin/AdminSettings'
import { AdminDisputes } from '@/pages/admin/AdminDisputes'
import { AdminAgents } from '@/pages/admin/AdminAgents'
import { AdminApprovals } from '@/pages/admin/AdminApprovals'
import AdminPlatforms from '@/pages/admin/AdminPlatforms'
import { SuperAdminOverview } from '@/pages/admin/SuperAdminOverview'
import { SuperAdminRevenue } from '@/pages/admin/SuperAdminRevenue'
import { AdminAnalytics } from '@/pages/admin/AdminAnalytics'
import AdminProviders from '@/pages/admin/AdminProviders'
import AdminMappings from '@/pages/admin/AdminMappings'
import AdminFees from '@/pages/admin/AdminFees'

// Agent Pages
import { AgentLayout } from '@/components/layout/AgentLayout'
import { AgentDashboard } from '@/pages/agent/AgentDashboard'
import { AgentOtcList } from '@/pages/agent/AgentOtcList'
import { AgentOtcDetail } from '@/pages/agent/AgentOtcDetail'

// Public Payout Page
import { ConfirmPayout } from '@/pages/payout/ConfirmPayout'
import { TronCheckout } from '@/pages/checkout/TronCheckout'
import { AuthorizeNetCheckoutPage } from '@/pages/checkout/AuthorizeNetCheckoutPage'
import { CheckoutSuccess } from '@/pages/checkout/CheckoutSuccess'

import { AuthProvider } from '@/contexts/AuthContext'
import { ErrorBoundary } from '@/components/error/ErrorBoundary'

import PublicWithdrawalPage from './pages/withdrawals/PublicWithdrawalPage'
import { CheckoutCompatPage } from './pages/checkout/CheckoutCompatPage'

function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <AuthProvider>
          <Toaster position="bottom-center" toastOptions={{ className: 'dark:bg-[#0d102a] dark:text-white' }} />
          <ServiceWorkerReset />
          <PwaInstallPrompt />
          <BrowserRouter>
            <Routes>
              {/* Landing Page */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/docs" element={<DocsPage />} />
              <Route path="/pay-link/:slug" element={<PaymentLinkPage />} />
              <Route path="/checkout" element={<CheckoutCompatPage />} />
              <Route path="/checkout/tron/:paymentId" element={<TronCheckout />} />
              <Route path="/checkout/authorizenet" element={<AuthorizeNetCheckoutPage />} />
              <Route path="/checkout/success" element={<CheckoutSuccess />} />
              <Route path="/payout-confirm/:id" element={<ConfirmPayout />} />

              {/* Auth Routes */}
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/super-admin/private-signup" element={<SignupPage signupMode="super_admin_private" />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>

              {/* Merchant Dashboard Routes */}
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="payment-links" element={<PaymentLinksListPage />} />
                <Route path="ledger" element={<LedgerPage />} />
                <Route path="withdrawals" element={<WithdrawalsPage />} />
                <Route path="disputes" element={<MerchantDisputes />} />
                <Route path="fraud" element={<FraudPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="api-keys" element={<ApiKeysPage />} />
                <Route path="staff" element={<AdminAgents />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="audit" element={<AuditLogsPage />} />
              </Route>

              {/* Admin Dashboard Routes */}
              <Route path="/admin" element={<AdminDashboardLayout />}>
                <Route index element={<SuperAdminOverview />} />
                <Route path="revenue" element={<SuperAdminRevenue />} />
                <Route path="transactions" element={<AdminTransactions />} />
                <Route path="ledger" element={<LedgerPage />} />
                <Route path="settlements" element={<AdminSettlements />} />
                <Route path="withdrawals" element={<AdminWithdrawals />} />
                <Route path="otc" element={<AdminOtc />} />
                <Route path="platforms" element={<AdminPlatforms />} />
                <Route path="platforms/:id" element={<PlatformDetailPage />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="providers" element={<AdminProviders />} />
                <Route path="mappings" element={<AdminMappings />} />
                <Route path="fees" element={<AdminFees />} />


                <Route path="disputes" element={<AdminDisputes />} />
                <Route path="agents" element={<AdminAgents />} />
                <Route path="approvals" element={<AdminApprovals />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="audit" element={<AuditLogsPage />} />
              </Route>

              {/* Agent Dashboard Routes */}
              <Route path="/agent" element={<AgentLayout />}>
                <Route index element={<AgentDashboard />} />
                <Route path="tasks" element={<AgentOtcList />} />
                <Route path="completed" element={<AgentOtcList />} />
                <Route path="otc/:id" element={<AgentOtcDetail />} />
              </Route>

              {/* Public Withdrawal Link */}
              <Route path="/withdraw/:slug" element={<PublicWithdrawalPage />} />

              {/* Catch-all 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ErrorBoundary>
    </ThemeProvider>
  )
}

export default App
