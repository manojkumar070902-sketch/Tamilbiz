import { useState, useMemo } from 'react';
import { Copy, Check, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, type BusinessProfile } from '../types';

interface WhatsAppViewProps {
  profile: BusinessProfile | null;
}

type CategoryKey =
  | 'promo'
  | 'festival'
  | 'arrival'
  | 'discount'
  | 'appreciation'
  | 'reminder';

const TEMPLATE_CATEGORIES: Array<{
  key: CategoryKey;
  label: string;
  ta: (b: string, detail: string, price: string, phone: string, addr: string) => string;
  en: (b: string, detail: string, price: string, phone: string, addr: string) => string;
}> = [
  {
    key: 'promo',
    label: 'Promotional Message',
    ta: (b, d, p, ph, a) =>
      `வணக்கம்!\n\n${b}-இல் புதிய சிறப்பு சலுகை:\n${d || 'எங்கள் புதிய பொருட்களை இன்றே பார்வையிடுங்கள்'}${p ? `\nவிலை: ${p}` : ''}\n\nதொடர்புக்கு: ${ph}\nமுகவரி: ${a}`,
    en: (b, d, p, ph, a) =>
      `Hello!\n\nSpecial highlight from ${b}:\n${d || 'Visit our store today to explore our latest collection.'}${p ? `\nPrice: ${p}` : ''}\n\nCall/WhatsApp: ${ph}\nAddress: ${a}`,
  },
  {
    key: 'festival',
    label: 'Festival Greeting',
    ta: (b, d, _p, ph, a) =>
      `உங்களுக்கும் உங்கள் குடும்பத்தினருக்கும் ${b} சார்பாக இனிய பண்டிகை நல்வாழ்த்துக்கள்!\n\n${d || 'பண்டிகை சிறப்பு விற்பனை தொடங்கியுள்ளது.'}\n\nதொடர்புக்கு: ${ph}\n${a}`,
    en: (b, d, _p, ph, a) =>
      `Warm festive greetings to you and your family from ${b}!\n\n${d || 'Stop by this week to explore our festive specials.'}\n\nCall/WhatsApp: ${ph}\n${a}`,
  },
  {
    key: 'arrival',
    label: 'New Arrival',
    ta: (b, d, p, ph, a) =>
      `புதிய வரவு | ${b}\n\n${d || 'வாடிக்கையாளர்கள் விரும்பும் புதிய மாடல்கள் இப்போது கடையில் உள்ளன.'}${p ? `\nஆரம்ப விலை: ${p}` : ''}\n\nநேரில் வந்து பாருங்கள் அல்லது வாட்ஸ்அப்பில் கேளுங்கள்: ${ph}\n${a}`,
    en: (b, d, p, ph, a) =>
      `New Arrival at ${b}\n\n${d || 'Fresh stock has just arrived in our store.'}${p ? `\nPrice: ${p}` : ''}\n\nMessage us to reserve yours: ${ph}\n${a}`,
  },
  {
    key: 'discount',
    label: 'Discount Announcement',
    ta: (b, d, p, ph, a) =>
      `சிறப்பு தள்ளுபடி அறிவிப்பு!\n\n${b}-இல் ${d || 'தேர்ந்தெடுக்கப்பட்ட பொருட்களுக்கு சிறப்பு சலுகை!'}${p ? `\nசலுகை விலை: ${p}` : ''}\n\nதொடர்புக்கு: ${ph}\nமுகவரி: ${a}`,
    en: (b, d, p, ph, a) =>
      `Discount Announcement from ${b}\n\n${d || 'Limited-period savings on selected items in store.'}${p ? `\nOffer: ${p}` : ''}\n\nCall/WhatsApp: ${ph}\n${a}`,
  },
  {
    key: 'appreciation',
    label: 'Customer Appreciation',
    ta: (b, d, _p, ph) =>
      `${b}-இல் ஷாப்பிங் செய்தமைக்கு மிக்க நன்றி!\n\n${d || 'உங்கள் நம்பிக்கையும் ஆதரவும் எங்களுக்கு மிக முக்கியம். மீண்டும் சந்திப்போம்!'}\n\nஉதவிக்கு: ${ph}`,
    en: (b, d, _p, ph) =>
      `Thank you for shopping with ${b}!\n\n${d || 'We truly appreciate your support and look forward to serving you again.'}\n\nQuestions? Reach us at ${ph}`,
  },
  {
    key: 'reminder',
    label: 'Payment Reminder',
    ta: (b, d, p, ph) =>
      `வணக்கம்,\n\n${b}-இல் உங்கள் நிலுவை கட்டணத்திற்கான அன்பான நினைவூட்டல்.${d ? `\nவிவரம்: ${d}` : ''}${p ? `\nதொகை: ${p}` : ''}\n\nஏற்கனவே செலுத்தியிருந்தால் தயவுசெய்து இதனை தவிர்க்கவும். தொடர்புக்கு: ${ph}`,
    en: (b, d, p, ph) =>
      `Hello,\n\nThis is a polite reminder regarding your pending balance with ${b}.${d ? `\nReference: ${d}` : ''}${p ? `\nAmount: ${p}` : ''}\n\nIf you have already completed the payment, please disregard this message. Contact: ${ph}`,
  },
];

