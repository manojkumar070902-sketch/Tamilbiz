import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { and, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  users,
  businessProfiles,
  products,
  advertisements,
  generatedPosters,
  subscriptionPlans,
  userSubscriptions,
  usageCredits,
  festivalTemplates,
} from './src/db/schema.ts';
import {
  ensureSeedData,
  getOrCreateUserAccount,
  getFullWorkspaceState,
  isEmailAdmin,
} from './src/db/queries.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { generateAdCopyWithGemini } from './src/lib/gemini.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT']) || 3000;

app.use(express.json({ limit: '2mb' }));

// Simple per-user sliding window rate limiter for AI generation
const aiRateMap = new Map<string, number[]>();
const AI_RATE_LIMIT = 10; // max 10 requests per minute per user
const AI_WINDOW_MS = 60 * 1000;

function checkAiRateLimit(uid: string): boolean {
  const now = Date.now();
  const history = (aiRateMap.get(uid) ?? []).filter((ts) => now - ts < AI_WINDOW_MS);
  if (history.length >= AI_RATE_LIMIT) {
    aiRateMap.set(uid, history);
    return false;
  }
  history.push(now);
  aiRateMap.set(uid, history);
  return true;
}

const isValidImageDataUrlOrPath = (val: string): boolean => {
  if (!val) return true;
  if (val.length > 900_000) return false;
  if (
    val.startsWith('data:image/png;base64,') ||
    val.startsWith('data:image/jpeg;base64,') ||
    val.startsWith('data:image/jpg;base64,') ||
    val.startsWith('data:image/webp;base64,')
  ) {
    return true;
  }
  if (val.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Enter a valid 6-digit hex color');

const profileSchema = z.object({
  businessName: z.string().trim().max(120),
  category: z.string().trim().min(1).max(80),
  ownerName: z.string().trim().max(100),
  phone: z.string().trim().max(30),
  whatsapp: z.string().trim().max(30),
  address: z.string().trim().max(260),
  logoDataUrl: z.string().refine(isValidImageDataUrlOrPath, 'Invalid logo image or size too large (max ~650KB).'),
  preferredLanguage: z.enum(['Tamil', 'English', 'Tamil + English']),
  brandPrimary: hexColorSchema,
  brandSecondary: hexColorSchema,
});

const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(140),
  category: z.string().trim().min(1).max(80).default('General'),
  description: z.string().trim().max(800).default(''),
  price: z.string().trim().max(40).default(''),
  offerPrice: z.string().trim().max(40).default(''),
  imageDataUrl: z
    .string()
    .default('')
    .refine(isValidImageDataUrlOrPath, 'Invalid product image or size too large (max ~650KB).'),
});

const generateAdSchema = z.object({
  productId: z.number().int().positive().nullable().optional(),
  productName: z.string().trim().min(1, 'Please enter a product or offer name').max(160),
  productPrice: z.string().trim().max(60).default(''),
  offerDetails: z.string().trim().max(240).default(''),
  description: z.string().trim().max(1000).default(''),
  audience: z.string().trim().max(160).default('Local customers'),
  language: z.enum(['Tamil', 'English', 'Tamil + English']),
  tone: z.enum([
    'Professional',
    'Attractive',
    'Friendly',
    'Festival offer',
    'Premium',
    'Urgent promotion',
  ]),
});

const updateAdSchema = z.object({
  headline: z.string().trim().min(1).max(200),
  shortAd: z.string().trim().min(1).max(1000),
  detailedAd: z.string().trim().min(1).max(3000),
  whatsappMessage: z.string().trim().min(1).max(2500),
  instagramCaption: z.string().trim().min(1).max(2500),
  facebookPost: z.string().trim().min(1).max(3000),
});

