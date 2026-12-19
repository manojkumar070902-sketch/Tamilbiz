import { eq, desc, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  users,
  businessProfiles,
  subscriptionPlans,
  userSubscriptions,
  usageCredits,
  festivalTemplates,
  adminUsers,
  advertisements,
  generatedPosters,
  products,
} from './schema.ts';

const INITIAL_ADMIN_EMAIL = 'manojrowdy073@gmail.com';

const DEFAULT_PLANS = [
  {
    code: 'free',
    name: 'Free Plan',
    priceInr: 0,
    aiAdLimit: 5,
    posterLimit: 2,
    description: 'Try TamilBiz with your shop details and essential templates.',
    featuresJson: JSON.stringify([
      '5 AI advertisement generations',
      '2 poster downloads',
      'Tamil & English ad copy',
      'Basic poster templates',
      'WhatsApp share links',
    ]),
    isActive: true,
  },
  {
    code: 'starter',
    name: 'Starter Plan',
    priceInr: 99,
    aiAdLimit: 30,
    posterLimit: 15,
    description: 'Built for neighborhood shops running weekly offers and promotions.',
    featuresJson: JSON.stringify([
      '30 AI advertisement generations',
      '15 poster downloads',
      'Tamil, English & bilingual support',
      'Basic & retail poster templates',
      'Product catalogue integration',
    ]),
    isActive: true,
  },
  {
    code: 'pro',
    name: 'Pro Plan',
    priceInr: 199,
    aiAdLimit: 100,
    posterLimit: 50,
    description: 'Full marketing workspace for growing stores and festival campaigns.',
    featuresJson: JSON.stringify([
      '100 AI advertisement generations',
      '50 poster downloads',
      'All premium festival templates',
      'Saved business branding & logo',
      'Priority festival marketing library',
    ]),
    isActive: true,
  },
];

