import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// 1. users
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default(''),
  avatarUrl: text('avatar_url').default(''),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. business_profiles
export const businessProfiles = pgTable('business_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  businessName: text('business_name').notNull().default(''),
  category: text('category').notNull().default('Small Retailer'),
  ownerName: text('owner_name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  whatsapp: text('whatsapp').notNull().default(''),
  address: text('address').notNull().default(''),
  logoDataUrl: text('logo_data_url').notNull().default(''),
  preferredLanguage: text('preferred_language').notNull().default('Tamil + English'),
  brandPrimary: text('brand_primary').notNull().default('#0F172A'),
  brandSecondary: text('brand_secondary').notNull().default('#6D28D9'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. products
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  category: text('category').notNull().default('General'),
  description: text('description').notNull().default(''),
  price: text('price').notNull().default(''),
  offerPrice: text('offer_price').notNull().default(''),
  imageDataUrl: text('image_data_url').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. advertisements
export const advertisements = pgTable('advertisements', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  productName: text('product_name').notNull(),
  productPrice: text('product_price').notNull().default(''),
  offerDetails: text('offer_details').notNull().default(''),
  description: text('description').notNull().default(''),
  audience: text('audience').notNull().default('Local customers'),
  language: text('language').notNull().default('Tamil + English'),
  tone: text('tone').notNull().default('Attractive'),
  headline: text('headline').notNull(),
  shortAd: text('short_ad').notNull(),
  detailedAd: text('detailed_ad').notNull(),
  whatsappMessage: text('whatsapp_message').notNull(),
  instagramCaption: text('instagram_caption').notNull(),
  facebookPost: text('facebook_post').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 5. generated_posters
export const generatedPosters = pgTable('generated_posters', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  productName: text('product_name').notNull(),
  headline: text('headline').notNull().default(''),
  price: text('price').notNull().default(''),
  offerPrice: text('offer_price').notNull().default(''),
  templateId: text('template_id').notNull().default('royal-navy'),
  sizeId: text('size_id').notNull().default('ig-square'),
  language: text('language').notNull().default('Tamil + English'),
  backgroundKey: text('background_key').notNull().default('navy-purple'),
  contactInfo: text('contact_info').notNull().default(''),
  exportedFormat: text('exported_format').notNull().default('png'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. subscription_plans
export const subscriptionPlans = pgTable('subscription_plans', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  priceInr: integer('price_inr').notNull().default(0),
  aiAdLimit: integer('ai_ad_limit').notNull().default(5),
  posterLimit: integer('poster_limit').notNull().default(2),
  description: text('description').notNull().default(''),
  featuresJson: text('features_json').notNull().default('[]'),
  isActive: boolean('is_active').notNull().default(true),
});

// 7. user_subscriptions
export const userSubscriptions = pgTable('user_subscriptions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  planCode: text('plan_code')
    .references(() => subscriptionPlans.code)
    .notNull()
    .default('free'),
  status: text('status').notNull().default('active'),
  notes: text('notes').notNull().default(''),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 8. usage_credits
export const usageCredits = pgTable('usage_credits', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  adsUsed: integer('ads_used').notNull().default(0),
  postersUsed: integer('posters_used').notNull().default(0),
  periodStart: timestamp('period_start').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 9. festival_templates
export const festivalTemplates = pgTable('festival_templates', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  festivalName: text('festival_name').notNull(),
  tamilTitle: text('tamil_title').notNull(),
  englishTitle: text('english_title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  defaultOffer: text('default_offer').notNull().default(''),
  defaultMessageTa: text('default_message_ta').notNull().default(''),
  defaultMessageEn: text('default_message_en').notNull().default(''),
  backgroundKey: text('background_key').notNull().default('navy-purple'),
  accentColor: text('accent_color').notNull().default('#6D28D9'),
  imageUrl: text('image_url').notNull().default(''),
  isPremium: boolean('is_premium').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. admin_users
export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  addedBy: text('added_by').notNull().default('system'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(businessProfiles, {
    fields: [users.id],
    references: [businessProfiles.userId],
  }),
  subscription: one(userSubscriptions, {
    fields: [users.id],
    references: [userSubscriptions.userId],
  }),
  credits: one(usageCredits, {
    fields: [users.id],
    references: [usageCredits.userId],
  }),
  products: many(products),
  advertisements: many(advertisements),
  posters: many(generatedPosters),
}));