const recordPosterSchema = z.object({
  productName: z.string().trim().min(1).max(160),
  headline: z.string().trim().max(180).default(''),
  price: z.string().trim().max(60).default(''),
  offerPrice: z.string().trim().max(60).default(''),
  templateId: z.string().trim().max(60).default('royal-navy'),
  sizeId: z.enum(['ig-square', 'ig-portrait', 'wa-status', 'fb-post']).default('ig-square'),
  language: z.enum(['Tamil', 'English', 'Tamil + English']).default('Tamil + English'),
  backgroundKey: z.string().trim().max(60).default('navy-purple'),
  contactInfo: z.string().trim().max(240).default(''),
  exportedFormat: z.enum(['png', 'jpeg']).default('png'),
});

const adminUpdateSubscriptionSchema = z.object({
  userId: z.number().int().positive(),
  planCode: z.enum(['free', 'starter', 'pro']),
  status: z.enum(['active', 'inactive']).default('active'),
  notes: z.string().trim().max(240).optional(),
  resetCredits: z.boolean().optional(),
});

const adminCreateTemplateSchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  festivalName: z.string().trim().min(2).max(80),
  tamilTitle: z.string().trim().min(2).max(160),
  englishTitle: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(200).default(''),
  defaultOffer: z.string().trim().max(200).default(''),
  defaultMessageTa: z.string().trim().max(1000).default(''),
  defaultMessageEn: z.string().trim().max(1000).default(''),
  backgroundKey: z.string().trim().max(60).default('navy-purple'),
  accentColor: hexColorSchema.default('#6D28D9'),
  isPremium: z.boolean().default(false),
});

async function resolveCurrentUser(req: AuthRequest) {
  const decoded = req.user!;
  return getOrCreateUserAccount(
    decoded.uid,
    decoded.email ?? '',
    decoded.name ?? '',
    decoded.picture ?? '',
  );
}

// Public routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.get('/api/public/plans', async (_req: Request, res: Response) => {
  try {
    await ensureSeedData();
    const plans = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.isActive, true))
      .orderBy(subscriptionPlans.priceInr);
    res.json({
      plans: plans.map((p) => ({
        ...p,
        features: (() => {
          try {
            return JSON.parse(p.featuresJson) as string[];
          } catch {
            return [];
          }
        })(),
      })),
    });
  } catch (error) {
    console.error('Failed to load subscription plans:', error);
    res.status(500).json({ error: 'Unable to load subscription plans right now.' });
  }
});

// Authenticated workspace bootstrap
app.get('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await resolveCurrentUser(req);
    const workspace = await getFullWorkspaceState(user.id);
    const plans = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.isActive, true))
      .orderBy(subscriptionPlans.priceInr);
    const aiConfigured = Boolean(
      process.env['GEMINI_API_KEY'] && process.env['GEMINI_API_KEY'] !== 'MY_GEMINI_API_KEY',
    );

    res.json({
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        isAdmin: user.role === 'admin',
        createdAt: user.createdAt,
      },
      aiConfigured,
      plans: plans.map((p) => ({
        ...p,
        features: (() => {
          try {
            return JSON.parse(p.featuresJson) as string[];
          } catch {
            return [];
          }
        })(),
      })),
      ...workspace,
    });
  } catch (error) {
    console.error('Failed to load /api/me:', error);
    res.status(500).json({ error: 'Could not load your workspace. Please try again.' });
  }
});

// Business Profile
app.put('/api/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid business profile details.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);
    const data = parsed.data;
    const [updated] = await db
      .insert(businessProfiles)
      .values({
        userId: user.id,
        ...data,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: businessProfiles.userId,
        set: {
          ...data,
          updatedAt: new Date(),
        },
      })
      .returning();

    res.json({ profile: updated });
  } catch (error) {
    console.error('Failed to save profile:', error);
    res.status(500).json({ error: 'Could not save your business profile.' });
  }
});

// Products CRUD
app.get('/api/products', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await resolveCurrentUser(req);
    const rows = await db
      .select()
      .from(products)
      .where(eq(products.userId, user.id))
      .orderBy(desc(products.createdAt));
    res.json({ products: rows });
  } catch (error) {
    console.error('Failed to fetch products:', error);
    res.status(500).json({ error: 'Could not load products.' });
  }
});

