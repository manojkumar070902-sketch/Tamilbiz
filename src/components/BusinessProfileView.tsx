import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { Upload, Trash2, Check } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { compressImageFile } from '../lib/imageUtils';
import {
  BUSINESS_CATEGORIES,
  LANGUAGES,
  type BusinessProfile,
  type LanguageOption,
} from '../types';

interface BusinessProfileViewProps {
  profile: BusinessProfile | null;
  defaultOwnerName: string;
  onProfileSaved: (profile: BusinessProfile) => void;
}

export default function BusinessProfileView({
  profile,
  defaultOwnerName,
  onProfileSaved,
}: BusinessProfileViewProps) {
  const [form, setForm] = useState<BusinessProfile>({
    businessName: profile?.businessName || '',
    category: profile?.category || 'Small Retailer',
    ownerName: profile?.ownerName || defaultOwnerName || '',
    phone: profile?.phone || '',
    whatsapp: profile?.whatsapp || '',
    address: profile?.address || '',
    logoDataUrl: profile?.logoDataUrl || '',
    preferredLanguage: (profile?.preferredLanguage as LanguageOption) || 'Tamil + English',
    brandPrimary: profile?.brandPrimary || '#0F172A',
    brandSecondary: profile?.brandSecondary || '#6D28D9',
  });
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setForm({
        businessName: profile.businessName || '',
        category: profile.category || 'Small Retailer',
        ownerName: profile.ownerName || defaultOwnerName || '',
        phone: profile.phone || '',
        whatsapp: profile.whatsapp || '',
        address: profile.address || '',
        logoDataUrl: profile.logoDataUrl || '',
        preferredLanguage: (profile.preferredLanguage as LanguageOption) || 'Tamil + English',
        brandPrimary: profile.brandPrimary || '#0F172A',
        brandSecondary: profile.brandSecondary || '#6D28D9',
      });
    }
  }, [profile, defaultOwnerName]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageFile(file, 420, 0.85);
      setForm((prev) => ({ ...prev, logoDataUrl: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process logo.');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice(false);
    try {
      const res = await authFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save business profile.');
      }
      onProfileSaved(data.profile);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save business profile.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-white focus:border-violet-600 focus:ring-2 focus:ring-violet-600/15 outline-none transition-colors';

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          Business Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Saved details are inserted automatically into your AI advertisements, WhatsApp templates, and downloadable posters.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6"
      >
        {/* Logo Upload */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="w-20 h-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
            {form.logoDataUrl ? (
              <img
                src={form.logoDataUrl}
                alt="Business logo"
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <span className="text-xs font-semibold text-slate-400">No Logo</span>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-950 dark:text-white">Shop Logo</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Square PNG or JPEG works best on generated posters.
            </p>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, logoDataUrl: '' }))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Business Name
            </label>
            <input
              type="text"
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              placeholder="e.g., Sri Murugan Silks"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Business Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className={inputClass}
            >
              {BUSINESS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Owner Name
            </label>
            <input
              type="text"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              placeholder="e.g., Karthik Sundaram"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Preferred Marketing Language
            </label>
            <select
              value={form.preferredLanguage}
              onChange={(e) =>
                setForm({ ...form, preferredLanguage: e.target.value as LanguageOption })
              }
              className={inputClass}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g., +91 98400 12345"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              WhatsApp Number
            </label>
            <input
              type="tel"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="e.g., +91 98400 12345"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
            Business Address
          </label>
          <textarea
            rows={2}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Street, area, city, Tamil Nadu"
            className={inputClass}
          />
        </div>

        {/* Brand colors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Primary Brand Colour
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.brandPrimary}
                onChange={(e) => setForm({ ...form, brandPrimary: e.target.value })}
                className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
              />
              <input
                type="text"
                value={form.brandPrimary}
                onChange={(e) => setForm({ ...form, brandPrimary: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Accent Brand Colour
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.brandSecondary}
                onChange={(e) => setForm({ ...form, brandSecondary: e.target.value })}
                className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
              />
              <input
                type="text"
                value={form.brandSecondary}
                onChange={(e) => setForm({ ...form, brandSecondary: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{error}</p>
        )}

        <div className="flex items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Business Profile'}
          </button>

          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="w-4 h-4" />
              Profile saved
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
