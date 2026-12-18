import { useState, useEffect, useMemo } from 'react';
import { DashboardTitleContext } from './DashboardTitleContext';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { usePermissions } from '@/core/hooks/usePermissions';
import { useTheme } from '@/core/hooks/useTheme';
import {
  LayoutDashboard,
  Users,
  Calculator,
  Wallet,
  Shield,
  LineChart,
  Settings,
  ChevronDown,
  XIcon,
  MenuIcon,
  ChevronRightIcon,
  MoreVertical,
  UserCheck,
  Zap,
  CreditCard,
  UserCog,
  BarChart3,
  Image as ImageIcon,
  BookOpen,
  PieChart,
  TrendingUp,
  Moon,
  Sun,
  Landmark,
  ShieldAlert,
  Megaphone,
  Store,
} from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout as logoutAction } from '@/features/auth/store/auth.slice';
import { authService } from '@/features/auth/services/auth.service';
import { Button } from '@/components/ui/button';
import type { RootState } from '@/core/store/store';
import Logo from '../assets/img/logo.png';
import { ProfileDropdown } from '@/components/ui/ProfileDropdown';
import { Popover } from '@/components/ui/Popover';
import type { FeatureAccess } from '@/core/types/auth.types';

interface SubMenuItem {
  title: string;
  path: string;
  superAdminOnly?: boolean;
}

interface NavItem {
  title: string;
  path: string;
  icon: React.ReactNode;
  sub_menu?: SubMenuItem[];
  featureKey: keyof FeatureAccess; // Maps to permission key
  superAdminOnly?: boolean;
}