app.post('/api/products', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product data.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);
    const [created] = await db
      .insert(products)
      .values({
        userId: user.id,
        ...parsed.data,
      })
      .returning();
    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Failed to create product:', error);
    res.status(500).json({ error: 'Could not save the product.' });
  }
});

app.patch('/api/products/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const productId = Number(req.params['id']);
  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product update.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);
    const [updated] = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(products.id, productId), eq(products.userId, user.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  } catch (error) {
    console.error('Failed to update product:', error);
    res.status(500).json({ error: 'Could not update the product.' });
  }
});

app.delete('/api/products/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const productId = Number(req.params['id']);
  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);
    const [deleted] = await db
      .delete(products)
      .where(and(eq(products.id, productId), eq(products.userId, user.id)))
      .returning();
    if (!deleted) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to delete product:', error);
    res.status(500).json({ error: 'Could not delete the product.' });
  }
});

// Advertisements
app.get('/api/ads', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await resolveCurrentUser(req);
    const rows = await db
      .select()
      .from(advertisements)
      .where(eq(advertisements.userId, user.id))
      .orderBy(desc(advertisements.createdAt))
      .limit(50);
    res.json({ advertisements: rows });
  } catch (error) {
    console.error('Failed to load advertisements:', error);
    res.status(500).json({ error: 'Could not load saved advertisements.' });
  }
});

