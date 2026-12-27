import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Calendar,
  ChefHat,
  ClipboardList,
  Coffee,
  CreditCard,
  FileSpreadsheet,
  Globe,
  History,
  Hourglass,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  PieChart,
  QrCode,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Table2,
  Tags,
  TrendingUp,
  Truck,
  Users,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { usePlatformStore, type DateRangeKey } from '../../store/usePlatformStore';
import type { RoleName } from '../../types/platform';

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  external?: boolean;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
      { label: 'AI Business Assistant', to: '/admin/assistant', icon: Bot },
      { label: 'Live Activity', to: '/admin/live', icon: Activity },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Live Orders', to: '/admin/orders', icon: ShoppingBag },
      { label: 'Table Management', to: '/admin/tables', icon: Table2 },
      { label: 'Kitchen Display', to: '/kitchen', icon: ChefHat },
      { label: 'Menu Management', to: '/admin/menu', icon: Utensils },
      { label: 'QR Management', to: '/qr', icon: QrCode },
    ],
  },
  {
    title: 'INVENTORY',
    items: [
      { label: 'Inventory Overview', to: '/admin/inventory', icon: Boxes },
      { label: 'Imported Products', to: '/admin/imports', icon: Globe },
      { label: 'Batch & Expiry', to: '/admin/expiry', icon: Hourglass },
      { label: 'Suppliers', to: '/admin/suppliers', icon: Truck },
      { label: 'Purchase Orders', to: '/admin/purchases', icon: ClipboardList },
      { label: 'Wastage Management', to: '/admin/wastage', icon: Package },
      { label: 'Demand Forecasting', to: '/admin/forecast', icon: TrendingUp },
    ],
  },
  {
    title: 'BUSINESS INTELLIGENCE',
    items: [
      { label: 'Sales Analytics', to: '/admin/analytics', icon: BarChart3 },
      { label: 'Profitability', to: '/admin/profitability', icon: Wallet },
      { label: 'Menu Engineering', to: '/admin/menu-engineering', icon: PieChart },
      { label: 'Aggregator Analytics', to: '/admin/aggregators', icon: CreditCard },
      { label: 'Expense Management', to: '/admin/expenses', icon: Receipt },
    ],
  },
  {
    title: 'CUSTOMERS',
    items: [
      { label: 'Customer Directory', to: '/admin/customers', icon: Users },
      { label: 'Loyalty & Rewards', to: '/admin/loyalty', icon: Award },
      { label: 'Segmentation', to: '/admin/segments', icon: Tags },
      { label: 'WhatsApp Automation', to: '/admin/whatsapp', icon: MessageSquare },
      { label: 'Feedback & Reviews', to: '/admin/reviews', icon: Star },
    ],
  },
  {
    title: 'MARKETING',
    items: [
      { label: 'AI Content Studio', to: '/admin/content', icon: Sparkles },
      { label: 'Campaign Manager', to: '/admin/marketing', icon: Megaphone },
      { label: 'Content Calendar', to: '/admin/calendar', icon: Calendar },
      { label: 'Coupon Management', to: '/admin/coupons', icon: Percent },
      { label: 'Marketing ROI', to: '/admin/roi', icon: TrendingUp },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Reports', to: '/admin/reports', icon: FileSpreadsheet },
      { label: 'Staff Management', to: '/admin/staff', icon: ShieldCheck },
      { label: 'Integrations', to: '/admin/integrations', icon: Globe },
      { label: 'Audit Logs', to: '/admin/audit', icon: History },
      { label: 'Settings', to: '/admin/settings', icon: Settings },
    ],
  },
];

