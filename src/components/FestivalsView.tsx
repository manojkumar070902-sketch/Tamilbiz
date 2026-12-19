import { useState, useEffect } from 'react';
import { Copy, Check, MessageCircle, Image as ImageIcon, FileText } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import {
  buildWhatsAppUrl,
  type BusinessProfile,
  type FestivalTemplate,
  type PrefillPayload,
} from '../types';

interface FestivalsViewProps {
  profile: BusinessProfile | null;
  onSendToPoster: (payload: PrefillPayload) => void;
  onSendToAdGenerator: (payload: PrefillPayload) => void;
}

export default function FestivalsView({
  profile,
  onSendToPoster,
  onSendToAdGenerator,
}: FestivalsViewProps) {
  const [templates, setTemplates] = useState<FestivalTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [customOffer, setCustomOffer] = useState('');
  const [lang, setLang] = useState<'ta' | 'en'>('ta');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    authFetch('/api/festivals')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load templates.');
        setTemplates(data.templates ?? []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Could not load festival templates.');
      })
      .finally(() => setLoading(false));
  }, []);

  const interpolateMessage = (tpl: FestivalTemplate) => {
    const raw = lang === 'ta' ? tpl.defaultMessageTa : tpl.defaultMessageEn;
    return raw
      .replaceAll('{{businessName}}', profile?.businessName || 'Our Shop')
      .replaceAll('{{offer}}', customOffer.trim() || tpl.defaultOffer)
      .replaceAll('{{phone}}', profile?.whatsapp || profile?.phone || 'Call our store')
      .replaceAll('{{address}}', profile?.address || 'Visit our store');
  };

  const handleCopy = async (tpl: FestivalTemplate) => {
    try {
      await navigator.clipboard.writeText(interpolateMessage(tpl));
      setCopiedSlug(tpl.slug);
      setTimeout(() => setCopiedSlug(null), 1800);
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Festival Marketing Templates
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Customize Pongal, Diwali, Tamil New Year, and local seasonal offers with your saved shop details.
          </p>
        </div>

        <div className="flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setLang('ta')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              lang === 'ta'
                ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            தமிழ் Message
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              lang === 'en'
                ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            English Message
          </button>
        </div>
      </div>

      {/* Custom offer override */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 shrink-0">
          Your Festival Offer:
        </label>
        <input
          type="text"
          value={customOffer}
          onChange={(e) => setCustomOffer(e.target.value)}
          placeholder="e.g., Flat 20% off on silk sarees from Jan 12 to Jan 16"
          className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-950 dark:text-white focus:border-violet-600 outline-none"
        />
      </div>

      {error && <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 rounded-xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {templates.map((tpl) => {
            const msg = interpolateMessage(tpl);
            return (
              <div
                key={tpl.id}
                className="rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col"
              >
                <div
                  className="h-32 relative p-5 flex flex-col justify-end overflow-hidden"
                  style={{ backgroundColor: tpl.accentColor }}
                >
                  {tpl.imageUrl && (
                    <img
                      src={tpl.imageUrl}
                      alt={`${tpl.festivalName} backdrop`}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-slate-950/15" />
                  <div className="relative z-10">
                    <p className="text-xs font-medium text-slate-200">
                      {tpl.festivalName}
                      {tpl.isPremium ? ' · Pro Template' : ''}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-white leading-snug">
                      {lang === 'ta' ? tpl.tamilTitle : tpl.englishTitle}
                    </h3>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {msg}
                  </p>

                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(tpl)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {copiedSlug === tpl.slug ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <a
                        href={buildWhatsAppUrl(profile?.whatsapp || '', msg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSendToPoster({
                            productName: customOffer.trim() || tpl.englishTitle,
                            headline: lang === 'ta' ? tpl.tamilTitle : tpl.englishTitle,
                            offerDetails: customOffer.trim() || tpl.defaultOffer,
                            backgroundKey: tpl.backgroundKey,
                            language: lang === 'ta' ? 'Tamil' : 'English',
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg bg-slate-950 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Poster</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSendToAdGenerator({
                            productName: `${tpl.festivalName} Special Campaign`,
                            offerDetails: customOffer.trim() || tpl.defaultOffer,
                            description: tpl.subtitle,
                            tone: 'Festival offer',
                            language: lang === 'ta' ? 'Tamil' : 'English',
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg border border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>AI Ad</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