app.post('/api/ads/generate', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = generateAdSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid advertisement details.' });
    return;
  }

  if (!checkAiRateLimit(req.user!.uid)) {
    res.status(429).json({ error: 'Too many generation requests. Please wait a minute and try again.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);

    // Verify credits against plan limit
    const [sub] = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.userId, user.id))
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
      .where(eq(usageCredits.userId, user.id))
      .limit(1);

    const limit = plan?.aiAdLimit ?? 5;
    const used = credits?.adsUsed ?? 0;

    if (used >= limit) {
      res.status(402).json({
        error: `You have reached your ${plan?.name ?? 'Free Plan'} limit of ${limit} AI advertisements. Please contact support or upgrade your plan to generate more.`,
      });
      return;
    }

    const [profile] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.userId, user.id))
      .limit(1);

    // Validate optional product ownership
    let linkedProductId: number | null = null;
    if (parsed.data.productId) {
      const [ownedProduct] = await db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.id, parsed.data.productId), eq(products.userId, user.id)))
        .limit(1);
      if (ownedProduct) {
        linkedProductId = ownedProduct.id;
      }
    }

    const generated = await generateAdCopyWithGemini({
      businessName: profile?.businessName || user.displayName || 'Our Store',
      category: profile?.category || 'Retail',
      phone: profile?.phone || '',
      whatsapp: profile?.whatsapp || profile?.phone || '',
      address: profile?.address || '',
      productName: parsed.data.productName,
      productPrice: parsed.data.productPrice,
      offerDetails: parsed.data.offerDetails,
      description: parsed.data.description,
      audience: parsed.data.audience,
      language: parsed.data.language,
      tone: parsed.data.tone,
    });

    const [savedAd] = await db
      .insert(advertisements)
      .values({
        userId: user.id,
        productId: linkedProductId,
        productName: parsed.data.productName,
        productPrice: parsed.data.productPrice,
        offerDetails: parsed.data.offerDetails,
        description: parsed.data.description,
        audience: parsed.data.audience,
        language: parsed.data.language,
        tone: parsed.data.tone,
        ...generated,
      })
      .returning();

    const [updatedCredits] = await db
      .update(usageCredits)
      .set({
        adsUsed: sql`${usageCredits.adsUsed} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(usageCredits.userId, user.id))
      .returning();

    res.status(201).json({
      advertisement: savedAd,
      credits: {
        adsUsed: updatedCredits?.adsUsed ?? used + 1,
        adsLimit: limit,
        adsRemaining: Math.max(0, limit - (updatedCredits?.adsUsed ?? used + 1)),
      },
    });
  } catch (error) {
    console.error('Ad generation failed:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to generate advertisement right now.';
    const isConfigError = message.includes('GEMINI_API_KEY');
    res.status(isConfigError ? 503 : 500).json({ error: message });
  }
});

app.patch('/api/ads/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const adId = Number(req.params['id']);
  if (!Number.isInteger(adId) || adId <= 0) {
    res.status(400).json({ error: 'Invalid advertisement ID.' });
    return;
  }
  const parsed = updateAdSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid advertisement content.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);
    const [updated] = await db
      .update(advertisements)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(and(eq(advertisements.id, adId), eq(advertisements.userId, user.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Advertisement not found.' });
      return;
    }
    res.json({ advertisement: updated });
  } catch (error) {
    console.error('Failed to update ad:', error);
    res.status(500).json({ error: 'Could not save your edits.' });
  }
});

app.delete('/api/ads/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const adId = Number(req.params['id']);
  if (!Number.isInteger(adId) || adId <= 0) {
    res.status(400).json({ error: 'Invalid advertisement ID.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);
    const [deleted] = await db
      .delete(advertisements)
      .where(and(eq(advertisements.id, adId), eq(advertisements.userId, user.id)))
      .returning();
    if (!deleted) {
      res.status(404).json({ error: 'Advertisement not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Failed to delete ad:', error);
    res.status(500).json({ error: 'Could not delete the advertisement.' });
  }
});

// Posters
app.get('/api/posters', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await resolveCurrentUser(req);
    const rows = await db
      .select()
      .from(generatedPosters)
      .where(eq(generatedPosters.userId, user.id))
      .orderBy(desc(generatedPosters.createdAt))
      .limit(30);
    res.json({ posters: rows });
  } catch (error) {
    console.error('Failed to load posters:', error);
    res.status(500).json({ error: 'Could not load poster history.' });
  }
});

app.post('/api/posters/record', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = recordPosterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid poster details.' });
    return;
  }

  try {
    const user = await resolveCurrentUser(req);
    const [sub] = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.userId, user.id))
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
      .where(eq(usageCredits.userId, user.id))
      .limit(1);

    const limit = plan?.posterLimit ?? 2;
    const used = credits?.postersUsed ?? 0;

    if (used >= limit) {
      res.status(402).json({
        error: `You have reached your ${plan?.name ?? 'Free Plan'} limit of ${limit} poster downloads. Upgrade your plan for more downloads.`,
      });
      return;
    }

    const [created] = await db
      .insert(generatedPosters)
      .values({
        userId: user.id,
        ...parsed.data,
      })
      .returning();

    const [updatedCredits] = await db
      .update(usageCredits)
      .set({
        postersUsed: sql`${usageCredits.postersUsed} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(usageCredits.userId, user.id))
      .returning();

    res.status(201).json({
      poster: created,
      credits: {
        postersUsed: updatedCredits?.postersUsed ?? used + 1,
        postersLimit: limit,
        postersRemaining: Math.max(0, limit - (updatedCredits?.postersUsed ?? used + 1)),
      },
    });
  } catch (error) {
    console.error('Failed to record poster download:', error);
    res.status(500).json({ error: 'Could not record poster download.' });
  }
});

// Festival Templates
app.get('/api/festivals', requireAuth, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureSeedData();
    const rows = await db
      .select()
      .from(festivalTemplates)
      .where(eq(festivalTemplates.isActive, true))
      .orderBy(festivalTemplates.id);
    res.json({ templates: rows });
  } catch (error) {
    console.error('Failed to load festival templates:', error);
    res.status(500).json({ error: 'Could not load festival templates.' });
  }
});

