import { useState, useEffect } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Moon,
  Sun,
  MessageCircle,
  Image as ImageIcon,
  FileText,
  CalendarDays,
  ShoppingBag,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { BUSINESS_CATEGORIES, type SubscriptionPlan } from '../types';

interface LandingPageProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onSignIn: () => void;
  authLoading: boolean;
  authError: string;
}

const DEFAULT_PUBLIC_PLANS: SubscriptionPlan[] = [
  {
    id: 1,
    code: 'free',
    name: 'Free Plan',
    priceInr: 0,
    aiAdLimit: 5,
    posterLimit: 2,
    description: 'Try TamilBiz with your shop details and essential templates.',
    features: [
      '5 AI advertisement generations',
      '2 poster downloads',
      'Tamil & English ad copy',
      'Basic poster templates',
      'WhatsApp share links',
    ],
  },
  {
    id: 2,
    code: 'starter',
    name: 'Starter Plan',
    priceInr: 99,
    aiAdLimit: 30,
    posterLimit: 15,
    description: 'Built for neighborhood shops running weekly offers and promotions.',
    features: [
      '30 AI advertisement generations',
      '15 poster downloads',
      'Tamil, English & bilingual support',
      'Basic & retail poster templates',
      'Product catalogue integration',
    ],
  },
  {
    id: 3,
    code: 'pro',
    name: 'Pro Plan',
    priceInr: 199,
    aiAdLimit: 100,
    posterLimit: 50,
    description: 'Full marketing workspace for growing stores and festival campaigns.',
    features: [
      '100 AI advertisement generations',
      '50 poster downloads',
      'All premium festival templates',
      'Saved business branding & logo',
      'Priority festival marketing library',
    ],
  },
];

const FAQ_ITEMS = [
  {
    q: 'Does TamilBiz support both Tamil and English advertisements?',
    a: 'Yes. Every advertisement can be generated in pure Tamil (தமிழ்), clean English, or natural bilingual Tamil + English matching how shops in Tamil Nadu communicate on WhatsApp and Instagram.',
  },
  {
    q: 'Will TamilBiz invent fake discounts or incorrect product prices?',
    a: 'No. Both our AI ad generator and poster studio use strictly the product details, exact prices, offer descriptions, and contact information you enter or save in your catalogue.',
  },
  {
    q: 'Can I keep my shop logo and phone number saved automatically?',
    a: 'Yes. Save your business profile once—name, logo, WhatsApp number, address, and brand colors—and TamilBiz inserts them into your generated ads, WhatsApp messages, and posters automatically.',
  },
  {
    q: 'How do paid plans work during the MVP?',
    a: 'Every new workspace starts immediately on the Free Plan (5 AI ads and 2 poster downloads). Starter (₹99/month) and Pro (₹199/month) usage limits are tracked in your dashboard and activated manually by the administrator.',
  },
  {
    q: 'Is my shop data kept private from other businesses?',
    a: 'Yes. Each account gets its own isolated workspace backed by authenticated API routes and row-level ownership checks in PostgreSQL.',
  },
];