const navItems: NavItem[] = [
  {
    title: 'Dashboard',
    path: '/',
    icon: <LayoutDashboard className="w-4 h-4" />,
    featureKey: 'dashboard',
  },
  {
    title: 'Platform Stats',
    path: '/platform-stats',
    icon: <BarChart3 className="w-4 h-4" />,
    featureKey: 'platformStats',
    // Volume, fees and profit: super admins only (the backend enforces it too).
    superAdminOnly: true,
  },
  {
    title: 'User Management',
    path: '/users',
    icon: <Users className="w-4 h-4" />,
    featureKey: 'userManagement',
  },
  {
    title: 'KYC Review',
    path: '/kyc',
    icon: <UserCheck className="w-4 h-4" />,
    featureKey: 'kycReview',
  },
  {
    title: 'Fees & Rates',
    path: '/fees-rates',
    icon: <Calculator className="w-4 h-4" />,
    featureKey: 'feesAndRates',
    sub_menu: [
      { title: 'View all fees', path: '/fees-rates' },
      { title: 'Crypto fee management', path: '/fees-rates/crypto-fees-management' },
      { title: 'On-ramp management', path: '/fees-rates/onramp-management' },
      { title: 'Off-ramp management', path: '/fees-rates/offramp-management' },
      { title: 'Price markdown', path: '/fees-rates/price-markdown' },
      { title: 'Price calculator', path: '/fees-rates/price-calculator' },
      { title: 'Min. withdrawal limits', path: '/fees-rates/min-withdrawals' },
    ]
  },
  {
    title: 'Gift Cards',
    path: '/giftcards',
    icon: <CreditCard className="w-4 h-4" />,
    featureKey: 'giftCards',
    sub_menu: [
      { title: 'Gift card rates', path: '/fees-rates/gift-card-rates' },
      { title: 'Review submissions', path: '/giftcards/submissions' },
    ]
  },
  {
    title: 'Storefront',
    path: '/storefront',
    icon: <Store className="w-4 h-4" />,
    featureKey: 'storefront',
    sub_menu: [
      { title: 'Overview', path: '/storefront/overview', superAdminOnly: true },
      { title: 'Desks', path: '/storefront' },
      { title: 'Self rate applications', path: '/storefront/applications' },
      { title: 'Sales', path: '/storefront/sales' },
      { title: 'Customer lookup', path: '/storefront/lookup' },
      { title: 'Support', path: '/storefront/support' },
      { title: 'Compliance', path: '/storefront/compliance' },
      { title: 'Platform controls', path: '/storefront/settings' },
      { title: 'Audit log', path: '/storefront/audit' },
    ],
  },
  {
    title: 'Push Notifications',
    path: '/notifications',
    icon: <Zap className="w-4 h-4" />,
    featureKey: 'pushNotifications',
    sub_menu: [
      { title: 'Send Notifications', path: '/notifications' },
      { title: 'Scheduled Notifications', path: '/scheduled-notifications' },
      { title: 'Gift Card Notifications', path: '/scheduled-giftcard-notifications' },
    ]
  },
  {
    title: 'Banners',
    path: '/banners',
    icon: <ImageIcon className="w-4 h-4" />,
    featureKey: 'banners',
  },
  {
    title: 'Blog',
    path: '/blog',
    icon: <BookOpen className="w-4 h-4" />,
    featureKey: 'blog',
  },
  {
    title: 'Analytics',
    path: '/analytics',
    icon: <PieChart className="w-4 h-4" />,
    featureKey: 'analytics',
    sub_menu: [
      { title: 'Top Traders', path: '/analytics/top-traders', superAdminOnly: true },
      { title: 'Token Volume', path: '/analytics/tokens', superAdminOnly: true },
      { title: 'Referrals', path: '/analytics/referrals' },
    ],
  },
  {
    title: 'Marketing Stats',
    path: '/analytics/marketing',
    icon: <TrendingUp className="w-4 h-4" />,
    featureKey: 'marketingStats',
  },
  {
    title: 'Deposits',
    path: '/deposits',
    icon: <Landmark className="w-4 h-4" />,
    // Reuses the Funding & Balances permission flag - no dedicated
    // "deposits" flag exists in FeatureAccess yet, and this is the closest
    // semantic match. Give it its own backend flag later if that access
    // ever needs to differ from Funding & Balances.
    featureKey: 'fundingAndBalances',
  },
  {
    title: 'Held Withdrawals',
    path: '/held-withdrawals',
    icon: <ShieldAlert className="w-4 h-4" />,
    // Withdrawals of $20,000+ wait here for approval; super admins only
    // (the backend enforces it too).
    featureKey: 'fundingAndBalances',
    superAdminOnly: true,
  },
  {
    title: 'Affiliates',
    path: '/affiliates',
    icon: <Megaphone className="w-4 h-4" />,
    // featureKey is required by NavItem but unused here - superAdminOnly
    // hides it from everyone else (the backend enforces super admin too).
    featureKey: 'fundingAndBalances',
    superAdminOnly: true,
  },
  {
    title: 'Funding & Balances',
    path: '/funding',
    icon: <Wallet className="w-4 h-4" />,
    featureKey: 'fundingAndBalances',
  },
  {
    title: 'Security',
    path: '/security',
    icon: <Shield className="w-4 h-4" />,
    featureKey: 'security',
  },
  {
    title: 'Audit & Monitoring',
    path: '/audit',
    icon: <LineChart className="w-4 h-4" />,
    featureKey: 'auditAndMonitoring',
    sub_menu: [
      { title: 'Monitoring', path: '/audit' },
      { title: 'Audit Logs', path: '/audit/logs', superAdminOnly: true },
      { title: 'Withdrawal Risk Review', path: '/audit/withdrawal-risk', superAdminOnly: true },
    ],
  },
  {
    title: 'Admin Settings',
    path: '/admin-settings',
    icon: <UserCog className="w-4 h-4" />,
    featureKey: 'adminSettings',
  },
  {
    title: 'Settings',
    path: '/settings',
    icon: <Settings className="w-4 h-4" />,
    featureKey: 'settings',
  },
];

// '/' starts every path, so the Dashboard only matches exactly.
const navItemFor = (pathname: string) =>
  navItems.find((item) => pathname === item.path || (item.path !== '/' && pathname.startsWith(`${item.path}/`)));