// Admin Middleware & Routes
const requireAdmin = async (req: AuthRequest, res: Response, next: () => void) => {
  const email = req.user?.email ?? '';
  const ok = await isEmailAdmin(email);
  if (!ok) {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
};

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureSeedData();
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allProfiles = await db.select().from(businessProfiles);
    const allSubs = await db.select().from(userSubscriptions);
    const allCredits = await db.select().from(usageCredits);
    const allPlans = await db.select().from(subscriptionPlans);
    const allTemplates = await db.select().from(festivalTemplates).orderBy(festivalTemplates.id);

    const [totalAdsRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(advertisements);
    const [totalPostersRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(generatedPosters);

    const profileMap = new Map(allProfiles.map((p) => [p.userId, p]));
    const subMap = new Map(allSubs.map((s) => [s.userId, s]));
    const creditMap = new Map(allCredits.map((c) => [c.userId, c]));
    const planPriceMap = new Map(allPlans.map((p) => [p.code, p.priceInr]));

    let freeUsers = 0;
    let paidUsers = 0;
    let activeSubscriptions = 0;
    let estimatedMonthlyRevenueInr = 0;

    const userDirectory = allUsers.map((u) => {
      const profile = profileMap.get(u.id);
      const sub = subMap.get(u.id);
      const credit = creditMap.get(u.id);
      const planCode = sub?.planCode ?? 'free';
      const status = sub?.status ?? 'active';
      if (status === 'active') activeSubscriptions++;
      if (planCode === 'free') {
        freeUsers++;
      } else {
        paidUsers++;
        if (status === 'active') {
          estimatedMonthlyRevenueInr += planPriceMap.get(planCode) ?? 0;
        }
      }
      return {
        id: u.id,
        email: u.email,
        displayName: u.displayName,
        businessName: profile?.businessName || '',
        category: profile?.category || '',
        phone: profile?.phone || '',
        role: u.role,
        planCode,
        subscriptionStatus: status,
        adsUsed: credit?.adsUsed ?? 0,
        postersUsed: credit?.postersUsed ?? 0,
        createdAt: u.createdAt,
      };
    });

    res.json({
      stats: {
        totalUsers: allUsers.length,
        activeSubscriptions,
        freeUsers,
        paidUsers,
        totalAdsGenerated: totalAdsRow?.count ?? 0,
        totalPostersCreated: totalPostersRow?.count ?? 0,
        estimatedMonthlyRevenueInr,
      },
      users: userDirectory,
      templates: allTemplates,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Could not load admin dashboard.' });
  }
});

app.patch('/api/admin/subscriptions', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminUpdateSubscriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid subscription update.' });
    return;
  }

  try {
    const { userId, planCode, status, notes, resetCredits } = parsed.data;
    const [targetUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!targetUser) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const [updatedSub] = await db
      .insert(userSubscriptions)
      .values({
        userId,
        planCode,
        status,
        notes: notes ?? '',
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userSubscriptions.userId,
        set: {
          planCode,
          status,
          notes: notes ?? '',
          updatedAt: new Date(),
        },
      })
      .returning();

    if (resetCredits) {
      await db
        .update(usageCredits)
        .set({ adsUsed: 0, postersUsed: 0, periodStart: new Date(), updatedAt: new Date() })
        .where(eq(usageCredits.userId, userId));
    }

    res.json({ subscription: updatedSub });
  } catch (error) {
    console.error('Admin subscription update failed:', error);
    res.status(500).json({ error: 'Could not update subscription.' });
  }
});

app.post('/api/admin/templates', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminCreateTemplateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid template data.' });
    return;
  }

  try {
    const [created] = await db
      .insert(festivalTemplates)
      .values({
        ...parsed.data,
        imageUrl: '',
        isActive: true,
      })
      .returning();
    res.status(201).json({ template: created });
  } catch (error) {
    console.error('Admin template create failed:', error);
    res.status(500).json({ error: 'Could not create festival template (slug may already exist).' });
  }
});

app.patch('/api/admin/templates/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params['id']);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid template ID.' });
    return;
  }
  const bodySchema = z.object({ isActive: z.boolean() });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status update.' });
    return;
  }

  try {
    const [updated] = await db
      .update(festivalTemplates)
      .set({ isActive: parsed.data.isActive })
      .where(eq(festivalTemplates.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Template not found.' });
      return;
    }
    res.json({ template: updated });
  } catch (error) {
    console.error('Admin template toggle failed:', error);
    res.status(500).json({ error: 'Could not update template.' });
  }
});

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TamilBiz server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TamilBiz server:', err);
  process.exit(1);
});
