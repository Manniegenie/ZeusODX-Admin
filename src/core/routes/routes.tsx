import { createBrowserRouter } from 'react-router-dom';
import { AuthGuard } from '@/core/guards/AuthGuard';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Dashboard } from '@/features/dashboard/pages/Dashboard';
import { PlatformStats } from '@/features/dashboard/pages/PlatformStats';
import { UserList } from '@/features/users/pages/UserList';
import { FeesAndRates } from '@/features/fees/pages/FeesAndRates';
import { EditFee } from '@/features/fees/pages/EditFee';
import { EditNetworkName } from '@/features/fees/pages/EditNetworkName';
import { SearchFee } from '@/features/fees/pages/SearchFee';
import { ViewFee } from '@/features/fees/pages/ViewFee';
import { CryptoFeesManagement } from '@/features/fees/pages/CryptoFeesManagement';
import { AddCryptoFee } from '@/features/fees/pages/AddCryptoFee';
import { FundingAndBalances } from '@/features/funding/pages/FundingAndBalances';
import { Deposits } from '@/features/deposits/pages/Deposits';
import { HeldWithdrawals } from '@/features/withdrawals/pages/HeldWithdrawals';
import { Affiliates } from '@/features/affiliates/pages/Affiliates';
import { Security } from '@/features/security/pages/Security';
import { AuditAndMonitoring } from '@/features/audit/pages/AuditAndMonitoring';
import { AuditLogs } from '@/features/audit/pages/AuditLogs';
import { WithdrawalRiskReview } from '@/features/audit/pages/WithdrawalRiskReview';
import { Settings } from '@/features/settings/pages/Settings';
import { ProfilePage } from '@/features/settings/pages/ProfilePage';
import { Disable2Fa } from '@/features/users/pages/Disable2Fa';
import { RemovePassword } from '@/features/users/pages/RemovePassword';
import { UserWallet } from '@/features/funding/pages/UserWallet';
import { GiftCardRates } from '@/features/giftcard/pages/GiftCardRates';
import { PriceCalculator } from '@/features/fees/pages/PriceCalculator';
import { CreateNewAdmin } from '@/features/users/pages/CreateNewAdmin';
import { DeductBalance } from '@/features/funding/pages/DeductBalance';
import { WalletGenerateByPhone } from '@/features/users/pages/WalletGenerateByPhone';
import { RegenerateWalletByPhone } from '@/features/users/pages/RegenerateWalletByPhone';
import { Summary } from '@/features/users/pages/Summary';
import { UserActions } from '@/features/users/pages/UserActions';
import { LockFunds } from '@/features/users/pages/LockFunds';
import { SilentFreeze } from '@/features/users/pages/SilentFreeze';
import { BlockUser } from '@/features/users/pages/BlockUser';
import { UnlockPin } from '@/features/users/pages/UnlockPin';
import { Unlock2FA } from '@/features/users/pages/Unlock2FA';
import { ResetUserPin } from '@/features/users/pages/ResetUserPin';
import { KycLimitBypass } from '@/features/users/pages/KycLimitBypass';
import { ChangeUserEmail } from '@/features/users/pages/ChangeUserEmail';
import { ChangeUserName } from '@/features/users/pages/ChangeUserName';
import { KYCReview } from '@/features/kyc/pages/KYCReview';
import { KYCDetail } from '@/features/kyc/pages/KYCDetail';
import { NotificationsManagement } from '@/features/notifications/pages/NotificationsManagement';
import { ScheduledNotifications } from '@/features/notifications/pages/ScheduledNotifications';
import { ScheduledGiftCardNotifications } from '@/features/notifications/pages/ScheduledGiftCardNotifications';
import { PriceMarkdown } from '@/features/fees/pages/PriceMarkdown';
import { OnrampManagement } from '@/features/fees/pages/OnrampManagement';
import { OfframpManagement } from '@/features/fees/pages/OfframpManagement';
import { MinimumWithdrawal } from '@/features/fees/pages/MinimumWithdrawal';
import { PnlDashboard } from '@/features/pnl/pages/PnlDashboard';
import { Referrals } from '@/features/referrals/pages/Referrals';
import { ReferralDetail } from '@/features/referrals/pages/ReferralDetail';
import { GiftCardSubmissions } from '@/features/giftcard/pages/GiftCardSubmissions';
import { GiftCardSubmissionDetail } from '@/features/giftcard/pages/GiftCardSubmissionDetail';
import { AdminSettings } from '@/features/admin-settings/pages/AdminSettings';
import { Admin2FASetup } from '@/features/admin-settings/pages/Admin2FASetup';
import { BannerManagement } from '@/features/banners/pages/BannerManagement';
import { BlogManagement } from '@/features/blog/pages/BlogManagement';
import { AnalyticsPlatformStats } from '@/features/analytics/pages/AnalyticsPlatformStats';
import { MarketingStats } from '@/features/analytics/pages/MarketingStats';
import { TopTraders } from '@/features/analytics/pages/TopTraders';
import { TokenVolume } from '@/features/analytics/pages/TokenVolume';
import { TransactionDetail } from '@/features/dashboard/pages/TransactionDetail';
import { StorefrontDesks } from '@/features/storefront/pages/StorefrontDesks';
import { StorefrontOverview } from '@/features/storefront/pages/StorefrontOverview';
import { StorefrontDeskDetail } from '@/features/storefront/pages/StorefrontDeskDetail';
import { SelfRateApplications } from '@/features/storefront/pages/SelfRateApplications';
import { StorefrontSales } from '@/features/storefront/pages/StorefrontSales';
import { CustomerLookup } from '@/features/storefront/pages/CustomerLookup';
import { StorefrontCompliance } from '@/features/storefront/pages/StorefrontCompliance';
import { StorefrontSupport } from '@/features/storefront/pages/StorefrontSupport';
import { PlatformControls } from '@/features/storefront/pages/PlatformControls';
import { StorefrontAudit } from '@/features/storefront/pages/StorefrontAudit';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AuthGuard />,
    children: [
      {
        path: '/',
        element: <DashboardLayout />,
        children: [
          {
            path: '',
            element: <Dashboard />,
          },
          {
            path: 'platform-stats',
            element: <PlatformStats />,
          },
          {
            path: 'users',
            element: <UserList />,
          },
          {
            path: 'kyc',
            element: <KYCReview />,
          },
          {
            path: 'kyc/:kycId',
            element: <KYCDetail />,
          },
          {
            path: 'user-management/actions',
            element: <UserActions />,
          },
          {
            path: 'user-management/summary',
            element: <Summary />,
          },
          {
            path: 'user-management/disable-2fa',
            element: <Disable2Fa />,
          },
          {
            path: 'user-management/create-new-admin',
            element: <CreateNewAdmin />,
          },
          {
            path: 'user-management/remove-password',
            element: <RemovePassword />,
          },
          {
            path: 'user-management/fetch-wallets',
            element: <UserWallet />,
          },
          {
            path: 'user-management/deduct-balance',
            element: <DeductBalance />,
          },
          {
            path: 'user-management/lock-funds',
            element: <LockFunds />,
          },
          {
            path: 'user-management/silent-freeze',
            element: <SilentFreeze />,
          },
          {
            path: 'user-management/wallet-generation',
            element: <RemovePassword />,
          },
          {
            path: 'user-management/generate-wallet-by-phone',
            element: <WalletGenerateByPhone />,
          },
          {
            path: 'user-management/regenerate-wallet-by-phone',
            element: <RegenerateWalletByPhone />,
          },
          {
            path: 'user-management/block-user',
            element: <BlockUser />,
          },
          {
            path: 'user-management/unlock-pin',
            element: <UnlockPin />,
          },
          {
            path: 'user-management/unlock-2fa',
            element: <Unlock2FA />,
          },
          {
            path: 'user-management/reset-pin',
            element: <ResetUserPin />,
          },
          {
            path: 'user-management/kyc-limit-bypass',
            element: <KycLimitBypass />,
          },
          {
            path: 'user-management/change-email',
            element: <ChangeUserEmail />,
          },
          {
            path: 'user-management/change-name',
            element: <ChangeUserName />,
          },
          {
            path: 'fees-rates',
            element: <FeesAndRates />,
          },
          {
            path: 'fees-rates/crypto-fees-management',
            element: <CryptoFeesManagement />,
          },
          {
            path: 'fees-rates/add-crypto-fee',
            element: <AddCryptoFee />,
          },
          {
            path: 'fees-rates/gift-card-rates',
            element: <GiftCardRates />,
          },
          {
            path: 'giftcards/submissions',
            element: <GiftCardSubmissions />,
          },
          {
            path: 'giftcards/submissions/:submissionId',
            element: <GiftCardSubmissionDetail />,
          },
          {
            path: 'fees-rates/onramp-management',
            element: <OnrampManagement />,
          },
          {
            path: 'fees-rates/offramp-management',
            element: <OfframpManagement />,
          },
          {
            path: 'fees-rates/price-markdown',
            element: <PriceMarkdown />,
          },
          {
            path: 'fees-rates/price-calculator',
            element: <PriceCalculator />,
          },
          {
            path: 'fees-rates/min-withdrawals',
            element: <MinimumWithdrawal />,
          },
          {
            path: 'fees-rates/edit-fee',
            element: <EditFee />,
          },
          {
            path: 'fees-rates/edit-network-name',
            element: <EditNetworkName />,
          },
          {
            path: 'fees-rates/view-specific-fee',
            element: <ViewFee />,
          },
          {
            path: 'fees-rates/view/:currency/:network',
            element: <ViewFee />,
          },
          {
            path: 'fees-rates/search',
            element: <SearchFee />,
          },
          {
            path: 'deposits',
            element: <Deposits />,
          },
          {
            path: 'held-withdrawals',
            element: <HeldWithdrawals />,
          },
          {
            path: 'affiliates',
            element: <Affiliates />,
          },
          {
            path: 'funding',
            element: <FundingAndBalances />,
          },
          {
            path: 'security',
            element: <Security />,
          },
          {
            path: 'audit',
            element: <AuditAndMonitoring />,
          },
          {
            path: 'audit/logs',
            element: <AuditLogs />,
          },
          {
            path: 'audit/withdrawal-risk',
            element: <WithdrawalRiskReview />,
          },
          // Service Health page hidden for now (Dec 2026). The server still runs
          // the checks and emails on outages. To restore: re-add this route,
          // the import above and the menu item in DashboardLayout.tsx.
          // { path: 'audit/service-health', element: <ServiceHealth /> },
          {
            path: 'notifications',
            element: <NotificationsManagement />,
          },
          {
            path: 'scheduled-notifications',
            element: <ScheduledNotifications />,
          },
          {
            path: 'scheduled-giftcard-notifications',
            element: <ScheduledGiftCardNotifications />,
          },
          {
            path: 'banners',
            element: <BannerManagement />,
          },
          {
            path: 'blog',
            element: <BlogManagement />,
          },
          {
            path: 'analytics/platform-stats',
            element: <AnalyticsPlatformStats />,
          },
          {
            path: 'analytics/marketing',
            element: <MarketingStats />,
          },
          {
            path: 'analytics/top-traders',
            element: <TopTraders />,
          },
          {
            path: 'analytics/tokens',
            element: <TokenVolume />,
          },
          {
            path: 'analytics/pnl',
            element: <PnlDashboard />,
          },
          {
            path: 'analytics/referrals',
            element: <Referrals />,
          },
          {
            path: 'analytics/referrals/:userId',
            element: <ReferralDetail />,
          },
          {
            path: 'storefront',
            element: <StorefrontDesks />,
          },
          {
            path: 'storefront/overview',
            element: <StorefrontOverview />,
          },
          {
            path: 'storefront/desks/:slug',
            element: <StorefrontDeskDetail />,
          },
          {
            path: 'storefront/applications',
            element: <SelfRateApplications />,
          },
          {
            path: 'storefront/sales',
            element: <StorefrontSales />,
          },
          {
            path: 'storefront/lookup',
            element: <CustomerLookup />,
          },
          {
            path: 'storefront/compliance',
            element: <StorefrontCompliance />,
          },
          {
            path: 'storefront/support',
            element: <StorefrontSupport />,
          },
          {
            path: 'storefront/settings',
            element: <PlatformControls />,
          },
          {
            path: 'storefront/audit',
            element: <StorefrontAudit />,
          },
          {
            path: 'admin-settings',
            element: <AdminSettings />,
          },
          {
            path: 'settings',
            element: <Settings />,
          },
          {
            path: 'profile',
            element: <ProfilePage />,
          },
          {
            path: 'transaction/:transactionId',
            element: <TransactionDetail />,
          },
        ],
      },
    ],
  },
  {
    path: 'login',
    element: <LoginPage />,
  },
  {
    path: 'register',
    element: <RegisterPage />,
  },
  {
    path: 'reset-password',
    element: <ResetPasswordPage />,
  },
  {
    path: 'admin-2fa-setup',
    element: <Admin2FASetup />,
  },
]);