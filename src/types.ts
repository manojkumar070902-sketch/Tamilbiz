export type AppSection =
  | 'dashboard'
  | 'ad-generator'
  | 'poster-studio'
  | 'festivals'
  | 'whatsapp'
  | 'catalogue'
  | 'profile'
  | 'subscription'
  | 'admin';

export type LanguageOption = 'Tamil' | 'English' | 'Tamil + English';

export type AdToneOption =
  | 'Professional'
  | 'Attractive'
  | 'Friendly'
  | 'Festival offer'
  | 'Premium'
  | 'Urgent promotion';

export interface UserAccount {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  role: string;
  isAdmin: boolean;
  createdAt: string;
}

export interface BusinessProfile {
  id?: number;
  userId?: number;
  businessName: string;
  category: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  address: string;
  logoDataUrl: string;
  preferredLanguage: LanguageOption;
  brandPrimary: string;
  brandSecondary: string;
}

export interface SubscriptionPlan {
  id: number;
  code: string;
  name: string;
  priceInr: number;
  aiAdLimit: number;
  posterLimit: number;
  description: string;
  features: string[];
}

export interface CreditsState {
  adsUsed: number;
  postersUsed: number;
  adsLimit: number;
  postersLimit: number;
  adsRemaining: number;
  postersRemaining: number;
}

export interface Product {
  id: number;
  userId: number;
  name: string;
  category: string;
  description: string;
  price: string;
  offerPrice: string;
  imageDataUrl: string;
  createdAt: string;
}

export interface Advertisement {
  id: number;
  userId: number;
  productId: number | null;
  productName: string;
  productPrice: string;
  offerDetails: string;
  description: string;
  audience: string;
  language: LanguageOption;
  tone: AdToneOption;
  headline: string;
  shortAd: string;
  detailedAd: string;
  whatsappMessage: string;
  instagramCaption: string;
  facebookPost: string;
  createdAt: string;
}

export interface PosterRecord {
  id: number;
  productName: string;
  headline: string;
  price: string;
  offerPrice: string;
  templateId: string;
  sizeId: string;
  language: string;
  backgroundKey: string;
  contactInfo: string;
  exportedFormat: string;
  createdAt: string;
}

export interface FestivalTemplate {
  id: number;
  slug: string;
  festivalName: string;
  tamilTitle: string;
  englishTitle: string;
  subtitle: string;
  defaultOffer: string;
  defaultMessageTa: string;
  defaultMessageEn: string;
  backgroundKey: string;
  accentColor: string;
  imageUrl: string;
  isPremium: boolean;
  isActive: boolean;
}

export interface WorkspaceState {
  user: UserAccount;
  aiConfigured: boolean;
  profile: BusinessProfile | null;
  plans: SubscriptionPlan[];
  subscription: {
    planCode: string;
    status: string;
    startedAt: string | null;
    notes: string;
    plan: SubscriptionPlan | null;
  };
  credits: CreditsState;
  counts: {
    totalAds: number;
    totalPosters: number;
    totalProducts: number;
  };
  recentAds: Advertisement[];
  recentPosters: PosterRecord[];
}

export interface PrefillPayload {
  productId?: number | null;
  productName?: string;
  productPrice?: string;
  offerDetails?: string;
  description?: string;
  imageDataUrl?: string;
  headline?: string;
  backgroundKey?: string;
  tone?: AdToneOption;
  language?: LanguageOption;
}

export const BUSINESS_CATEGORIES = [
  'Mobile Shop',
  'Electronics Shop',
  'Textile Shop',
  'Supermarket',
  'Grocery Store',
  'Cafe & Restaurant',
  'Bakery',
  'Small Retailer',
];

export const AD_TONES: AdToneOption[] = [
  'Professional',
  'Attractive',
  'Friendly',
  'Festival offer',
  'Premium',
  'Urgent promotion',
];

export const LANGUAGES: LanguageOption[] = ['Tamil', 'English', 'Tamil + English'];

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '');
  const encoded = encodeURIComponent(text);
  if (digits.length >= 10) {
    const normalized = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