export default function WhatsAppView({ profile }: WhatsAppViewProps) {
  const [selected, setSelected] = useState<CategoryKey>('promo');
  const [lang, setLang] = useState<'ta' | 'en'>('ta');
  const [detail, setDetail] = useState('');
  const [price, setPrice] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generatedMessage = useMemo(() => {
    const tpl = TEMPLATE_CATEGORIES.find((t) => t.key === selected) ?? TEMPLATE_CATEGORIES[0];
    const b = profile?.businessName || 'Our Store';
    const ph = profile?.whatsapp || profile?.phone || 'Call us';
    const addr = profile?.address || 'Visit our store';
    return lang === 'ta' ? tpl.ta(b, detail, price, ph, addr) : tpl.en(b, detail, price, ph, addr);
  }, [selected, lang, detail, price, profile]);

  const activeMessage = customDraft !== null ? customDraft : generatedMessage;

  const handleTemplateSwitch = (key: CategoryKey) => {
    setSelected(key);
    setCustomDraft(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-white focus:border-violet-600 outline-none';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          WhatsApp Marketing Content
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Prepare clean, ready-to-share Tamil and English messages using official WhatsApp sharing links.
        </p>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        {TEMPLATE_CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => handleTemplateSwitch(cat.key)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              selected === cat.key
                ? 'bg-violet-700 border-violet-700 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setLang('ta');
                setCustomDraft(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                lang === 'ta'
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              தமிழ்
            </button>
            <button
              type="button"
              onClick={() => {
                setLang('en');
                setCustomDraft(null);
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                lang === 'en'
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              English
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Message Highlight / Details
            </label>
            <textarea
              rows={3}
              value={detail}
              onChange={(e) => {
                setDetail(e.target.value);
                setCustomDraft(null);
              }}
              placeholder="Offer details, product name, or invoice reference..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Price or Amount (optional)
            </label>
            <input
              type="text"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                setCustomDraft(null);
              }}
              placeholder="e.g., ₹1,250"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Customer WhatsApp Number (optional)
            </label>
            <input
              type="tel"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              placeholder="Leave blank to pick contact inside WhatsApp"
              className={inputClass}
            />
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              Editable WhatsApp Message
            </h2>
            {customDraft !== null && (
              <button
                type="button"
                onClick={() => setCustomDraft(null)}
                className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
              >
                Reset to template
              </button>
            )}
          </div>

          <textarea
            rows={9}
            value={activeMessage}
            onChange={(e) => setCustomDraft(e.target.value)}
            className="w-full px-4 py-3 text-sm leading-relaxed rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-violet-600 outline-none"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Message'}</span>
            </button>

            <a
              href={buildWhatsAppUrl(recipientPhone, activeMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Share on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