export function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const location = useLocation();
  const { isDark, toggle: toggleTheme } = useTheme();
  const { user } = useSelector((state: RootState) => state.auth);
  const { hasFeatureAccess } = usePermissions();
  const [title, setTitle] = useState(() => {
    const currentNavItem = navItemFor(location.pathname);
    return currentNavItem ? currentNavItem.title : 'Dashboard';
  });
  const [breadcrumb, setBreadcrumb] = useState<string[]>([]);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Helper to check if nav item or any of its sub_menu is active
  const isNavItemActive = (item: NavItem) => {
    if (location.pathname === item.path) return true;
    if (item.sub_menu) {
      return item.sub_menu.some(sub => location.pathname.startsWith(sub.path));
    }
    return false;
  };
  
  // Update title and reset state when location changes
  useEffect(() => {
    const currentNavItem = navItemFor(location.pathname);
    if (currentNavItem) {
      setTitle(currentNavItem.title);
    }
    // Reset dropdown states on route change
    setIsSidebarDropdownOpen(false);
    setIsHeaderDropdownOpen(false);
  }, [location.pathname]);
  const handleLogout = async () => {
    await authService.logout();
    dispatch(logoutAction());
    navigate('/'); // Redirect to login or home page
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  // Separate open states for sidebar and header dropdowns
  const [isSidebarDropdownOpen, setIsSidebarDropdownOpen] = useState(false);
  const [isHeaderDropdownOpen, setIsHeaderDropdownOpen] = useState(false);

  // Sidebar nav filtering by permissions
  const filteredNavItems = navItems.filter(item => {
    // Super admins see all
    if (user?.role === 'super_admin') {
      return true;
    }
    if (item.superAdminOnly) {
      return false;
    }
    // Check feature access based on permissions
    const hasAccess = hasFeatureAccess(item.featureKey);
    
    // Debug logging for userManagement specifically
    if (item.featureKey === 'userManagement') {
      console.log('[DASHBOARD LAYOUT] User Management visibility check:', {
        hasAccess,
        role: user?.role,
        featureKey: item.featureKey,
        title: item.title
      });
    }
    
    return hasAccess;
  });

  const ctxValue = useMemo(() => ({ setTitle, setBreadcrumb }), [setTitle, setBreadcrumb]);

  return (
    <DashboardTitleContext.Provider value={ctxValue}>
      <div className="w-screen flex min-h-screen bg-background text-foreground">
        {/* Sidebar */}
        <aside
          className={`${isSidebarOpen ? 'w-56' : 'w-16'} min-h-screen sticky top-0 bg-primary shadow-lg transition-all duration-300 z-30 text-white flex flex-col justify-between`}
        >
          <div>
            <div className="flex items-center justify-between h-12 px-3">
              <h1 className={`${!isSidebarOpen && 'hidden'} font-bold text-lg`}>
                <img src={Logo} alt="Logo" className="h-6" />
              </h1>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleSidebar}
                className="text-white hover:bg-white/20"
              >
                {isSidebarOpen ? (
                  <ChevronDown className="w-5 h-5 rotate-90" />
                ) : (
                  <ChevronDown className="w-5 h-5 -rotate-90" />
                )}
              </Button>
            </div>

          <nav className="p-3 space-y-1">
            {filteredNavItems.map((item) => {
              const active = isNavItemActive(item);
              return item.sub_menu && item.sub_menu.length > 0 ? (
                <Popover
                  className="w-full"
                  key={item.path}
                  position="right"
                  trigger={
                    <div
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md transition-colors text-sm ${
                        active
                          ? 'bg-pupple-800 text-primary-foreground'
                          : 'hover:bg-pupple-700 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center">
                        {item.icon}
                        <span className={`${!isSidebarOpen && 'hidden'} ml-2.5`}>
                          {item.title}
                        </span>
                      </div>
                      <ChevronRightIcon className="w-3.5 h-3.5 ml-1.5" />
                    </div>
                  }
                  content={
                    <div className="p-1 rounded-none shadow-none">
                      {item.sub_menu.filter(sub => !sub.superAdminOnly || user?.role === 'super_admin').map((sub) => (
                        <Link
                          key={sub.path}
                          to={sub.path}
                          className="block hover:bg-muted/40 px-2 py-2 border-b border-border cursor-pointer text-sm text-foreground"
                        >
                          {sub.title}
                        </Link>
                      ))}
                    </div>
                  }
                />
              ) : (
                <div key={item.path}>
                  {item.title === 'Settings' && (
                    <hr className="my-1.5 border-t border-black/20" />
                  )}
                  <Link
                    to={item.path}
                    className={`flex items-center px-2.5 py-2 rounded-md transition-colors text-sm ${
                      location.pathname === item.path
                        ? 'bg-black/50 text-primary-foreground'
                        : 'hover:bg-black/40 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span className={`${!isSidebarOpen && 'hidden'} ml-2.5`}>
                      {item.title}
                    </span>
                  </Link>
                </div>
              )
          })}
          </nav>
            </div>
          <div className="relative space-y-1.5 p-3">
            <ProfileDropdown
              user={{
                name: user?.name && user?.name.trim() !== '' ? user.name : user?.adminName || '',
                email: user?.email || '',
              }}
              isOpen={isSidebarDropdownOpen}
              onToggle={() => setIsSidebarDropdownOpen((prev) => !prev)}
              onLogout={handleLogout}
              position="top"
              background="bg-transparent"
              nameColor="text-white"
              emailColor="text-white/60"
              icon={MoreVertical}
            />
          </div>

        </aside>

        {/* Main Content */}
        <main
          className={`w-full flex-1 transition-all duration-300 flex flex-col min-h-screen`}
        >
          {/* Header */}
          <header className="h-auto bg-transparent w-full z-20 flex items-center justify-end px-4 py-2.5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={toggleSidebar}
            >
              {isSidebarOpen ? (
                <XIcon className="w-4 h-4" />
              ) : (
                <MenuIcon className="w-4 h-4" />
              )}
            </Button>
            <div className='w-full flex justify-between items-end px-3'>
              <div className='w-fit flex flex-col items-start justify-start'>
                {/* Breadcrumbs (not shown on dashboard) */}
                {location.pathname !== '/dashboard' && breadcrumb.length > 0 && (
                  <nav className="flex text-xs text-muted-foreground items-center space-x-1.5 mb-1">
                    {breadcrumb.map((crumb, idx) => (
                      <span key={idx} className="flex items-center">
                        {crumb}
                        {idx < breadcrumb.length - 1 && (
                          <ChevronRightIcon className="mx-1.5 w-3.5 h-3.5 text-muted-foreground" />
                        )}
                      </span>
                    ))}
                  </nav>
                )}
                <h1 className="text-lg font-medium text-foreground">{title}</h1>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleTheme}
                  title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-border bg-card text-foreground text-xs font-medium shadow-sm hover:shadow transition-all"
                >
                  {isDark
                    ? <><Sun className="w-3.5 h-3.5 text-yellow-400" /><span>Light</span></>
                    : <><Moon className="w-3.5 h-3.5 text-primary" /><span>Dark</span></>
                  }
                </button>
                <ProfileDropdown
                  user={{
                    name: user?.name && user?.name.trim() !== '' ? user.name : user?.adminName || '',
                    email: user?.email || '',
                  }}
                  isOpen={isHeaderDropdownOpen}
                  onToggle={() => setIsHeaderDropdownOpen((prev) => !prev)}
                  onLogout={handleLogout}
                  position="bottom"
                  background="bg-muted/30 hover:bg-muted/50"
                  nameColor="text-foreground"
                  emailColor="text-muted-foreground"
                  icon={ChevronDown}
                />
              </div>
            </div>
          </header>

          {/* Page Content */}
          <div className="w-full flex-1 p-3 mt-2 pb-6">
            <Outlet />
          </div>
        </main>
      </div>
    </DashboardTitleContext.Provider>
  );
}