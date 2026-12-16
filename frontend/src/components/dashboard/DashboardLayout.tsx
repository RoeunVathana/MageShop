import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Home,
  ShieldCheck,
  User,
  LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { useToast } from '@/components/ui/toast'
import { Logo } from '@/components/ui/logo'
import { cn } from '@/lib/utils'
import { authService } from '@/services/auth.service'
import { useShopEngagement } from '@/context/ShopEngagementContext'

export interface NavItem {
  label: string
  labelKm?: string
  href: string
  icon: LucideIcon
  badge?: string
  badgeKm?: string
}

// Some older dashboard pages still provide English-only navigation metadata.
// Keep those pages localized while they are being migrated to explicit labelKm
// values, so switching language never leaves the sidebar half translated.
const DASHBOARD_LABELS_KM: Record<string, string> = {
  'Store Overview': 'ទិដ្ឋភាពទូទៅហាង',
  'Product Catalog': 'បញ្ជីមុខទំនិញ',
  'Discount Coupons': 'គូប៉ុងបញ្ចុះតម្លៃ',
  'Orders & Fulfillment': 'ការបញ្ជាទិញ & ការរៀបចំ',
  'Revenue & Payouts': 'ចំណូល & ការទូទាត់',
  'Work Queue': 'បញ្ជីការងារ',
  'Driver Dispatch': 'បញ្ជូនអ្នកដឹកជញ្ជូន',
  'Order Operations': 'ប្រតិបត្តិការបញ្ជាទិញ',
  'Team Directory': 'បញ្ជីសមាជិកក្រុម',
  'Dock Overview': 'ទិដ្ឋភាពទូទៅចំណត',
  'Inbound Shipments': 'ទំនិញចូល',
  'Outbound Picking': 'ជ្រើសរើសទំនិញចេញ',
  'Bin Stock Inventory': 'ស្តុកក្នុងឃ្លាំង',
  'Return Logistics': 'ការដឹកជញ្ជូនត្រឡប់',
}

const DASHBOARD_ROLES_KM: Record<string, string> = {
  'Admin Control Center': 'មជ្ឈមណ្ឌលគ្រប់គ្រង Admin',
  'Admin Security & API Governance': 'សុវត្ថិភាព Admin & ការគ្រប់គ្រង API',
  'Admin Banner Management': 'គ្រប់គ្រងបដា Admin',
  'Brand Management': 'គ្រប់គ្រងម៉ាក',
  'Category & Attribute Control': 'គ្រប់គ្រងប្រភេទ & គុណលក្ខណៈ',
  'Inventory History': 'ប្រវត្តិសារពើភ័ណ្ឌ',
  'Inventory Control': 'គ្រប់គ្រងសារពើភ័ណ្ឌ',
  'Product Management': 'គ្រប់គ្រងមុខទំនិញ',
  'Staff & Role Permissions': 'សិទ្ធិបុគ្គលិក & តួនាទី',
  'Company & Headquarters Location': 'ក្រុមហ៊ុន & ទីតាំងការិយាល័យ',
  'Currency & Store Settings': 'រូបិយប័ណ្ណ & ការកំណត់ហាង',
  'Store Configuration': 'ការកំណត់ហាង',
  'Orders Management': 'គ្រប់គ្រងការបញ្ជាទិញ',
  'Staff & Delivery Fleet Control': 'គ្រប់គ្រងបុគ្គលិក & កងដឹកជញ្ជូន',
  'Customer Portal': 'ផ្ទាំងអតិថិជន',
  'Seller Merchant Hub': 'មជ្ឈមណ្ឌលអ្នកលក់',
  'Staff Operations Desk': 'ផ្ទាំងប្រតិបត្តិការបុគ្គលិក',
  'Warehouse Hub': 'មជ្ឈមណ្ឌលឃ្លាំង',
}

const DASHBOARD_PAGE_LABELS_KM: Record<string, string> = {
  dashboard: 'ទិដ្ឋភាពទូទៅ',
  admin: 'គ្រប់គ្រង',
  seller: 'អ្នកលក់',
  staff: 'បុគ្គលិក',
  delivery: 'ដឹកជញ្ជូន',
  warehouse: 'ឃ្លាំង',
  products: 'មុខទំនិញ',
  orders: 'ការបញ្ជាទិញ',
  users: 'អ្នកប្រើប្រាស់',
  vendors: 'អ្នកលក់',
  settings: 'ការកំណត់',
  inventory: 'សារពើភ័ណ្ឌ',
  profile: 'ប្រវត្តិរូប',
  location: 'ទីតាំងហាង',
  coupons: 'គូប៉ុងបញ្ចុះតម្លៃ',
  telegram: 'ការកំណត់ Telegram Bot',
  payouts: 'ចំណូល និងការទូទាត់',
}

interface DashboardLayoutProps {
  roleTitle: string
  roleTitleKm?: string
  roleSlug: string
  roleColor?: string
  navItems: NavItem[]
  children: React.ReactNode
}