export default function LandingPage({
  darkMode,
  onToggleTheme,
  onSignIn,
  authLoading,
  authError,
}: LandingPageProps) {
  const [heroLang, setHeroLang] = useState<'en' | 'ta'>('en');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PUBLIC_PLANS);

  useEffect(() => {
    fetch('/api/public/plans')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.plans?.length) {
          setPlans(data.plans);
        }
      })
      .catch(() => {
        // Fallback plans already rendered
      });
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="text-xl font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            TamilBiz
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#home"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#features"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#pricing"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <a
              href="#about"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About Us
            </a>
            <a
              href="#faq"
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="px-5 py-2 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? 'Signing in...' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      <main id="home">
        {/* Hero Section */}
        <section className="border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
            {/* Subtle Hero Utility Toolbar (outside Top Bar per contract) */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-5 border-b border-slate-100 dark:border-slate-800/70">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Your Business · Your Language · Your Marketing
              </p>
              <div className="flex items-center gap-3">
                <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800/90 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setHeroLang('en')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      heroLang === 'en'
                        ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroLang('ta')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      heroLang === 'ta'
                        ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    தமிழ்
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Toggle light or dark mode"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{darkMode ? 'Light' : 'Dark'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <h1
                  className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-950 dark:text-white leading-[1.08]"
                  style={{ textWrap: 'balance' }}
                >
                  {heroLang === 'en'
                    ? 'Grow Your Business with AI Marketing'
                    : 'உங்கள் வணிகத்தை AI மார்க்கெட்டிங் மூலம் வளர்க்கவும்'}
                </h1>

                <p className="mt-6 text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {heroLang === 'en'
                    ? 'Create Tamil and English advertisements, posters and promotional content within seconds. Purpose-built for retail shops, textiles, cafes, and local businesses across Tamil Nadu.'
                    : 'தமிழ் மற்றும் ஆங்கில விளம்பரங்கள், போஸ்டர்கள், வாட்ஸ்அப் செய்திகள் மற்றும் பண்டிகை சலுகை பதிவுகளை சில நொடிகளில் உருவாக்குங்கள்.'}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authLoading}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <span>{authLoading ? 'Opening workspace...' : 'Start Free'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#features"
                    className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore Features
                  </a>
                </div>

                {authError && (
                  <p className="mt-4 text-sm text-rose-700 dark:text-rose-400 font-medium">
                    {authError}
                  </p>
                )}

                <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
                  Free plan includes 5 AI ad generations and 2 poster downloads · Sign in with Google
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 relative">
                  <img
                    src="/src/assets/images/hero_tamilbiz_studio_1797615307663.jpg"
                    alt="TamilBiz marketing desk with textile swatches, smartphone box, coffee cup, and campaign laptop"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex flex-col justify-end p-6 sm:p-8">
                    <p className="text-xs font-medium text-violet-200 tracking-wide">
                      Built for Tamil &amp; English Campaigns
                    </p>
                    <p className="mt-1.5 text-lg sm:text-xl font-semibold text-white">
                      One product entry creates your headline, flyer copy, WhatsApp message, and social poster.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width summary strip below split hero */}
            <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 pt-8 border-t border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">6 Formats</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Per single AI ad generation</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">4 Sizes</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Instagram, Facebook &amp; WhatsApp</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">9 Festivals</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Pongal, Diwali, Puthandu &amp; more</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">₹0 Start</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">5 ads &amp; 2 posters included free</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Asymmetric Bento Showcase */}
        <section id="features" className="py-20 bg-slate-50 dark:bg-[#080E1A] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                Platform Capabilities
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
                Everything a retail shop needs to market locally
              </h2>
              <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Replace expensive agency turnarounds and blank Canva pages with structured workflows built specifically around Tamil Nadu retail promotions.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Wide marquee card */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <FileText className="w-6 h-6 text-violet-700 dark:text-violet-400" />
                  <h3 className="mt-4 text-xl font-bold text-slate-950 dark:text-white">
                    01. AI Advertisement Generator
                  </h3>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    Enter your product name, exact price, and offer once. Choose Tamil, English, or bilingual Tamil + English and pick from six retail tones. TamilBiz generates a headline, short ad, detailed ad, WhatsApp message, Instagram caption, and Facebook post—every box editable and saved to your history.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-400">
                  <span>Short &amp; detailed ads</span>
                  <span>WhatsApp message</span>
                  <span>Instagram &amp; Facebook</span>
                </div>
              </div>

              {/* Retail interior photography card */}
              <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[260px] relative">
                <img
                  src="/src/assets/images/showcase_retail_shop_1797615308149.jpg"
                  alt="Modern retail boutique in Chennai displaying textiles and coffee boxes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent p-6 flex flex-col justify-end">
                  <h3 className="text-lg font-bold text-white">02. Saved Business Branding</h3>
                  <p className="mt-1 text-sm text-slate-200">
                    Your shop name, logo, WhatsApp number, and address flow automatically into every campaign.
                  </p>
                </div>
              </div>

              {/* Poster studio card */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7">
                <ImageIcon className="w-6 h-6 text-violet-700 dark:text-violet-400" />
                <h3 className="mt-4 text-xl font-bold text-slate-950 dark:text-white">
                  03. Poster Studio
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Combine your product photo, business logo, exact MRP/offer price, and Tamil or English headline on clean templates sized for Instagram Square (1080×1080), Portrait (1080×1350), WhatsApp Status (1080×1920), and Facebook (1200×1200). Download crisp PNG or JPEG files.
                </p>
              </div>

              {/* Festival marketing card with real generated preview */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-7 p-7 flex flex-col justify-center">
                  <CalendarDays className="w-6 h-6 text-violet-700 dark:text-violet-400" />
                  <h3 className="mt-4 text-xl font-bold text-slate-950 dark:text-white">
                    04. Festival Marketing Library
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Ready-to-customize greetings and promotional templates for Pongal, Tamil New Year, Diwali, Christmas, New Year, Independence Day, Republic Day, Ramadan, and Aadi Sale.
                  </p>
                </div>
                <div className="sm:col-span-5 grid grid-cols-2 min-h-[180px]">
                  <img
                    src="/src/assets/images/festival_pongal_bg_1797615307154.jpg"
                    alt="Pongal festive poster backdrop"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <img
                    src="/src/assets/images/festival_diwali_bg_1797615307254.jpg"
                    alt="Diwali festive poster backdrop"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* WhatsApp & Catalogue */}
              <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7">
                <MessageCircle className="w-6 h-6 text-violet-700 dark:text-violet-400" />
                <h3 className="mt-4 text-lg font-bold text-slate-950 dark:text-white">
                  05. WhatsApp Marketing Content
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Quick templates for promotions, new arrivals, discounts, customer thank-yous, festival greetings, and polite payment reminders. Copy or share directly via official WhatsApp sharing links.
                </p>
              </div>

              <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7">
                <ShoppingBag className="w-6 h-6 text-violet-700 dark:text-violet-400" />
                <h3 className="mt-4 text-lg font-bold text-slate-950 dark:text-white">
                  06. Product Catalogue
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Store your inventory with photos, categories, and exact prices. Launch AI advertisements or promotional posters from any saved product in one click.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-20 bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-6">
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
              How it works
            </h2>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-10">
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
                <p className="font-mono text-sm font-semibold text-violet-700 dark:text-violet-400">01</p>
                <h3 className="mt-3 text-lg font-bold text-slate-950 dark:text-white">
                  Set up your shop profile
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Add your business name, category, logo, WhatsApp number, address, and preferred language once.
                </p>
              </div>
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
                <p className="font-mono text-sm font-semibold text-violet-700 dark:text-violet-400">02</p>
                <h3 className="mt-3 text-lg font-bold text-slate-950 dark:text-white">
                  Generate Tamil &amp; English content
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Pick a product or enter your offer details. Edit any line of the AI-written ad copy or render a ready poster.
                </p>
              </div>
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
                <p className="font-mono text-sm font-semibold text-violet-700 dark:text-violet-400">03</p>
                <h3 className="mt-3 text-lg font-bold text-slate-950 dark:text-white">
                  Download and share directly
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Export high-resolution PNG/JPEG posters or tap Share on WhatsApp to send promotions to your customers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-20 bg-slate-50 dark:bg-[#080E1A] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                Simple Pricing
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
                Transparent monthly plans in INR
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Start free with real credits. Upgrade manually as your shop runs more campaigns.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((plan) => {
                const isPro = plan.code === 'pro';
                return (
                  <div
                    key={plan.code}
                    className={`rounded-2xl p-7 flex flex-col justify-between border ${
                      isPro
                        ? 'bg-slate-950 text-white border-slate-800 dark:bg-slate-900 dark:border-violet-500/50'
                        : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          isPro ? 'text-violet-300' : 'text-violet-700 dark:text-violet-400'
                        }`}
                      >
                        {plan.name}
                      </p>
                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="text-4xl font-bold font-mono tabular-nums">
                          ₹{plan.priceInr}
                        </span>
                        <span
                          className={`text-sm ${
                            isPro ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {plan.priceInr === 0 ? 'free start' : '/month'}
                        </span>
                      </div>
                      <p
                        className={`mt-3 text-sm leading-relaxed ${
                          isPro ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {plan.description}
                      </p>

                      <ul className="mt-6 pt-6 border-t border-slate-200/20 space-y-3 text-sm">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check
                              className={`w-4 h-4 mt-0.5 shrink-0 ${
                                isPro ? 'text-violet-400' : 'text-violet-700 dark:text-violet-400'
                              }`}
                            />
                            <span className={isPro ? 'text-slate-200' : 'text-slate-700 dark:text-slate-300'}>
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={onSignIn}
                      disabled={authLoading}
                      className={`mt-8 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                        isPro
                          ? 'bg-violet-600 hover:bg-violet-500 text-white'
                          : 'bg-slate-950 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white'
                      }`}
                    >
                      {plan.priceInr === 0 ? 'Start Free' : 'Create Workspace'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Built For / About Section (Honest, no fabricated testimonials) */}
        <section id="about" className="py-20 bg-white dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                About TamilBiz
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                Built specifically for Tamil Nadu small and medium businesses
              </h2>
              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Local shops win on trust, festival relationships, and fast WhatsApp updates. TamilBiz keeps your marketing truthful—never generating fake reviews, invented specifications, or unrequested bulk messages.
              </p>
              <div className="mt-6 flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                <ShieldCheck className="w-5 h-5 text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                <span>
                  Customer testimonials will appear here once verified Tamil Nadu store owners share their genuine feedback.
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {BUSINESS_CATEGORIES.map((category) => (
                <div
                  key={category}
                  className="p-5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
                >
                  <Globe className="w-4 h-4 text-slate-400" />
                  <p className="mt-6 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {category}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-20 bg-slate-50 dark:bg-[#080E1A]">
          <div className="max-w-3xl mx-auto px-6">
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-base font-semibold text-slate-950 dark:text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <p className="text-xl font-bold text-white">TamilBiz</p>
            <p className="mt-1 text-sm text-slate-400">
              Your Business. Your Language. Your Marketing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
            <a href="#about" className="hover:text-white transition-colors">
              About Us
            </a>
            <a href="mailto:support@tamilbiz.in" className="hover:text-white transition-colors">
              support@tamilbiz.in
            </a>
          </div>
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} TamilBiz · Tamil Nadu, India
          </p>
        </div>
      </footer>
    </div>
  );
}