const DEFAULT_FESTIVAL_TEMPLATES = [
  {
    slug: 'pongal',
    festivalName: 'Pongal',
    tamilTitle: 'இனிய பொங்கல் நல்வாழ்த்துக்கள்',
    englishTitle: 'Happy Pongal Festival Sale',
    subtitle: 'Harvest season special offers for families',
    defaultOffer: 'Special Festival Discount — Visit Our Store Today',
    defaultMessageTa: 'அனைவருக்கும் இனிய பொங்கல் நல்வாழ்த்துக்கள்! {{businessName}}-இல் பொங்கல் சிறப்பு சலுகைகள் தொடங்கியுள்ளன. {{offer}}. தொடர்புக்கு: {{phone}}. முகவரி: {{address}}.',
    defaultMessageEn: 'Wishing you and your family a joyful Pongal! Visit {{businessName}} for our Pongal special offers. {{offer}}. Call/WhatsApp: {{phone}}. {{address}}.',
    backgroundKey: 'pongal-gold',
    accentColor: '#B45309',
    imageUrl: '/src/assets/images/festival_pongal_bg_1797615307154.jpg',
    isPremium: false,
    isActive: true,
  },
  {
    slug: 'tamil-new-year',
    festivalName: 'Tamil New Year',
    tamilTitle: 'தமிழ் புத்தாண்டு நல்வாழ்த்துக்கள்',
    englishTitle: 'Tamil New Year Special',
    subtitle: 'Fresh arrivals & Puthandu greetings',
    defaultOffer: 'Puthandu Special Combos & New Stock',
    defaultMessageTa: 'இனிய தமிழ் புத்தாண்டு நல்வாழ்த்துக்கள்! புதிய ஆண்டில் புதிய பொருட்கள் மற்றும் சிறப்பு சலுகைகளுடன் {{businessName}} உங்களை வரவேற்கிறது. {{offer}}. தொடர்புக்கு: {{phone}}.',
    defaultMessageEn: 'Happy Tamil New Year (Puthandu)! Celebrate fresh beginnings at {{businessName}} with new arrivals and festive offers. {{offer}}. Contact: {{phone}}.',
    backgroundKey: 'pongal-gold',
    accentColor: '#6D28D9',
    imageUrl: '/src/assets/images/festival_pongal_bg_1797615307154.jpg',
    isPremium: false,
    isActive: true,
  },
  {
    slug: 'diwali',
    festivalName: 'Diwali',
    tamilTitle: 'இனிய தீபாவளி நல்வாழ்த்துக்கள்',
    englishTitle: 'Grand Diwali Mega Sale',
    subtitle: 'Festival of lights — biggest retail offers',
    defaultOffer: 'Diwali Special Savings on Selected Collections',
    defaultMessageTa: 'உங்களுக்கும் உங்கள் குடும்பத்தினருக்கும் இனிய தீபாவளி நல்வாழ்த்துக்கள்! {{businessName}}-இல் தீபாவளி சிறப்பு விற்பனை நடைபெற்று வருகிறது. {{offer}}. தொடர்புக்கு: {{phone}}. {{address}}.',
    defaultMessageEn: 'Wishing everyone a bright and happy Diwali! Celebrate with special festive offers at {{businessName}}. {{offer}}. WhatsApp: {{phone}}. Visit us at {{address}}.',
    backgroundKey: 'diwali-night',
    accentColor: '#D97706',
    imageUrl: '/src/assets/images/festival_diwali_bg_1797615307254.jpg',
    isPremium: true,
    isActive: true,
  },
  {
    slug: 'christmas',
    festivalName: 'Christmas',
    tamilTitle: 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்',
    englishTitle: 'Merry Christmas Offers',
    subtitle: 'Gift packs & year-end festive savings',
    defaultOffer: 'Holiday Gift Specials Available Now',
    defaultMessageTa: 'அனைவருக்கும் இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்! உங்கள் அன்பானவர்களுக்கான பரிசு பொருட்கள் மற்றும் சிறப்பு சலுகைகள் {{businessName}}-இல். {{offer}}. தொடர்புக்கு: {{phone}}.',
    defaultMessageEn: 'Merry Christmas from {{businessName}}! Discover thoughtful gifts and festive savings this holiday season. {{offer}}. Call/WhatsApp: {{phone}}.',
    backgroundKey: 'crimson-festive',
    accentColor: '#B91C1C',
    imageUrl: '',
    isPremium: true,
    isActive: true,
  },
  {
    slug: 'new-year',
    festivalName: 'New Year',
    tamilTitle: 'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்',
    englishTitle: 'Happy New Year Sale',
    subtitle: 'Start the year with fresh picks',
    defaultOffer: 'New Year Clearance & Fresh Stock Arrivals',
    defaultMessageTa: 'இனிய ஆங்கில புத்தாண்டு நல்வாழ்த்துக்கள்! புதிய ஆண்டின் சிறப்பு சலுகைகளுடன் {{businessName}} தயாராக உள்ளது. {{offer}}. தொடர்புக்கு: {{phone}}.',
    defaultMessageEn: 'Happy New Year from {{businessName}}! Step into the new year with special deals and fresh arrivals. {{offer}}. Contact: {{phone}}.',
    backgroundKey: 'navy-purple',
    accentColor: '#7C3AED',
    imageUrl: '',
    isPremium: false,
    isActive: true,
  },
  {
    slug: 'independence-day',
    festivalName: 'Independence Day',
    tamilTitle: 'சுதந்திர தின நல்வாழ்த்துக்கள்',
    englishTitle: 'Independence Day Greetings',
    subtitle: 'August 15 special store promotion',
    defaultOffer: 'Freedom Day Special Offers in Store',
    defaultMessageTa: 'அனைவருக்கும் இனிய சுதந்திர தின நல்வாழ்த்துக்கள்! {{businessName}} வழங்கும் சிறப்பு சலுகைகளை தவறவிடாதீர்கள். {{offer}}. தொடர்புக்கு: {{phone}}.',
    defaultMessageEn: 'Happy Independence Day! Visit {{businessName}} for our August 15 special offers. {{offer}}. Reach us on WhatsApp: {{phone}}.',
    backgroundKey: 'clean-white',
    accentColor: '#0F172A',
    imageUrl: '',
    isPremium: false,
    isActive: true,
  },
  {
    slug: 'republic-day',
    festivalName: 'Republic Day',
    tamilTitle: 'குடியரசு தின நல்வாழ்த்துக்கள்',
    englishTitle: 'Republic Day Offers',
    subtitle: 'January 26 festive greeting & deals',
    defaultOffer: 'Republic Day Weekend Special',
    defaultMessageTa: 'இனிய குடியரசு தின நல்வாழ்த்துக்கள்! {{businessName}}-இல் சிறப்பு சலுகைகள். {{offer}}. தொடர்புக்கு: {{phone}}.',
    defaultMessageEn: 'Wishing you a proud Republic Day! Stop by {{businessName}} for weekend specials. {{offer}}. Contact: {{phone}}.',
    backgroundKey: 'clean-white',
    accentColor: '#1E293B',
    imageUrl: '',
    isPremium: false,
    isActive: true,
  },
  {
    slug: 'ramadan',
    festivalName: 'Ramadan',
    tamilTitle: 'இனிய ரமலான் நல்வாழ்த்துக்கள்',
    englishTitle: 'Ramadan Kareem & Eid Offers',
    subtitle: 'Warm festive wishes & family collections',
    defaultOffer: 'Eid Festive Specials & Family Packs',
    defaultMessageTa: 'அனைவருக்கும் இனிய ரமலான் நல்வாழ்த்துக்கள்! சிறப்பு குடும்ப சேகரிப்புகள் மற்றும் சலுகைகளுடன் {{businessName}}. {{offer}}. தொடர்புக்கு: {{phone}}.',
    defaultMessageEn: 'Ramadan Kareem & Eid Mubarak from {{businessName}}! Explore our festive family collections and special offers. {{offer}}. Contact: {{phone}}.',
    backgroundKey: 'emerald-night',
    accentColor: '#047857',
    imageUrl: '',
    isPremium: true,
    isActive: true,
  },
  {
    slug: 'aadi-sale',
    festivalName: 'Aadi Sale',
    tamilTitle: 'ஆடி தள்ளுபடி விற்பனை',
    englishTitle: 'Grand Aadi Discount Sale',
    subtitle: 'Tamil Nadu’s signature retail sale season',
    defaultOffer: 'Mega Aadi Sale — Limited Period Only',
    defaultMessageTa: 'உங்கள் விருப்பமான {{businessName}}-இல் ஆடி மாத சிறப்பு தள்ளுபடி விற்பனை! {{offer}}. இன்றே வருகை தாருங்கள். தொடர்புக்கு: {{phone}}.',
    defaultMessageEn: 'The grand Aadi Sale is live at {{businessName}}! Visit today for limited-period savings. {{offer}}. Call/WhatsApp: {{phone}}.',
    backgroundKey: 'navy-purple',
    accentColor: '#6D28D9',
    imageUrl: '',
    isPremium: false,
    isActive: true,
  },
];

