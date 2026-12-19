import { useState, useEffect, useRef, useCallback, type ChangeEvent } from 'react';
import { Download, Share2, Upload, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { compressImageFile } from '../lib/imageUtils';
import type {
  BusinessProfile,
  CreditsState,
  LanguageOption,
  PrefillPayload,
} from '../types';

interface PosterStudioViewProps {
  profile: BusinessProfile | null;
  credits: CreditsState;
  prefill: PrefillPayload | null;
  onClearPrefill: () => void;
  onCreditsUpdated: (partial: Partial<CreditsState>) => void;
  onRefreshWorkspace: () => void;
}

const POSTER_SIZES = [
  { id: 'ig-square', label: 'Instagram Square', width: 1080, height: 1080 },
  { id: 'ig-portrait', label: 'Instagram Portrait', width: 1080, height: 1350 },
  { id: 'wa-status', label: 'WhatsApp Status', width: 1080, height: 1920 },
  { id: 'fb-post', label: 'Facebook Post', width: 1200, height: 1200 },
] as const;

type PosterSizeId = (typeof POSTER_SIZES)[number]['id'];

const POSTER_THEMES = [
  {
    id: 'navy-purple',
    label: 'Royal Navy & Purple',
    bgTop: '#0B1221',
    bgBottom: '#2E1065',
    text: '#FFFFFF',
    muted: '#CBD5E1',
    accent: '#A78BFA',
    offerBg: '#7C3AED',
    offerText: '#FFFFFF',
    imageUrl: '',
  },
  {
    id: 'pongal-gold',
    label: 'Pongal Gold Silk',
    bgTop: '#FEF3C7',
    bgBottom: '#FDE68A',
    text: '#1E1B4B',
    muted: '#475569',
    accent: '#B45309',
    offerBg: '#92400E',
    offerText: '#FFFFFF',
    imageUrl: '/src/assets/images/festival_pongal_bg_1797615307154.jpg',
  },
  {
    id: 'diwali-night',
    label: 'Diwali Night Diya',
    bgTop: '#080E1A',
    bgBottom: '#1E1B4B',
    text: '#FFFFFF',
    muted: '#E2E8F0',
    accent: '#FBBF24',
    offerBg: '#D97706',
    offerText: '#0F172A',
    imageUrl: '/src/assets/images/festival_diwali_bg_1797615307254.jpg',
  },
  {
    id: 'clean-white',
    label: 'Clean Studio White',
    bgTop: '#FFFFFF',
    bgBottom: '#F1F5F9',
    text: '#0F172A',
    muted: '#475569',
    accent: '#6D28D9',
    offerBg: '#0F172A',
    offerText: '#FFFFFF',
    imageUrl: '',
  },
  {
    id: 'crimson-festive',
    label: 'Festive Crimson',
    bgTop: '#450A0A',
    bgBottom: '#7F1D1D',
    text: '#FFFFFF',
    muted: '#FEE2E2',
    accent: '#FCD34D',
    offerBg: '#F59E0B',
    offerText: '#1F2937',
    imageUrl: '',
  },
  {
    id: 'emerald-night',
    label: 'Emerald Heritage',
    bgTop: '#022C22',
    bgBottom: '#064E3B',
    text: '#FFFFFF',
    muted: '#D1FAE5',
    accent: '#FDE047',
    offerBg: '#D97706',
    offerText: '#FFFFFF',
    imageUrl: '',
  },
];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export default function PosterStudioView({
  profile,
  credits,
  prefill,
  onClearPrefill,
  onCreditsUpdated,
  onRefreshWorkspace,
}: PosterStudioViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [sizeId, setSizeId] = useState<PosterSizeId>('ig-square');
  const [themeId, setThemeId] = useState('navy-purple');
  const [language, setLanguage] = useState<LanguageOption>(
    (profile?.preferredLanguage as LanguageOption) || 'Tamil + English',
  );
  const [productName, setProductName] = useState('Special Store Offer');
  const [headline, setHeadline] = useState('சிறப்பு சலுகை — இன்றே வருகை தாருங்கள்');
  const [price, setPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [contactInfo, setContactInfo] = useState(
    [profile?.whatsapp || profile?.phone, profile?.address].filter(Boolean).join(' · '),
  );
  const [shopName, setShopName] = useState(profile?.businessName || 'Your Shop Name');
  const [productImageUrl, setProductImageUrl] = useState('');
  const [logoImageUrl, setLogoImageUrl] = useState(profile?.logoDataUrl || '');

  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (profile) {
      if (profile.businessName) setShopName(profile.businessName);
      if (profile.logoDataUrl) setLogoImageUrl(profile.logoDataUrl);
      const builtContact = [profile.whatsapp || profile.phone, profile.address]
        .filter(Boolean)
        .join(' · ');
      if (builtContact) setContactInfo(builtContact);
    }
  }, [profile]);

  useEffect(() => {
    if (prefill) {
      if (prefill.productName) setProductName(prefill.productName);
      if (prefill.headline) setHeadline(prefill.headline);
      if (prefill.productPrice !== undefined) setPrice(prefill.productPrice);
      if (prefill.offerDetails !== undefined) setOfferPrice(prefill.offerDetails);
      if (prefill.imageDataUrl) setProductImageUrl(prefill.imageDataUrl);
      if (prefill.backgroundKey) setThemeId(prefill.backgroundKey);
      if (prefill.language) setLanguage(prefill.language);
      onClearPrefill();
    }
  }, [prefill, onClearPrefill]);

  const currentSize = POSTER_SIZES.find((s) => s.id === sizeId) ?? POSTER_SIZES[0];
  const currentTheme = POSTER_THEMES.find((t) => t.id === themeId) ?? POSTER_THEMES[0];

  const renderPoster = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = currentSize.width;
    canvas.height = currentSize.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const pad = Math.round(W * 0.068);

    // Base gradient background
    const grad = ctx.createLinearGradient(0, 0, W * 0.3, H);
    grad.addColorStop(0, currentTheme.bgTop);
    grad.addColorStop(1, currentTheme.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Optional festive backdrop image
    if (currentTheme.imageUrl) {
      const bgImg = await loadImageElement(currentTheme.imageUrl);
      if (bgImg) {
        const scale = Math.max(W / bgImg.width, H / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
        // Subtle scrim for crisp typography contrast
        const scrim = ctx.createLinearGradient(0, 0, 0, H);
        if (currentTheme.id === 'pongal-gold') {
          scrim.addColorStop(0, 'rgba(255,251,235,0.68)');
          scrim.addColorStop(0.55, 'rgba(255,251,235,0.45)');
          scrim.addColorStop(1, 'rgba(254,243,199,0.82)');
        } else {
          scrim.addColorStop(0, 'rgba(8,14,26,0.72)');
          scrim.addColorStop(0.55, 'rgba(8,14,26,0.45)');
          scrim.addColorStop(1, 'rgba(8,14,26,0.82)');
        }
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // Subtle hairline outer frame
    ctx.strokeStyle =
      currentTheme.text === '#FFFFFF' ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad * 0.55, pad * 0.55, W - pad * 1.1, H - pad * 1.1);

    // Header: Logo + Shop Name
    let cursorY = pad * 1.15;
    const logoImg = await loadImageElement(logoImageUrl);
    const logoSize = Math.round(W * 0.088);
    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, cursorY, logoSize, logoSize, 18);
      ctx.clip();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(pad, cursorY, logoSize, logoSize);
      const lScale = Math.min(logoSize / logoImg.width, logoSize / logoImg.height);
      const lw = logoImg.width * lScale;
      const lh = logoImg.height * lScale;
      ctx.drawImage(logoImg, pad + (logoSize - lw) / 2, cursorY + (logoSize - lh) / 2, lw, lh);
      ctx.restore();
    }

    ctx.fillStyle = currentTheme.text;
    ctx.textBaseline = 'middle';
    const nameX = logoImg ? pad + logoSize + 24 : pad;
    ctx.font = `700 ${Math.round(W * 0.036)}px "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif`;
    ctx.fillText(shopName || 'Your Shop Name', nameX, cursorY + (logoImg ? logoSize * 0.42 : 26));
    if (profile?.category) {
      ctx.fillStyle = currentTheme.accent;
      ctx.font = `600 ${Math.round(W * 0.02)}px "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif`;
      ctx.fillText(profile.category, nameX, cursorY + (logoImg ? logoSize * 0.78 : 58));
    }

    cursorY += logoImg ? logoSize + 44 : 92;

    // Headline
    ctx.textBaseline = 'top';
    ctx.fillStyle = currentTheme.accent;
    ctx.font = `700 ${Math.round(W * 0.044)}px "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif`;
    const headLines = wrapText(ctx, headline || '', W - pad * 2).slice(0, 3);
    for (const line of headLines) {
      ctx.fillText(line, pad, cursorY);
      cursorY += Math.round(W * 0.056);
    }
    cursorY += 16;

    // Product Image Frame
    const footerReserve = Math.round(H * 0.24);
    const imgBoxHeight = Math.max(
      Math.round(H * 0.34),
      H - cursorY - footerReserve - 110,
    );
    const productImg = await loadImageElement(productImageUrl);
    if (productImg) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, cursorY, W - pad * 2, imgBoxHeight, 28);
      ctx.clip();
      const boxW = W - pad * 2;
      const pScale = Math.max(boxW / productImg.width, imgBoxHeight / productImg.height);
      const pw = productImg.width * pScale;
      const ph = productImg.height * pScale;
      ctx.drawImage(
        productImg,
        pad + (boxW - pw) / 2,
        cursorY + (imgBoxHeight - ph) / 2,
        pw,
        ph,
      );
      ctx.restore();
      cursorY += imgBoxHeight + 36;
    } else {
      // Clean editorial accent rule when no product photo is uploaded
      ctx.fillStyle = currentTheme.accent;
      ctx.fillRect(pad, cursorY + 24, 120, 6);
      cursorY += Math.round(H * 0.14);
    }

    // Product Name
    ctx.fillStyle = currentTheme.text;
    ctx.font = `700 ${Math.round(W * 0.058)}px "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif`;
    const titleLines = wrapText(ctx, productName || 'Product Name', W - pad * 2).slice(0, 2);
    for (const line of titleLines) {
      ctx.fillText(line, pad, cursorY);
      cursorY += Math.round(W * 0.072);
    }
    cursorY += 20;

    // Exact Prices (never fabricated)
    if (price.trim() || offerPrice.trim()) {
      let priceX = pad;
      if (price.trim() && offerPrice.trim()) {
        ctx.fillStyle = currentTheme.muted;
        ctx.font = `500 ${Math.round(W * 0.036)}px "JetBrains Mono", "Plus Jakarta Sans", sans-serif`;
        const oldWidth = ctx.measureText(price.trim()).width;
        ctx.fillText(price.trim(), priceX, cursorY + 14);
        ctx.strokeStyle = currentTheme.muted;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(priceX, cursorY + 34);
        ctx.lineTo(priceX + oldWidth, cursorY + 34);
        ctx.stroke();
        priceX += oldWidth + 28;
      }
      const highlightText = offerPrice.trim() || price.trim();
      ctx.font = `700 ${Math.round(W * 0.044)}px "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif`;
      const pillW = Math.min(W - pad - priceX, ctx.measureText(highlightText).width + 54);
      const pillH = Math.round(W * 0.078);
      ctx.fillStyle = currentTheme.offerBg;
      ctx.beginPath();
      ctx.roundRect(priceX, cursorY, pillW, pillH, 16);
      ctx.fill();
      ctx.fillStyle = currentTheme.offerText;
      ctx.textBaseline = 'middle';
      ctx.fillText(highlightText, priceX + 27, cursorY + pillH / 2, pillW - 54);
      ctx.textBaseline = 'top';
    }

    // Bottom Contact Footer Bar
    const barH = Math.round(H * 0.095);
    const barY = H - barH - pad * 0.55;
    ctx.fillStyle =
      currentTheme.text === '#FFFFFF' ? 'rgba(15,23,42,0.72)' : 'rgba(15,23,42,0.08)';
    ctx.beginPath();
    ctx.roundRect(pad, barY, W - pad * 2, barH, 20);
    ctx.fill();

    ctx.fillStyle = currentTheme.text;
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.round(W * 0.025)}px "Plus Jakarta Sans", "Noto Sans Tamil", sans-serif`;
    ctx.fillText(
      contactInfo || 'Visit our store today',
      pad + 28,
      barY + barH / 2,
      W - pad * 2 - 56,
    );
  }, [
    currentSize,
    currentTheme,
    headline,
    productName,
    price,
    offerPrice,
    contactInfo,
    shopName,
    productImageUrl,
    logoImageUrl,
    profile?.category,
  ]);

  useEffect(() => {
    renderPoster();
  }, [renderPoster]);

  const handleProductImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageFile(file, 1080, 0.85);
      setProductImageUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load product image.');
    }
    e.target.value = '';
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageFile(file, 420, 0.85);
      setLogoImageUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load logo image.');
    }
    e.target.value = '';
  };

  const handleExport = async (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    setError('');
    setNotice('');
    try {
      const res = await authFetch('/api/posters/record', {
        method: 'POST',
        body: JSON.stringify({
          productName: productName.trim() || 'Promotional Poster',
          headline: headline.trim(),
          price: price.trim(),
          offerPrice: offerPrice.trim(),
          templateId: themeId,
          sizeId,
          language,
          backgroundKey: themeId,
          contactInfo: contactInfo.trim(),
          exportedFormat: format,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not export poster.');
      }
      if (data.credits) onCreditsUpdated(data.credits);

      await renderPoster();
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const url = canvas.toDataURL(mime, 0.92);
      const link = document.createElement('a');
      const safeName = (productName || 'tamilbiz-poster')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 40);
      link.download = `${safeName}-${sizeId}.${format}`;
      link.href = url;
      link.click();
      setNotice(`Poster downloaded as ${format.toUpperCase()}.`);
      onRefreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Poster export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleShareDevice = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setNotice('');
    setError('');
    if (!navigator.share) {
      setNotice('Direct device sharing is unavailable in this browser. Please download the PNG/JPEG and share it.');
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!blob) return;
      const file = new File([blob], 'tamilbiz-poster.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: shopName,
          text: `${headline} — ${productName}`,
          files: [file],
        });
      } else {
        await navigator.share({
          title: shopName,
          text: `${headline} — ${productName} ${offerPrice || price} · ${contactInfo}`,
        });
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-white focus:border-violet-600 outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Poster Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Design accurate Tamil &amp; English product posters with your exact prices and shop branding.
          </p>
        </div>
        <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          Downloads remaining:{' '}
          <span className="font-bold text-violet-700 dark:text-violet-400">
            {credits.postersRemaining}
          </span>{' '}
          / {credits.postersLimit}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Poster Size
              </label>
              <select
                value={sizeId}
                onChange={(e) => setSizeId(e.target.value as PosterSizeId)}
                className={inputClass}
              >
                {POSTER_SIZES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.width}×{s.height})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Template &amp; Background
              </label>
              <select
                value={themeId}
                onChange={(e) => setThemeId(e.target.value)}
                className={inputClass}
              >
                {POSTER_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Shop Name
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Poster Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageOption)}
                className={inputClass}
              >
                <option value="Tamil">Tamil</option>
                <option value="English">English</option>
                <option value="Tamil + English">Tamil + English</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Promotional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Product Name
            </label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Regular Price
              </label>
              <input
                type="text"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g., ₹2,499"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Offer Price / Label
              </label>
              <input
                type="text"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder="e.g., ₹1,999 Only"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Contact Details
            </label>
            <input
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="Phone / WhatsApp · Address"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{productImageUrl ? 'Change Product Photo' : 'Product Photo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleProductImageUpload}
                className="hidden"
              />
            </label>

            <label className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{logoImageUrl ? 'Change Logo' : 'Upload Logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>

          {productImageUrl && (
            <button
              type="button"
              onClick={() => setProductImageUrl('')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove product photo</span>
            </button>
          )}

          {error && <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{error}</p>}
          {notice && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{notice}</p>}

          <div className="pt-2 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleExport('png')}
              disabled={exporting || credits.postersRemaining <= 0}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('jpeg')}
              disabled={exporting || credits.postersRemaining <= 0}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>Download JPEG</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleShareDevice}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share on Device</span>
          </button>
        </div>

        {/* Live Canvas Preview */}
        <div className="lg:col-span-7 rounded-xl bg-slate-200/70 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-8 flex flex-col items-center justify-center">
          <div className="w-full max-w-[520px] shadow-xl rounded-xl overflow-hidden bg-slate-900">
            <canvas ref={canvasRef} className="w-full h-auto block" />
          </div>
          <p className="mt-4 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            Live Preview · {currentSize.label} ({currentSize.width} × {currentSize.height} px)
          </p>
        </div>
      </div>
    </div>
  );
}