export function DashboardLayout({
  roleTitle,
  roleTitleKm,
  roleColor = 'text-indigo-600 dark:text-indigo-400',
  navItems,
  children,
}: DashboardLayoutProps) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [notificationsCount, setNotificationsCount] = useState(3)
  const location = useLocation()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { storeSettings, t, language } = useShopEngagement()
  const [currentUser, setCurrentUser] = useState(() => authService.getStoredUser())
  const localizedRoleTitle = language === 'KM'
    ? roleTitleKm || DASHBOARD_ROLES_KM[roleTitle] || roleTitle
    : roleTitle
  const currentPageKey = location.pathname.split('/').filter(Boolean).pop() || 'dashboard'
  const localizedPageTitle = language === 'KM'
    ? DASHBOARD_PAGE_LABELS_KM[currentPageKey] || currentPageKey
    : currentPageKey === 'dashboard' ? 'Overview' : currentPageKey

  useEffect(() => {
    const handleAuthChange = () => {
      setCurrentUser(authService.getStoredUser())
    }
    window.addEventListener('tyushop-auth-changed', handleAuthChange)
    return () => window.removeEventListener('tyushop-auth-changed', handleAuthChange)
  }, [])

  const handleNotificationClick = () => {
    toast({
      title: t('Notifications Hub', 'មជ្ឈមណ្ឌលការជូនដំណឹង'),
      description: t(
        'All system notifications, KHQR payments, and Telegram reports are up to date.',
        'ការជូនដំណឹងប្រព័ន្ធ ការទូទាត់ KHQR និងរបាយការណ៍ Telegram ទាំងអស់បានធ្វើបច្ចុប្បន្នភាព។'
      ),
      type: 'info',
    })
    setNotificationsCount(0)
  }

  const handleLogout = async () => {
    await authService.logout()
    toast({
      title: t('Signed Out', 'បានចាកចេញ'),
      description: t('Your session has been securely terminated.', 'វគ្គប្រើប្រាស់របស់អ្នកត្រូវបានបញ្ចប់ដោយសុវត្ថិភាព។'),
      type: 'info',
    })
    navigate('/login')
  }

  return (
    <div className="dashboard-shell flex min-h-screen bg-[radial-gradient(circle_at_top_right,hsl(221_83%_53%_/_0.06),transparent_34rem),hsl(210_40%_98%)] text-slate-800 dark:bg-[radial-gradient(circle_at_top_right,hsl(217_91%_60%_/_0.12),transparent_34rem),hsl(222_47%_7%)] dark:text-slate-100">
      {/* Desktop Sticky Sidebar - Permanently pinned to viewport when scrolling page */}
      <aside className="dashboard-sidebar sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-slate-200/80 bg-white/90 shadow-[8px_0_30px_-28px_rgba(15,23,42,0.45)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 lg:flex lg:w-64 2xl:w-72">
        {/* Brand */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
          <Link to="/" aria-label="TYUSHOP Home">
            <Logo size="md" name={storeSettings.store_name} logoUrl={storeSettings.store_logo_url} subtitle="WORKSPACE" />
          </Link>
        </div>

        {/* Role Badge Indicator */}
        <div className="px-3.5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 shrink-0">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {t('Active Workspace', 'កន្លែងធ្វើការសកម្ម')}
          </div>
          <div className="flex items-center gap-2.5 mt-1.5 min-w-0">
            <span className={cn('text-sm font-bold truncate min-w-0', roleColor)} title={localizedRoleTitle}>{localizedRoleTitle}</span>
            <Badge
              variant="outline"
              className="shrink-0 text-[11px] rounded-md border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 flex items-center gap-1 px-2 py-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> {t('Verified', 'បានផ្ទៀងផ្ទាត់')}
            </Badge>
          </div>
        </div>

        {/* Navigation Items - Self-scrolling if menu exceeds viewport height */}
        <nav className="dashboard-sidebar-nav flex-1 px-2.5 py-3.5 space-y-1 overflow-y-auto overscroll-contain">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.href
            const displayLabel = language === 'KM' ? item.labelKm || DASHBOARD_LABELS_KM[item.label] || item.label : item.label
            const displayBadge = language === 'KM' && item.badgeKm ? item.badgeKm : item.badge
            return (
              <Link
                key={item.label}
                to={item.href}
                className={cn(
                  'dashboard-nav-link flex min-h-10 items-center justify-between gap-2 rounded-xl border border-transparent px-2.5 py-2 text-sm font-medium leading-6 transition-all',
                  isActive
                    ? 'border-indigo-500/20 bg-indigo-600 font-semibold text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="dashboard-nav-label min-w-0 flex-1 leading-7 whitespace-normal">{displayLabel}</span>
                </div>
                {displayBadge && (
                  <span className="dashboard-nav-badge shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold leading-4 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {displayBadge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Storefront return link & footer */}
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <Link to="/">
            <Button
              variant="outline"
              size="sm"
              className="w-full h-11 text-sm gap-2 rounded-xl border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Home className="w-5 h-5" /> {t('Return to Storefront', 'ត្រឡប់ទៅហាង')}
            </Button>
          </Link>
          <div className="text-xs text-slate-400 text-center">
            {t('TYUSHOP Enterprise • Support 016 555 637', 'TYUSHOP សហគ្រាស • ជំនួយ 016 555 637')}
          </div>
        </div>
      </aside>

      {/* Responsive Mobile Drawer Navigation with Backdrop Support */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[86vw] bg-white dark:bg-slate-900 h-full shadow-2xl border-r border-slate-200 dark:border-slate-800 flex flex-col p-4 z-10 animate-in slide-in-from-left duration-300">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <Link to="/" aria-label="TYUSHOP Home">
                <Logo size="md" name={storeSettings.store_name} logoUrl={storeSettings.store_logo_url} subtitle="WORKSPACE" />
              </Link>
              <div className="flex items-center gap-2">
                <LanguageSwitcher variant="pill" />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="py-3.5 border-b border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">{t('Workspace', 'កន្លែងធ្វើការ')}</p>
              <p className={cn('text-sm font-bold mt-1', roleColor)}>{localizedRoleTitle}</p>
            </div>

            <nav className="flex-1 py-5 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.href
            const displayLabel = language === 'KM' ? item.labelKm || DASHBOARD_LABELS_KM[item.label] || item.label : item.label
                const displayBadge = language === 'KM' && item.badgeKm ? item.badgeKm : item.badge
                return (
                  <Link
                    key={item.label}
                    to={item.href}
                    onClick={() => setIsMobileSidebarOpen(false)}
                    className={cn(
                      'flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[15px] font-medium leading-6 transition-all',
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-5 h-5" />
                      <span className="dashboard-nav-label min-w-0 flex-1 leading-7">{displayLabel}</span>
                    </div>
                    {displayBadge && (
                      <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold leading-4 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {displayBadge}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <Link to="/" onClick={() => setIsMobileSidebarOpen(false)}>
                <Button variant="outline" size="sm" className="w-full text-xs gap-2 rounded-xl">
                  <Home className="w-5 h-5" /> {t('Return to Storefront', 'ត្រឡប់ទៅហាង')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="dashboard-topbar sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-3 py-2 shadow-[0_4px_18px_hsl(222_47%_11%_/_0.04)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/85 sm:px-5 sm:py-0 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open Navigation Drawer"
            >
              <Menu className="w-5 h-5" />
            </Button>

            {/* Breadcrumb */}
            <div className="dashboard-breadcrumb flex min-w-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Link to="/" className="shrink-0 hover:text-indigo-600 transition-colors">
                {t('Home', 'ទំព័រដើម')}
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="dashboard-breadcrumb-role max-w-[min(12rem,42vw)] truncate font-semibold text-slate-800 dark:text-slate-200">{localizedRoleTitle}</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline" />
              <span className="dashboard-breadcrumb-page capitalize hidden max-w-[min(10rem,30vw)] truncate sm:inline text-indigo-600 dark:text-indigo-400 font-medium">
                {localizedPageTitle}
              </span>
            </div>
          </div>

          {/* Right: Actions, Language Switcher, Notifications, Profile, Theme */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Language Switcher with Flag Pills */}
            <LanguageSwitcher variant="pill" />

            {/* Notification Icon */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNotificationClick}
              className="relative rounded-xl h-9 w-9 hover:bg-slate-100 dark:hover:bg-slate-800"
              title={t('Notifications', 'ការជូនដំណឹង')}
            >
              <Bell className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              {notificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-indigo-600 text-[9px] font-bold text-white flex items-center justify-center">
                  {notificationsCount}
                </span>
              )}
            </Button>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Profile Dropdown */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 rounded-xl pl-2 pr-3 h-9 border-slate-200 dark:border-slate-700"
              >
                {currentUser?.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser?.name || 'User'}
                    className="w-6 h-6 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0">
                    {(currentUser?.name || roleTitle).charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-semibold">
                  {currentUser?.name || roleTitle}
                </span>
              </Button>

              {isProfileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-100 shadow-xl z-50 animate-in fade-in-0 zoom-in-95 duration-150">
                    <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-bold truncate">{currentUser?.name || roleTitle}</p>
                      <p className="text-[11px] text-slate-500 truncate">{currentUser?.email}</p>
                    </div>

                    <div className="pt-1.5 space-y-0.5">
                      <Link
                        to={authService.isAdmin(currentUser) ? '/admin/profile' : '/profile'}
                        onClick={() => setIsProfileMenuOpen(false)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>{authService.isAdmin(currentUser) ? t('Edit Admin Profile', 'កែប្រែប្រវត្តិរូប Admin') : t('Edit My Profile', 'កែប្រែប្រវត្តិរូបខ្ញុំ')}</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileMenuOpen(false)
                          handleLogout()
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> {t('Sign Out', 'ចាកចេញ')}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Compact page content area with consistent full-width layout */}
        <main className="dashboard-content page-enter min-w-0 w-full flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-4 lg:p-5">
          <div key={location.pathname} className="min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
