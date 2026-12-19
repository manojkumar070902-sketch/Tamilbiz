import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  FileText,
  Image as ImageIcon,
  CalendarDays,
  MessageCircle,
  ShoppingBag,
  Building2,
  CreditCard,
  Shield,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import type { AppSection, WorkspaceState } from '../types';

interface AppShellProps {
  workspace: WorkspaceState;
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

const SECTION_LABELS: Record<AppSection, string> = {
  dashboard: 'Dashboard',
  'ad-generator': 'AI Ad Generator',
  'poster-studio': 'Poster Studio',
  festivals: 'Festival Offers',
  whatsapp: 'WhatsApp Content',
  catalogue: 'Product Catalogue',
  profile: 'Business Profile',
  subscription: 'Subscription & Credits',
  admin: 'Admin Dashboard',
};

export default function AppShell({
  workspace,
  activeSection,
  onSelectSection,
  darkMode,
  onToggleTheme,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppSection; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ad-generator', label: 'AI Ad Generator', icon: FileText },
    { id: 'poster-studio', label: 'Poster Studio', icon: ImageIcon },
    { id: 'festivals', label: 'Festival Offers', icon: CalendarDays },
    { id: 'whatsapp', label: 'WhatsApp Content', icon: MessageCircle },
    { id: 'catalogue', label: 'Product Catalogue', icon: ShoppingBag },
    { id: 'profile', label: 'Business Profile', icon: Building2 },
    { id: 'subscription', label: 'Subscription', icon: CreditCard },
  ];

  if (workspace.user.isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin Dashboard', icon: Shield });
  }

  const handleSelect = (section: AppSection) => {
    onSelectSection(section);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="h-full flex flex-col bg-slate-950 text-slate-200 border-r border-slate-800">
      <div className="px-6 h-16 flex items-center justify-between border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="text-xl font-bold tracking-tight text-white cursor-pointer"
        >
          TamilBiz
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-800/80">
        <p className="px-2 text-xs text-slate-400">Active workspace</p>
        <p className="px-2 mt-1 text-sm font-semibold text-white truncate">
          {workspace.profile?.businessName || workspace.user.displayName || workspace.user.email}
        </p>
        <p className="px-2 mt-0.5 text-xs text-violet-300 font-medium capitalize">
          {workspace.subscription.plan?.name || `${workspace.subscription.planCode} plan`}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors text-left whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Real usage meter */}
      <div className="px-4 py-4 border-t border-slate-800/80 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>AI Ad Credits</span>
            <span className="font-mono tabular-nums text-slate-200">
              {workspace.credits.adsRemaining}/{workspace.credits.adsLimit}
            </span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-violet-500 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    ((workspace.credits.adsLimit - workspace.credits.adsRemaining) /
                      Math.max(1, workspace.credits.adsLimit)) *
                      100,
                  ),
                )}%`,
              }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
              <span>TamilBiz</span>
              <span className="mx-2 text-slate-300 dark:text-slate-700">/</span>
              <span className="font-semibold text-slate-950 dark:text-white">
                {SECTION_LABELS[activeSection]}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelect('ad-generator')}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Create Ad
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