let seedsEnsured = false;

export async function ensureSeedData(): Promise<void> {
  if (seedsEnsured) return;
  try {
    for (const plan of DEFAULT_PLANS) {
      await db
        .insert(subscriptionPlans)
        .values(plan)
        .onConflictDoNothing({ target: subscriptionPlans.code });
    }

    for (const tpl of DEFAULT_FESTIVAL_TEMPLATES) {
      await db
        .insert(festivalTemplates)
        .values(tpl)
        .onConflictDoNothing({ target: festivalTemplates.slug });
    }

    await db
      .insert(adminUsers)
      .values({ email: INITIAL_ADMIN_EMAIL.toLowerCase(), addedBy: 'initial-setup' })
      .onConflictDoNothing({ target: adminUsers.email });

    seedsEnsured = true;
  } catch (error) {
    console.error('Database seed initialization failed:', error);
    throw new Error('Failed to initialize workspace configuration.', { cause: error });
  }
}

export async function getOrCreateUserAccount(
  uid: string,
  email: string,
  displayName?: string,
  avatarUrl?: string,
) {
  try {
    await ensureSeedData();
    const normalizedEmail = (email || '').trim().toLowerCase();

    const adminRows = normalizedEmail
      ? await db.select().from(adminUsers).where(eq(adminUsers.email, normalizedEmail)).limit(1)
      : [];
    const role = adminRows.length > 0 ? 'admin' : 'user';

    const [user] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail || email,
        displayName: displayName || '',
        avatarUrl: avatarUrl || '',
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail || email,
          displayName: displayName || '',
          avatarUrl: avatarUrl || '',
          role,
        },
      })
      .returning();

    // Ensure profile, subscription, and usage credits rows exist
    await db
      .insert(businessProfiles)
      .values({
        userId: user.id,
        ownerName: displayName || '',
      })
      .onConflictDoNothing({ target: businessProfiles.userId });

    await db
      .insert(userSubscriptions)
      .values({
        userId: user.id,
        planCode: 'free',
        status: 'active',
      })
      .onConflictDoNothing({ target: userSubscriptions.userId });

    await db
      .insert(usageCredits)
      .values({
        userId: user.id,
        adsUsed: 0,
        postersUsed: 0,
      })
      .onConflictDoNothing({ target: usageCredits.userId });

    return user;
  } catch (error) {
    console.error('Database user account sync failed:', error);
    throw new Error('Could not load your account right now.', { cause: error });
  }
}

