import { useState, useEffect, type FormEvent } from 'react';
import { RefreshCw, Plus } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type { FestivalTemplate } from '../types';

interface AdminStats {
  totalUsers: number;
  activeSubscriptions: number;
  freeUsers: number;
  paidUsers: number;
  totalAdsGenerated: number;
  totalPostersCreated: number;
  estimatedMonthlyRevenueInr: number;
}

interface AdminUserRow {
  id: number;
  email: string;
  displayName: string;
  businessName: string;
  category: string;
  phone: string;
  role: string;
  planCode: string;
  subscriptionStatus: string;
  adsUsed: number;
  postersUsed: number;
  createdAt: string;
}

export default function AdminDashboardView() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [templates, setTemplates] = useState<FestivalTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const [newTpl, setNewTpl] = useState({
    slug: '',
    festivalName: '',
    tamilTitle: '',
    englishTitle: '',
    defaultOffer: '',
    defaultMessageTa: '',
    defaultMessageEn: '',
    accentColor: '#6D28D9',
    isPremium: false,
  });
  const [creatingTpl, setCreatingTpl] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load admin overview.');
      setStats(data.stats);
      setUsersList(data.users ?? []);
      setTemplates(data.templates ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handlePlanChange = async (userId: number, planCode: string, resetCredits = false) => {
    setUpdatingUserId(userId);
    setError('');
    try {
      const res = await authFetch('/api/admin/subscriptions', {
        method: 'PATCH',
        body: JSON.stringify({ userId, planCode, status: 'active', resetCredits }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update subscription.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update subscription.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleToggleTemplate = async (id: number, currentActive: boolean) => {
    try {
      const res = await authFetch(`/api/admin/templates/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !currentActive }),
      });
      if (res.ok) {
        setTemplates((prev) =>
          prev.map((t) => (t.id === id ? { ...t, isActive: !currentActive } : t)),
        );
      }
    } catch {
      // ignore
    }
  };

  const handleCreateTemplate = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingTpl(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/templates', {
        method: 'POST',
        body: JSON.stringify(newTpl),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create template.');
      setTemplates((prev) => [...prev, data.template]);
      setNewTpl({
        slug: '',
        festivalName: '',
        tamilTitle: '',
        englishTitle: '',
        defaultOffer: '',
        defaultMessageTa: '',
        defaultMessageEn: '',
        accentColor: '#6D28D9',
        isPremium: false,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create template.');
    } finally {
      setCreatingTpl(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-white outline-none focus:border-violet-600';

  if (loading && !stats) {
    return <p className="text-sm text-slate-500">Loading admin dashboard...</p>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage registered businesses, manual subscription activations, credits, and festival templates.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {error && <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{error}</p>}

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Users</p>
            <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
              {stats.totalUsers}
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {stats.freeUsers} free · {stats.paidUsers} paid
            </p>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Active Subscriptions</p>
            <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
              {stats.activeSubscriptions}
            </p>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">AI Ads / Posters</p>
            <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
              {stats.totalAdsGenerated}
              <span className="text-base font-normal text-slate-400"> / {stats.totalPostersCreated}</span>
            </p>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Est. Monthly Revenue</p>
            <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-violet-700 dark:text-violet-400">
              ₹{stats.estimatedMonthlyRevenueInr}
            </p>
          </div>
        </div>
      )}

      {/* User & Subscription Management Table */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Registered Users &amp; Subscriptions
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-6 py-3">Business / User</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Ads Used</th>
                <th className="px-4 py-3 text-right">Posters</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {usersList.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {u.businessName || u.displayName || 'Unnamed Workspace'}
                    </p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                    {u.category || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    {u.adsUsed}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    {u.postersUsed}
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      value={u.planCode}
                      disabled={updatingUserId === u.id}
                      onChange={(e) => handlePlanChange(u.id, e.target.value, false)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="free">Free (₹0)</option>
                      <option value="starter">Starter (₹99)</option>
                      <option value="pro">Pro (₹199)</option>
                    </select>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      disabled={updatingUserId === u.id}
                      onClick={() => handlePlanChange(u.id, u.planCode, true)}
                      className="text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      Reset Credits
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Festival Template Management */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-6">
        <h2 className="text-base font-bold text-slate-950 dark:text-white">
          Festival Template Management
        </h2>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800">
          {templates.map((tpl) => (
            <div key={tpl.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tpl.festivalName} — {tpl.englishTitle}
                </p>
                <p className="text-xs text-slate-500">
                  {tpl.slug} · {tpl.isPremium ? 'Pro' : 'Free'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleTemplate(tpl.id, tpl.isActive)}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  tpl.isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {tpl.isActive ? 'Active' : 'Hidden'}
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateTemplate} className="space-y-4">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Add Festival Template
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="slug (e.g. karthigai-deepam)"
              value={newTpl.slug}
              onChange={(e) => setNewTpl({ ...newTpl, slug: e.target.value.toLowerCase() })}
              className={inputClass}
            />
            <input
              type="text"
              required
              placeholder="Festival Name"
              value={newTpl.festivalName}
              onChange={(e) => setNewTpl({ ...newTpl, festivalName: e.target.value })}
              className={inputClass}
            />
            <input
              type="text"
              required
              placeholder="Tamil Title"
              value={newTpl.tamilTitle}
              onChange={(e) => setNewTpl({ ...newTpl, tamilTitle: e.target.value })}
              className={inputClass}
            />
            <input
              type="text"
              required
              placeholder="English Title"
              value={newTpl.englishTitle}
              onChange={(e) => setNewTpl({ ...newTpl, englishTitle: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Default Tamil message (use {{businessName}}, {{offer}}, {{phone}})"
              value={newTpl.defaultMessageTa}
              onChange={(e) => setNewTpl({ ...newTpl, defaultMessageTa: e.target.value })}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Default English message"
              value={newTpl.defaultMessageEn}
              onChange={(e) => setNewTpl({ ...newTpl, defaultMessageEn: e.target.value })}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={creatingTpl}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-950 dark:bg-violet-600 text-white cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{creatingTpl ? 'Adding...' : 'Add Template'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