const ROLES: RoleName[] = [
  'OWNER',
  'MANAGER',
  'CASHIER',
  'KITCHEN_STAFF',
  'INVENTORY_MANAGER',
  'MARKETING_MANAGER',
  'SUPER_ADMIN',
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const navigate = useNavigate();

  const branches = usePlatformStore((s) => s.branches);
  const selectedBranchId = usePlatformStore((s) => s.selectedBranchId);
  const setBranch = usePlatformStore((s) => s.setBranch);
  const dateRange = usePlatformStore((s) => s.dateRange);
  const setDateRange = usePlatformStore((s) => s.setDateRange);
  const darkMode = usePlatformStore((s) => s.darkMode);
  const toggleDarkMode = usePlatformStore((s) => s.toggleDarkMode);
  const notifications = usePlatformStore((s) => s.notifications);
  const markNotificationRead = usePlatformStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = usePlatformStore(
    (s) => s.markAllNotificationsRead,
  );
  const currentRole = usePlatformStore((s) => s.currentRole);
  const currentUserName = usePlatformStore((s) => s.currentUserName);
  const setRole = usePlatformStore((s) => s.setRole);
  const logout = usePlatformStore((s) => s.logout);
  const isAuthenticated = usePlatformStore((s) => s.isAuthenticated);
  const loginDemo = usePlatformStore((s) => s.loginDemo);
  const settings = usePlatformStore((s) => s.settings);
  const resetDemoData = usePlatformStore((s) => s.resetDemoData);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return NAV_GROUPS.flatMap((g) => g.items).filter((item) =>
      item.label.toLowerCase().includes(q),
    );
  }, [globalSearch]);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta text-white">
              <Coffee className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold">
                Cafe Chalte Chalte SaaS
              </h1>
              <p className="text-xs text-slate-400">
                Restaurant, Cafe &amp; Imported Retail OS
              </p>
            </div>
          </div>
          <p className="mt-5 text-sm text-slate-300">
            Select a role to sign in to the authenticated Demo Environment:
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => loginDemo(role)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-left text-xs font-semibold text-slate-100 transition hover:border-terracotta hover:bg-slate-800/80"
              >
                {role.replace('_', ' ')}
              </button>
            ))}
          </div>
          <div className="mt-6 border-t border-slate-800 pt-4 text-center">
            <Link
              to="/t/D5"
              className="text-xs font-semibold text-terracotta-soft hover:underline"
            >
              Return to Customer QR Ordering (/t/D5)
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div
        className={`flex items-center justify-between border-b px-4 py-3.5 ${
          darkMode ? 'border-zinc-800' : 'border-slate-200'
        }`}
      >
        <Link to="/admin" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-terracotta text-white">
            <Coffee className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="truncate">
              <p className="truncate font-serif text-base font-bold leading-tight">
                Cafe Chalte Chalte OS
              </p>
              <p className="truncate text-[10px] font-medium text-slate-400">
                Cafe &amp; Retail SaaS
              </p>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800 lg:block"
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[10px] font-bold tracking-wider text-slate-400">
                {group.title}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                        isActive
                          ? 'bg-terracotta text-white shadow-sm'
                          : darkMode
                            ? 'text-zinc-300 hover:bg-zinc-800'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div
        className={`border-t p-3 ${
          darkMode ? 'border-zinc-800' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{currentUserName}</p>
              <select
                value={currentRole}
                onChange={(e) => setRole(e.target.value as RoleName)}
                className={`mt-0.5 w-full rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                  darkMode
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`flex min-h-screen ${
        darkMode
          ? 'dark bg-zinc-950 text-zinc-100'
          : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r transition-all duration-200 lg:block ${
          collapsed ? 'w-16' : 'w-64'
        } ${darkMode ? 'border-zinc-800 bg-zinc-900' : 'border-slate-200 bg-white'}`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className={`relative z-10 h-full w-64 ${
              darkMode ? 'bg-zinc-900' : 'bg-white'
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1 text-slate-400"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-md ${
            darkMode
              ? 'border-zinc-800 bg-zinc-900/90'
              : 'border-slate-200 bg-white/90'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Jump to module…"
                className={`w-44 rounded-xl border py-1.5 pl-8 pr-3 text-xs outline-none sm:w-56 ${
                  darkMode
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
                }`}
              />
              {searchResults.length > 0 && (
                <div
                  className={`absolute left-0 top-full mt-1 w-60 rounded-xl border p-1.5 shadow-lg ${
                    darkMode
                      ? 'border-zinc-700 bg-zinc-900'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  {searchResults.slice(0, 6).map((res) => (
                    <button
                      key={res.to}
                      type="button"
                      onClick={() => {
                        navigate(res.to);
                        setGlobalSearch('');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-terracotta/10"
                    >
                      <res.icon className="h-3.5 w-3.5 text-terracotta" />
                      <span>{res.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Branch Switcher */}
            <select
              value={selectedBranchId}
              onChange={(e) => setBranch(e.target.value)}
              className={`hidden rounded-xl border px-2.5 py-1.5 text-xs font-medium sm:block ${
                darkMode
                  ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <option value="ALL">All Branches (2)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            {/* Date Range Filter */}
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
              className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                darkMode
                  ? 'border-zinc-700 bg-zinc-800 text-zinc-100'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="month">This month</option>
              <option value="last_month">Last month</option>
              <option value="year">This year</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {settings.demoMode && (
              <span className="hidden items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-600 md:inline-flex">
                DEMO MODE
              </span>
            )}

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="hidden items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-zinc-700 dark:hover:bg-zinc-800 md:inline-flex"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>

            <Link
              to="/t/D5"
              className="rounded-xl border border-terracotta/30 bg-terracotta/10 px-2.5 py-1.5 text-xs font-semibold text-terracotta hover:bg-terracotta hover:text-white"
            >
              QR Menu
            </Link>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded-xl border border-slate-200 p-1.5 dark:border-zinc-700"
              aria-label="Toggle theme"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-xl border border-slate-200 p-1.5 dark:border-zinc-700"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className={`absolute right-0 top-full mt-2 w-80 rounded-2xl border p-3 shadow-xl ${
                    darkMode
                      ? 'border-zinc-700 bg-zinc-900'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-terracotta"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          navigate(n.link);
                          setNotifOpen(false);
                        }}
                        className={`w-full rounded-xl p-2.5 text-left text-xs transition ${
                          n.read
                            ? 'opacity-65'
                            : darkMode
                              ? 'bg-zinc-800'
                              : 'bg-slate-50'
                        }`}
                      >
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {n.message}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>

      {/* Reset Demo Confirmation Modal */}
      {resetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className={`w-full max-w-sm rounded-2xl border p-6 shadow-xl ${
              darkMode
                ? 'border-zinc-700 bg-zinc-900'
                : 'border-slate-200 bg-white'
            }`}
          >
            <h3 className="text-base font-bold">Reset Demo Dataset?</h3>
            <p className="mt-1.5 text-xs text-slate-500">
              This regenerates the 90-day relational demo data (5,130+ orders, 520 customers, 192 products) without affecting any production database.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold dark:border-zinc-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setResetConfirmOpen(false);
                }}
                className="rounded-xl bg-terracotta px-3.5 py-2 text-xs font-semibold text-white"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
