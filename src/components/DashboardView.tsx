import {
  FileText,
  Image as ImageIcon,
  MessageCircle,
  CalendarDays,
  ShoppingBag,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { formatShortDate } from '../lib/imageUtils';
import type { AppSection, WorkspaceState } from '../types';

interface DashboardViewProps {
  workspace: WorkspaceState;
  onNavigate: (section: AppSection) => void;
}

export default function DashboardView({ workspace, onNavigate }: DashboardViewProps) {
  const businessName = workspace.profile?.businessName?.trim();
  const profileIncomplete = !businessName || !workspace.profile?.phone?.trim();

  const quickActions: Array<{
    id: AppSection;
    title: string;
    subtitle: string;
    icon: typeof FileText;
  }> = [
    {
      id: 'ad-generator',
      title: 'Create Advertisement',
      subtitle: 'Tamil & English AI ad copy',
      icon: FileText,
    },
    {
      id: 'poster-studio',
      title: 'Create Poster',
      subtitle: 'Download PNG or JPEG',
      icon: ImageIcon,
    },
    {
      id: 'whatsapp',
      title: 'WhatsApp Content',
      subtitle: 'Ready promotional messages',
      icon: MessageCircle,
    },
    {
      id: 'festivals',
      title: 'Festival Offers',
      subtitle: 'Pongal, Diwali & Puthandu',
      icon: CalendarDays,
    },
    {
      id: 'catalogue',
      title: 'Product Catalogue',
      subtitle: `${workspace.counts.totalProducts} saved products`,
      icon: ShoppingBag,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Welcome back{workspace.profile?.ownerName || workspace.user.displayName ? `, ${workspace.profile?.ownerName || workspace.user.displayName}` : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            {businessName || 'Your Business Workspace'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {workspace.profile?.category || 'Small Retailer'} · {workspace.profile?.preferredLanguage || 'Tamil + English'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('ad-generator')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>New AI Ad</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Onboarding prompt if profile incomplete */}
      {profileIncomplete && (
        <div className="p-5 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Building2 className="w-5 h-5 text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-950 dark:text-white">
                Complete your business profile
              </p>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                Add your shop name, logo, WhatsApp number, and address so every advertisement and poster uses them automatically.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 text-sm font-semibold text-violet-800 dark:text-violet-200 bg-white dark:bg-slate-900 border border-violet-300 dark:border-violet-700 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Set Up Profile
          </button>
        </div>
      )}

      {/* 4 KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Ads Generated
          </p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {workspace.counts.totalAds}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Posters Created
          </p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {workspace.counts.totalPosters}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Remaining AI Credits
          </p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-violet-700 dark:text-violet-400">
            {workspace.credits.adsRemaining}
            <span className="text-base font-normal text-slate-400">
              /{workspace.credits.adsLimit}
            </span>
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Current Plan
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-950 dark:text-white capitalize">
            {workspace.subscription.plan?.name || workspace.subscription.planCode}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {workspace.credits.postersRemaining} posters left
          </p>
        </div>
      </div>

      {/* Quick actions */}
      <section>
        <h2 className="text-base font-bold text-slate-950 dark:text-white mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => onNavigate(action.id)}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-500 text-left transition-colors cursor-pointer group"
              >
                <Icon className="w-5 h-5 text-violet-700 dark:text-violet-400" />
                <p className="mt-3 text-sm font-semibold text-slate-950 dark:text-white group-hover:text-violet-700 dark:group-hover:text-violet-300">
                  {action.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {action.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Recent Advertisements
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('ad-generator')}
              className="text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
            >
              Open generator
            </button>
          </div>

          {workspace.recentAds.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No advertisements generated yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('ad-generator')}
                className="mt-3 text-sm font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
              >
                Generate your first Tamil or English ad
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {workspace.recentAds.map((ad) => (
                <li key={ad.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {ad.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {ad.language} · {ad.tone} · {formatShortDate(ad.createdAt)}
                    </p>
                  </div>
                  {ad.productPrice && (
                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      {ad.productPrice}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Recent Posters
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('poster-studio')}
              className="text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
            >
              Open studio
            </button>
          </div>

          {workspace.recentPosters.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No posters exported yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('poster-studio')}
                className="mt-3 text-sm font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
              >
                Design your first promotional poster
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {workspace.recentPosters.map((poster) => (
                <li key={poster.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {poster.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {poster.sizeId} · {poster.exportedFormat.toUpperCase()} · {formatShortDate(poster.createdAt)}
                    </p>
                  </div>
                  {poster.offerPrice && (
                    <span className="text-xs font-mono tabular-nums text-violet-700 dark:text-violet-400 shrink-0">
                      {poster.offerPrice}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