export async function getFullWorkspaceState(userId: number) {
  try {
    const [profile] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.userId, userId))
      .limit(1);

    const [sub] = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.userId, userId))
      .limit(1);

    const planCode = sub?.planCode ?? 'free';
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.code, planCode))
      .limit(1);

    const [credits] = await db
      .select()
      .from(usageCredits)
      .where(eq(usageCredits.userId, userId))
      .limit(1);

    const recentAds = await db
      .select()
      .from(advertisements)
      .where(eq(advertisements.userId, userId))
      .orderBy(desc(advertisements.createdAt))
      .limit(5);

    const recentPosters = await db
      .select()
      .from(generatedPosters)
      .where(eq(generatedPosters.userId, userId))
      .orderBy(desc(generatedPosters.createdAt))
      .limit(5);

    const [adCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(advertisements)
      .where(eq(advertisements.userId, userId));

    const [posterCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(generatedPosters)
      .where(eq(generatedPosters.userId, userId));

    const [productCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.userId, userId));

    return {
      profile: profile ?? null,
      subscription: {
        planCode,
        status: sub?.status ?? 'active',
        startedAt: sub?.startedAt ?? null,
        notes: sub?.notes ?? '',
        plan: plan ?? null,
      },
      credits: {
        adsUsed: credits?.adsUsed ?? 0,
        postersUsed: credits?.postersUsed ?? 0,
        adsLimit: plan?.aiAdLimit ?? 5,
        postersLimit: plan?.posterLimit ?? 2,
        adsRemaining: Math.max(0, (plan?.aiAdLimit ?? 5) - (credits?.adsUsed ?? 0)),
        postersRemaining: Math.max(0, (plan?.posterLimit ?? 2) - (credits?.postersUsed ?? 0)),
      },
      counts: {
        totalAds: adCountRow?.count ?? 0,
        totalPosters: posterCountRow?.count ?? 0,
        totalProducts: productCountRow?.count ?? 0,
      },
      recentAds,
      recentPosters,
    };
  } catch (error) {
    console.error('Database workspace state fetch failed:', error);
    throw new Error('Could not load dashboard metrics.', { cause: error });
  }
}

export async function isEmailAdmin(email: string): Promise<boolean> {
  if (!email) return false;
  try {
    const normalized = email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, normalized))
      .limit(1);
    return rows.length > 0;
  } catch (error) {
    console.error('Admin check failed:', error);
    return false;
  }
}
