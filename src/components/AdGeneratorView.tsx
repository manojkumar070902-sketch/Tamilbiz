import { useState, useEffect, type FormEvent } from 'react';
import {
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Save,
  MessageCircle,
  Image as ImageIcon,
  AlertCircle,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { formatShortDate } from '../lib/imageUtils';
import {
  AD_TONES,
  LANGUAGES,
  buildWhatsAppUrl,
  type Advertisement,
  type AdToneOption,
  type BusinessProfile,
  type CreditsState,
  type LanguageOption,
  type PrefillPayload,
  type Product,
} from '../types';

interface AdGeneratorViewProps {
  profile: BusinessProfile | null;
  credits: CreditsState;
  aiConfigured: boolean;
  products: Product[];
  prefill: PrefillPayload | null;
  onClearPrefill: () => void;
  onCreditsUpdated: (partial: Partial<CreditsState>) => void;
  onSendToPoster: (payload: PrefillPayload) => void;
  onRefreshWorkspace: () => void;
}

type EditableAdFields = Pick<
  Advertisement,
  'headline' | 'shortAd' | 'detailedAd' | 'whatsappMessage' | 'instagramCaption' | 'facebookPost'
>;

const OUTPUT_FIELDS: Array<{ key: keyof EditableAdFields; label: string; rows: number }> = [
  { key: 'headline', label: 'Promotional Headline', rows: 2 },
  { key: 'shortAd', label: 'Short Advertisement', rows: 3 },
  { key: 'detailedAd', label: 'Detailed Advertisement', rows: 5 },
  { key: 'whatsappMessage', label: 'WhatsApp Message', rows: 6 },
  { key: 'instagramCaption', label: 'Instagram Caption', rows: 5 },
  { key: 'facebookPost', label: 'Facebook Post', rows: 5 },
];

export default function AdGeneratorView({
  profile,
  credits,
  aiConfigured,
  products,
  prefill,
  onClearPrefill,
  onCreditsUpdated,
  onSendToPoster,
  onRefreshWorkspace,
}: AdGeneratorViewProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [offerDetails, setOfferDetails] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('Local families & regular customers');
  const [language, setLanguage] = useState<LanguageOption>(
    (profile?.preferredLanguage as LanguageOption) || 'Tamil + English',
  );
  const [tone, setTone] = useState<AdToneOption>('Attractive');

  const [generating, setGenerating] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [error, setError] = useState('');
  const [activeAd, setActiveAd] = useState<Advertisement | null>(null);
  const [editable, setEditable] = useState<EditableAdFields | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const [history, setHistory] = useState<Advertisement[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await authFetch('/api/ads');
      if (res.ok) {
        const data = await res.json();
        setHistory(data.advertisements ?? []);
      }
    } catch {
      // ignore transient history errors
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (prefill) {
      if (prefill.productId) setSelectedProductId(String(prefill.productId));
      if (prefill.productName) setProductName(prefill.productName);
      if (prefill.productPrice !== undefined) setProductPrice(prefill.productPrice);
      if (prefill.offerDetails !== undefined) setOfferDetails(prefill.offerDetails);
      if (prefill.description !== undefined) setDescription(prefill.description);
      if (prefill.tone) setTone(prefill.tone);
      if (prefill.language) setLanguage(prefill.language);
      onClearPrefill();
    }
  }, [prefill, onClearPrefill]);

  const handleSelectCatalogueProduct = (idStr: string) => {
    setSelectedProductId(idStr);
    const found = products.find((p) => String(p.id) === idStr);
    if (found) {
      setProductName(found.name);
      setProductPrice(found.price);
      setOfferDetails(found.offerPrice ? `Offer Price: ${found.offerPrice}` : '');
      setDescription(found.description);
    }
  };

  const applyAdToEditor = (ad: Advertisement) => {
    setActiveAd(ad);
    setEditable({
      headline: ad.headline,
      shortAd: ad.shortAd,
      detailedAd: ad.detailedAd,
      whatsappMessage: ad.whatsappMessage,
      instagramCaption: ad.instagramCaption,
      facebookPost: ad.facebookPost,
    });
    setSavedFlag(false);
    setError('');
  };

  const runGeneration = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!productName.trim()) {
      setError('Please enter a product or offer name.');
      return;
    }

    setGenerating(true);
    setError('');
    setSavedFlag(false);
    try {
      const res = await authFetch('/api/ads/generate', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedProductId ? Number(selectedProductId) : null,
          productName: productName.trim(),
          productPrice: productPrice.trim(),
          offerDetails: offerDetails.trim(),
          description: description.trim(),
          audience: audience.trim() || 'Local customers',
          language,
          tone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate advertisement.');
      }
      applyAdToEditor(data.advertisement);
      if (data.credits) {
        onCreditsUpdated(data.credits);
      }
      setHistory((prev) => [data.advertisement, ...prev]);
      onRefreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Advertisement generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdits = async () => {
    if (!activeAd || !editable) return;
    setSavingEdits(true);
    setError('');
    setSavedFlag(false);
    try {
      const res = await authFetch(`/api/ads/${activeAd.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editable),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save edits.');
      }
      setActiveAd(data.advertisement);
      setHistory((prev) =>
        prev.map((item) => (item.id === data.advertisement.id ? data.advertisement : item)),
      );
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your edits.');
    } finally {
      setSavingEdits(false);
    }
  };

  const handleDeleteAd = async (id: number) => {
    try {
      const res = await authFetch(`/api/ads/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setHistory((prev) => prev.filter((a) => a.id !== id));
        if (activeAd?.id === id) {
          setActiveAd(null);
          setEditable(null);
        }
        onRefreshWorkspace();
      }
    } catch {
      // leave UI intact on error
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setError('Clipboard access was denied. Please select and copy the text manually.');
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-white focus:border-violet-600 focus:ring-2 focus:ring-violet-600/15 outline-none transition-colors';

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            AI Advertisement Generator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate six ready-to-use promotional formats in Tamil, English, or bilingual Tamil + English.
          </p>
        </div>
        <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          Credits remaining: <span className="font-bold text-violet-700 dark:text-violet-400">{credits.adsRemaining}</span> / {credits.adsLimit}
        </p>
      </div>

      {!aiConfigured && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-900 dark:text-amber-200">
            The AI service key is not configured on this server yet. Please configure it in the Secrets panel before generating new advertisements.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form */}
        <form
          onSubmit={runGeneration}
          className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-950 dark:text-white">
            Campaign Details
          </h2>

          {products.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Fill from Product Catalogue (optional)
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleSelectCatalogueProduct(e.target.value)}
                className={inputClass}
              >
                <option value="">Choose a saved product...</option>
                {products.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name} {p.price ? `(${p.price})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Product or Offer Name
            </label>
            <input
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g., Kanchipuram Silk Saree Collection"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                Product Price
              </label>
              <input
                type="text"
                value={productPrice}
                onChange={(e) => setProductPrice(e.target.value)}
                placeholder="e.g., ₹4,999"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageOption)}
                className={inputClass}
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Offer Details
            </label>
            <input
              type="text"
              value={offerDetails}
              onChange={(e) => setOfferDetails(e.target.value)}
              placeholder="e.g., Flat 15% off this weekend"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Product Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mention real highlights only (material, size, warranty, freshness)"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                Target Audience
              </label>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g., College students, families"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                Advertisement Tone
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as AdToneOption)}
                className={inputClass}
              >
                {AD_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={generating || credits.adsRemaining <= 0}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {generating ? 'Generating ad copy...' : 'Generate Advertisement'}
          </button>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Using saved shop details: {profile?.businessName || 'Not set yet (edit in Business Profile)'}
          </p>
        </form>

        {/* Right: Generated Outputs */}
        <div className="lg:col-span-7 space-y-5">
          {!editable ? (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                Your 6 ad formats will appear here
              </p>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Fill in your product details on the left and click Generate Advertisement. Every generated block can be edited, copied, saved, and shared on WhatsApp.
              </p>
            </div>
          ) : (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-bold text-slate-950 dark:text-white">
                    {activeAd?.productName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeAd?.language} · {activeAd?.tone}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => runGeneration()}
                    disabled={generating || credits.adsRemaining <= 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                    <span>Regenerate</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveEdits}
                    disabled={savingEdits}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-950 dark:bg-violet-600 text-white hover:bg-slate-800 dark:hover:bg-violet-500 cursor-pointer disabled:opacity-50"
                  >
                    {savedFlag ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{savedFlag ? 'Saved' : savingEdits ? 'Saving...' : 'Save Edits'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSendToPoster({
                        productName: activeAd?.productName || productName,
                        productPrice: activeAd?.productPrice || productPrice,
                        offerDetails: activeAd?.offerDetails || offerDetails,
                        headline: editable.headline,
                        language: activeAd?.language || language,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Make Poster</span>
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {OUTPUT_FIELDS.map(({ key, label, rows }) => (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {label}
                      </label>
                      <div className="flex items-center gap-2">
                        {key === 'whatsappMessage' && (
                          <a
                            href={buildWhatsAppUrl(profile?.whatsapp || '', editable[key])}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-md hover:bg-emerald-100 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Share</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopy(key, editable[key])}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                        >
                          {copiedKey === key ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={rows}
                      value={editable[key]}
                      onChange={(e) =>
                        setEditable((prev) =>
                          prev ? { ...prev, [key]: e.target.value } : prev,
                        )
                      }
                      className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-violet-600 focus:bg-white dark:focus:bg-slate-950 outline-none transition-colors"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Saved History */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="text-base font-bold text-slate-950 dark:text-white mb-4">
              Saved Advertisements
            </h2>
            {loadingHistory ? (
              <p className="text-sm text-slate-500">Loading history...</p>
            ) : history.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your generated advertisements will be saved here automatically.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => applyAdToEditor(item)}
                      className="text-left min-w-0 flex-1 group cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-violet-700 dark:group-hover:text-violet-400 truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {item.language} · {item.tone} · {formatShortDate(item.createdAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAd(item.id)}
                      aria-label="Delete advertisement"
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
