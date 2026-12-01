import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Pool as PgPool } from 'pg'
import { Pool as NeonPool } from '@neondatabase/serverless'
import {
  DBProduct,
  DBCategory,
  DBOrder,
  DBAdminUser,
  DBSiteSettings,
  DBHomepageSection,
  DBAuditLog,
  DBCustomer,
  DBContactInquiry,
} from './types.ts'

// ==============================================================================
// Initial Seed Data (Fallback & Auto-Seed)
// ==============================================================================

const INITIAL_CATEGORIES: DBCategory[] = [
  {
    id: 'cat-car-frames',
    name: 'Car Photo Frames',
    slug: 'car-photo-frames',
    description: 'High-contrast supercars, Tokyo night shoots, and classic motorsport prints framed in A4.',
    imageUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    displayOrder: 1,
    isActive: true,
  },
  {
    id: 'cat-aesthetic-frames',
    name: 'Aesthetic Photo Frames',
    slug: 'aesthetic-photo-frames',
    description: 'Clean botanical prints and calm architectural art ready to hang in A4.',
    imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
    displayOrder: 2,
    isActive: true,
  },
  {
    id: 'cat-personalised-frames',
    name: 'Personalised Photo Frames',
    slug: 'personalised-photo-frames',
    description: 'Turn your photos, collages, and song keepsakes into A4 wall frames.',
    imageUrl: 'https://images.unsplash.com/photo-1544717302-de2939b7ef71?auto=format&fit=crop&w=800&q=80',
    displayOrder: 3,
    isActive: true,
  },
  {
    id: 'cat-custom-frames',
    name: 'Custom Photo Frames',
    slug: 'custom-photo-frames',
    description: 'Upload any photo and preview it live in Deep Black or Minimalist White A4 frames.',
    imageUrl: 'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=800&q=80',
    displayOrder: 4,
    isActive: true,
  },
  {
    id: 'cat-posters',
    name: 'Posters & Typography',
    slug: 'posters',
    description: 'Crisp typography quotes and graphic prints framed in standard A4.',
    imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
    displayOrder: 5,
    isActive: true,
  },
  {
    id: 'cat-wall-art',
    name: 'Wall Art Collections',
    slug: 'wall-art',
    description: 'Matching 3-piece A4 frame sets built for clean bedroom and workspace walls.',
    imageUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
    displayOrder: 6,
    isActive: true,
  },
]

const DEFAULT_SEED_DATE = '2026-01-01T00:00:00.000Z'

const INITIAL_PRODUCTS: DBProduct[] = [
  {
    id: 'yf-car-01',
    categoryId: 'cat-car-frames',
    title: 'Porsche 911 GT3 RS Neon Night Frame',
    slug: 'porsche-911-gt3-rs-neon-night-frame',
    description: 'Sharp night photography of the Porsche 911 GT3 RS under neon street lights, framed in standard A4.',
    basePriceINR: 1499,
    compareAtPriceINR: 2199,
    images: [
      'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: true,
    isActive: true,
    stockQuantity: 45,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-car-02',
    categoryId: 'cat-car-frames',
    title: 'Vintage BMW E30 M3 Heritage Edition',
    slug: 'vintage-bmw-e30-m3-heritage-edition',
    description: 'Classic Alpine White BMW E30 M3 print in an A4 frame. Clean desk or garage wall statement.',
    basePriceINR: 1599,
    compareAtPriceINR: 2299,
    images: [
      'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: true,
    isActive: true,
    stockQuantity: 30,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-car-03',
    categoryId: 'cat-car-frames',
    title: 'Formula 1 Monaco Grand Prix Retro Wall Art',
    slug: 'formula-1-monaco-grand-prix-retro-wall-art',
    description: 'Retro Monte Carlo circuit racing illustration printed crisp in A4.',
    basePriceINR: 1399,
    compareAtPriceINR: 1999,
    images: [
      'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: false,
    isActive: true,
    stockQuantity: 60,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-aes-01',
    categoryId: 'cat-aesthetic-frames',
    title: 'Serene Botanical Fern Minimalist Frame',
    slug: 'serene-botanical-fern-minimalist-frame',
    description: 'Clean botanical fern print in A4 size. Fits bedrooms, studies, and bright workspaces.',
    basePriceINR: 1199,
    compareAtPriceINR: 1799,
    images: [
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: true,
    isActive: true,
    stockQuantity: 50,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-aes-02',
    categoryId: 'cat-aesthetic-frames',
    title: 'Abstract Architectural Arches in Sandstone',
    slug: 'abstract-architectural-arches-in-sandstone',
    description: 'Warm terracotta and neutral geometric arches printed for clean A4 framing.',
    basePriceINR: 1299,
    compareAtPriceINR: 1899,
    images: [
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: true,
    isActive: true,
    stockQuantity: 40,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-pers-01',
    categoryId: 'cat-personalised-frames',
    title: 'The Memories Collage • 9-Photo Storyboard',
    slug: 'the-memories-collage-9-photo-storyboard',
    description: 'Upload your favourite photos and arrange them in a crisp A4 multi-photo storyboard frame.',
    basePriceINR: 1999,
    compareAtPriceINR: 2899,
    images: [
      'https://images.unsplash.com/photo-1544717302-de2939b7ef71?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: true,
    isActive: true,
    stockQuantity: 100,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-pers-02',
    categoryId: 'cat-personalised-frames',
    title: 'Custom Soundwave & Spotify Code Keepsake',
    slug: 'custom-soundwave-and-spotify-code-keepsake',
    description: 'Pair your favorite photo with a scannable song code inside a clean A4 Deep Black or Minimalist White frame.',
    basePriceINR: 1699,
    compareAtPriceINR: 2399,
    images: [
      'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1544717302-de2939b7ef71?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: true,
    isActive: true,
    stockQuantity: 80,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-cust-01',
    categoryId: 'cat-custom-frames',
    title: 'Custom A4 Photo Frame (Upload Your Photo)',
    slug: 'bespoke-studio-custom-frame',
    description: 'Upload any photo from your phone or computer and choose Deep Black or Minimalist White A4 finish.',
    basePriceINR: 1299,
    compareAtPriceINR: 1899,
    images: [
      'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: true,
    isActive: true,
    stockQuantity: 200,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-post-01',
    categoryId: 'cat-posters',
    title: 'Typographic "Do Good & Be Kind" Framed Print',
    slug: 'typographic-do-good-and-be-kind-archival-print',
    description: 'Bold monochrome typography printed crisp on heavy art paper and fitted into a clean A4 frame.',
    basePriceINR: 899,
    compareAtPriceINR: 1299,
    images: [
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: false,
    isActive: true,
    stockQuantity: 75,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
  {
    id: 'yf-wall-01',
    categoryId: 'cat-wall-art',
    title: 'Nordic Forest Triptych (3-Piece A4 Set)',
    slug: 'nordic-forest-triptych-3-piece-gallery-set',
    description: 'Set of three coordinated A4 wall frames capturing misty pine forests, ready to hang together.',
    basePriceINR: 3499,
    compareAtPriceINR: 4999,
    images: [
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=800&q=80',
    ],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black', 'Minimalist White'],
    isCustomizable: false,
    isActive: true,
    stockQuantity: 25,
    createdAt: DEFAULT_SEED_DATE,
    updatedAt: DEFAULT_SEED_DATE,
  },
]

const LEGACY_DEFAULT_CATEGORY_IDS = [
  'cat-car-frames',
  'cat-aesthetic-frames',
  'cat-personalised-frames',
  'cat-custom-frames',
  'cat-posters',
  'cat-wall-art',
]

const LEGACY_DEFAULT_PRODUCT_IDS = [
  'yf-car-01',
  'yf-car-02',
  'yf-car-03',
  'yf-aes-01',
  'yf-aes-02',
  'yf-pers-01',
  'yf-pers-02',
  'yf-cust-01',
  'yf-post-01',
  'yf-wall-01',
]

const INITIAL_HOMEPAGE_SECTIONS: DBHomepageSection[] = [
  {
    id: 'sec-hero',
    type: 'hero',
    title: 'A4 Wall Art & Custom Photo Frames.',
    subtitle:
      'Ready-to-hang A4 frames featuring iconic supercar photography, clean botanical prints, and your own personal memories — in Deep Black or Minimalist White.',
    isActive: true,
    backgroundStyle: 'neutral-900',
    order: 0,
    imageUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1400&q=80',
    ctaText: 'Explore Collections',
    ctaLink: '/shop',
    badgeText: 'Standard A4 Frames • Black & White',
  },
  {
    id: 'sec-categories',
    type: 'categories',
    title: 'Shop by Category',
    subtitle: 'Car frames, minimalist prints, and personalised photo gifts',
    isActive: true,
    backgroundStyle: 'neutral-50',
    order: 1,
  },
  {
    id: 'sec-bestsellers',
    type: 'bestsellers',
    title: 'A4 (21 × 29.7 cm) — Flat ₹225',
    subtitle: 'All A4 prints are flat ₹225 in Deep Black & Minimalist White',
    isActive: true,
    backgroundStyle: 'white',
    order: 2,
  },
  {
    id: 'sec-customizer',
    type: 'customizer_banner',
    title: 'Frame Your Own Photo Live',
    subtitle:
      'Upload your photo and preview how it looks in our A4 (21 × 29.7 cm) Deep Black or Minimalist White frame at flat ₹225 before you order.',
    isActive: true,
    backgroundStyle: 'neutral-50',
    order: 3,
  },
  {
    id: 'sec-why-us',
    type: 'why_choose_us',
    title: 'Built Clean. Ready to Hang.',
    subtitle:
      'Consistent A4 sizing, clean finishes, and safe doorstep delivery across India.',
    isActive: true,
    backgroundStyle: 'neutral-50',
    order: 4,
  },
  {
    id: 'sec-instagram',
    type: 'instagram',
    title: 'Follow Us on Instagram',
    subtitle: '#YourFramies',
    isActive: true,
    backgroundStyle: 'neutral-900',
    order: 5,
  },
  {
    id: 'sec-newsletter',
    type: 'newsletter',
    title: 'Get ₹200 Off Your First Order',
    subtitle:
      'Sign up for new automotive frame drops and member offers.',
    isActive: true,
    backgroundStyle: 'neutral-50',
    order: 6,
  },
]

const INITIAL_SITE_SETTINGS: DBSiteSettings = {
  brandName: 'Your Framies',
  tagline: 'A4 Wall Art & Photo Frames',
  logoText: 'Your Framies',
  announcementText: 'Free Shipping Above ₹999',
  announcementActive: true,
  contactEmail: 'silentlifeswiss@gmail.com',
  contactPhone: '+91 79009 43025',
  workshopAddress: 'New Delhi, India',
  instagramHandle: '@yourframies',
  whatsappNumber: '+917900943025',
  accentColor: '#171717',
  currencySymbol: '₹',
  freeShippingThreshold: 999,
  codHandlingFee: 5,
  maintenanceMode: false,
  updatedAt: new Date().toISOString(),
}

// Initial Super Admin
const INITIAL_ADMIN: DBAdminUser = {
  id: 'adm-001',
  email: 'admin@yourframies.com',
  // Verified PBKDF2 hash for 'YourFramies2026!'
  passwordHash:
    'pbkdf2$600000$c2VlZFNhbHRZZkhFOGQ=$03b8e1456cb9597fe35ea56e0e0619d2f476473ef01793732021597f6ccbcf5ac932800d610148e6500f066c84ca86410199f613b4245e8ad41e70ffbe21ba7c',
  name: 'Atelier Director',
  role: 'SUPER_ADMIN',
  isActive: true,
  twoFactorEnabled: false,
  failedAttempts: 0,
  createdAt: new Date().toISOString(),
}

// ==============================================================================
// Persistent Store Abstraction (File-backed / In-Memory & Postgres Hybrid)
// ==============================================================================

class DataStore {
  private products: DBProduct[] = [...INITIAL_PRODUCTS]
  private categories: DBCategory[] = [...INITIAL_CATEGORIES]
  private orders: DBOrder[] = []
  private carts: Record<string, { items: any[]; coupon: any; updatedAt: string }> = {}
  private adminUsers: DBAdminUser[] = [{ ...INITIAL_ADMIN }]
  private siteSettings: DBSiteSettings = { ...INITIAL_SITE_SETTINGS }
  private homepageSections: DBHomepageSection[] = [...INITIAL_HOMEPAGE_SECTIONS]
  private draftHomepageSections: DBHomepageSection[] = [...INITIAL_HOMEPAGE_SECTIONS]
  private draftSiteSettings: DBSiteSettings = { ...INITIAL_SITE_SETTINGS }
  private auditLogs: DBAuditLog[] = []
  private customers: DBCustomer[] = []
  private inquiries: DBContactInquiry[] = []
  private otps: Record<string, { phone: string; code: string; purpose: string; expiresAt: number; attempts: number }> = {}
  private pool: any = null
  private isPostgresConnected = false
  private connectionError: string | null = null
  private initPromise: Promise<void> | null = null
  private lastConnectAttemptAt = 0
  private storageFilePath: string

  constructor() {
    const isServerless = Boolean(
      process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.LAMBDA_TASK_ROOT ||
      process.env.VERCEL
    )
    this.storageFilePath = isServerless
      ? path.join('/tmp', '.server_datastore.json')
      : path.join(process.cwd(), '.server_datastore.json')
    this.loadFromFile()
    this.initPromise = this.initializePostgres()
  }

  private loadFromFile() {
    try {
      if (fs.existsSync(this.storageFilePath)) {
        const raw = fs.readFileSync(this.storageFilePath, 'utf-8')
        const data = JSON.parse(raw)
        if (Array.isArray(data.products) && data.products.length > 0) this.products = data.products
        if (Array.isArray(data.categories) && data.categories.length > 0) this.categories = data.categories
        if (data.orders) this.orders = data.orders
        if (data.carts) this.carts = data.carts
        if (data.adminUsers) this.adminUsers = data.adminUsers
        if (data.siteSettings) this.siteSettings = data.siteSettings
        if (data.homepageSections) this.homepageSections = data.homepageSections
        if (data.draftHomepageSections) this.draftHomepageSections = data.draftHomepageSections
        if (data.draftSiteSettings) this.draftSiteSettings = data.draftSiteSettings
        if (data.auditLogs) this.auditLogs = data.auditLogs
        if (data.customers) this.customers = data.customers
        if (data.inquiries) this.inquiries = data.inquiries
        if (data.otps) this.otps = data.otps
      }
    } catch {
      // Ignore file load issues, use in-memory seed
    }
  }

  private saveToFile() {
    try {
      const data = {
        products: this.products,
        categories: this.categories,
        orders: this.orders,
        carts: this.carts,
        adminUsers: this.adminUsers,
        siteSettings: this.siteSettings,
        homepageSections: this.homepageSections,
        draftHomepageSections: this.draftHomepageSections,
        draftSiteSettings: this.draftSiteSettings,
        auditLogs: this.auditLogs,
        customers: this.customers,
        inquiries: this.inquiries,
        otps: this.otps,
      }
      fs.writeFileSync(this.storageFilePath, JSON.stringify(data, null, 2), 'utf-8')
    } catch {
      // In read-only serverless environments (AWS/Netlify runtime), in-memory handles requests
    }
  }

  public getDetectedDbUrl(): string | undefined {
    return (
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.POSTGRES_PRISMA_URL ||
      process.env.POSTGRES_URL_NON_POOLING ||
      process.env.SUPABASE_DATABASE_URL ||
      process.env.SUPABASE_DB_URL ||
      process.env.NETLIFY_DB_URL
    )
  }

  private async initializePostgres() {
    this.lastConnectAttemptAt = Date.now()
    const rawDbUrl = this.getDetectedDbUrl()

    if (!rawDbUrl) {
      this.connectionError = 'No database connection string environment variable found. Set DATABASE_URL or POSTGRES_URL in Vercel / Netlify.'
      this.isPostgresConnected = false
      return
    }

    if (rawDbUrl.includes('ep-sample-pooler') || rawDbUrl.includes('user:password')) {
      this.connectionError = 'Sample placeholder database URL detected. Replace with real Neon / Supabase connection string.'
      this.isPostgresConnected = false
      return
    }

    if (rawDbUrl.includes('[') && rawDbUrl.includes(']')) {
      this.connectionError = 'Connection string contains placeholder brackets like [YOUR-PASSWORD]. Please replace with your actual database password.'
      this.isPostgresConnected = false
      return
    }

    // Candidate URL resolution:
    // Supabase direct URLs (db.<ref>.supabase.co:5432) only have IPv6 AAAA records on DNS.
    // Netlify Functions and AWS Lambda run on IPv4 networks and require the IPv4 connection poolers.
    const candidateUrls: string[] = []

    try {
      const parsed = new URL(rawDbUrl)
      if (parsed.hostname.startsWith('db.') && parsed.hostname.endsWith('.supabase.co')) {
        const projectRef = parsed.hostname.split('.')[1]
        const username = parsed.username.includes('.') ? parsed.username : `postgres.${projectRef}`
        const encodedPass = parsed.password
        const dbName = parsed.pathname || '/postgres'
        const search = parsed.search || '?sslmode=require'

        // Priority 1: Mumbai pooler (ap-south-1) - default for Indian merchants
        candidateUrls.push(
          `postgresql://${username}:${encodedPass}@aws-0-ap-south-1.pooler.supabase.com:6543${dbName}${search}`
        )
        candidateUrls.push(
          `postgresql://${username}:${encodedPass}@aws-0-ap-south-1.pooler.supabase.com:5432${dbName}${search}`
        )
        // Priority 2: Other global pooler regions
        candidateUrls.push(
          `postgresql://${username}:${encodedPass}@aws-0-us-east-1.pooler.supabase.com:6543${dbName}${search}`
        )
        candidateUrls.push(
          `postgresql://${username}:${encodedPass}@aws-0-eu-central-1.pooler.supabase.com:6543${dbName}${search}`
        )
      }
    } catch {
      // Ignore URL parse error, proceed to rawDbUrl
    }

    candidateUrls.push(rawDbUrl)

    let lastError: any = null

    for (const url of candidateUrls) {
      try {
        const isNeon = url.includes('neon.tech')
        const PoolClass = isNeon ? NeonPool : PgPool
        const cleanUrl = isNeon
          ? url
          : url.replace(/([?&])sslmode=[^&]+(&|$)/, '$1').replace(/[?&]$/, '')
        const pool = new (PoolClass as any)({
          connectionString: cleanUrl,
          ssl: cleanUrl.includes('localhost') ? false : { rejectUnauthorized: false },
          max: 3,
          idleTimeoutMillis: 10000,
          connectionTimeoutMillis: 10000,
        })

        const client = await pool.connect()
        try {
          await this.autoMigrateAndSeed(client)
          this.pool = pool
          this.isPostgresConnected = true
          this.connectionError = null
          console.log(`Successfully connected to PostgreSQL database (${new URL(url).host}) with automatic migrations applied`)
          return
        } finally {
          client.release()
        }
      } catch (err: any) {
        lastError = err
        // If password is wrong or user not found, don't keep polling other regions
        if (err.message && (err.message.includes('password authentication failed') || err.message.includes('Tenant or user not found'))) {
          break
        }
      }
    }

    console.warn('PostgreSQL connection not available, using persistent fallback store:', lastError?.message)
    this.isPostgresConnected = false
    this.connectionError = lastError?.message || 'Unable to connect to PostgreSQL host'
  }

  private async autoMigrateAndSeed(client: any) {
    await client.query(`
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE IF NOT EXISTS admin_users (
        id VARCHAR(100) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        role VARCHAR(30) NOT NULL DEFAULT 'MANAGER',
        is_active BOOLEAN DEFAULT TRUE,
        two_factor_enabled BOOLEAN DEFAULT FALSE,
        failed_login_attempts INT DEFAULT 0,
        locked_until TIMESTAMPTZ,
        last_login_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS categories (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        image_url TEXT,
        display_order INT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(100) PRIMARY KEY,
        category_id VARCHAR(100),
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        base_price_inr NUMERIC(10, 2) NOT NULL,
        compare_at_price_inr NUMERIC(10, 2),
        images JSONB DEFAULT '[]'::jsonb,
        available_sizes JSONB DEFAULT '["8x10", "12x18", "16x24", "20x30"]'::jsonb,
        available_mouldings JSONB DEFAULT '["Black Wood", "White Minimalist", "Natural Oak", "Walnut"]'::jsonb,
        is_customizable BOOLEAN DEFAULT TRUE,
        is_active BOOLEAN DEFAULT TRUE,
        stock_quantity INT DEFAULT 50,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(100) PRIMARY KEY,
        order_number VARCHAR(50) UNIQUE NOT NULL,
        user_id VARCHAR(100),
        status VARCHAR(50) NOT NULL DEFAULT 'CONFIRMED',
        payment_method VARCHAR(50) NOT NULL,
        payment_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
        currency VARCHAR(10) DEFAULT 'INR',
        subtotal_inr NUMERIC(10, 2) NOT NULL,
        discount_inr NUMERIC(10, 2) DEFAULT 0.00,
        shipping_fee_inr NUMERIC(10, 2) DEFAULT 0.00,
        cod_charge_inr NUMERIC(10, 2) DEFAULT 0.00,
        total_inr NUMERIC(10, 2) NOT NULL,
        shipping_address JSONB NOT NULL,
        items JSONB NOT NULL,
        notes TEXT,
        awb_code VARCHAR(100),
        courier_partner VARCHAR(100),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS site_settings (
        setting_key VARCHAR(100) PRIMARY KEY,
        setting_value JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS homepage_sections (
        id VARCHAR(100) PRIMARY KEY,
        section_type VARCHAR(50) NOT NULL,
        title VARCHAR(255),
        subtitle TEXT,
        content JSONB DEFAULT '{}'::jsonb,
        display_order INT NOT NULL DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        background_style VARCHAR(100) DEFAULT 'white',
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS customer_carts (
        user_id VARCHAR(100) PRIMARY KEY,
        items JSONB NOT NULL DEFAULT '[]'::jsonb,
        coupon JSONB,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(100) PRIMARY KEY,
        admin_id VARCHAR(100) NOT NULL,
        admin_name VARCHAR(100) NOT NULL,
        admin_email VARCHAR(255),
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(50) NOT NULL,
        entity_id VARCHAR(100),
        details TEXT,
        ip_address VARCHAR(50),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS otp_records (
        phone VARCHAR(20) PRIMARY KEY,
        code VARCHAR(10) NOT NULL,
        purpose VARCHAR(20) NOT NULL DEFAULT 'login',
        expires_at BIGINT NOT NULL,
        attempts INT DEFAULT 0,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS email_otp_records (
        email VARCHAR(255) PRIMARY KEY,
        code VARCHAR(10) NOT NULL,
        purpose VARCHAR(20) NOT NULL DEFAULT 'login',
        expires_at BIGINT NOT NULL,
        attempts INT DEFAULT 0,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS customers (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(20) UNIQUE NOT NULL,
        is_phone_verified BOOLEAN DEFAULT TRUE,
        last_login_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS contact_inquiries (
        id VARCHAR(100) PRIMARY KEY,
        inquiry_type VARCHAR(30) NOT NULL DEFAULT 'CONTACT',
        name VARCHAR(150),
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(30),
        message TEXT,
        status VARCHAR(30) DEFAULT 'NEW',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    await client.query(`
      INSERT INTO admin_users (id, email, password_hash, name, role, is_active)
      VALUES (
        'adm-001',
        'admin@yourframies.com',
        'pbkdf2$600000$c2VlZFNhbHRZZkhFOGQ=$03b8e1456cb9597fe35ea56e0e0619d2f476473ef01793732021597f6ccbcf5ac932800d610148e6500f066c84ca86410199f613b4245e8ad41e70ffbe21ba7c',
        'Atelier Director',
        'SUPER_ADMIN',
        true
      )
      ON CONFLICT (email) DO NOTHING;
    `)

    // Seed default categories and products if tables are empty
    const catCountRes = await client.query(`SELECT COUNT(*) as count FROM categories`)
    if (parseInt(catCountRes.rows[0]?.count || '0', 10) === 0) {
      for (const cat of INITIAL_CATEGORIES) {
        await client.query(
          `INSERT INTO categories (id, name, slug, description, image_url, display_order, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [cat.id, cat.name, cat.slug, cat.description, cat.imageUrl, cat.displayOrder, cat.isActive]
        )
      }
    }

    const prodCountRes = await client.query(`SELECT COUNT(*) as count FROM products`)
    if (parseInt(prodCountRes.rows[0]?.count || '0', 10) === 0) {
      for (const prod of INITIAL_PRODUCTS) {
        await client.query(
          `INSERT INTO products (id, category_id, title, slug, description, base_price_inr, compare_at_price_inr, images, available_sizes, available_mouldings, is_customizable, is_active, stock_quantity)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           ON CONFLICT (id) DO NOTHING`,
          [
            prod.id,
            prod.categoryId,
            prod.title,
            prod.slug,
            prod.description,
            prod.basePriceINR,
            prod.compareAtPriceINR || null,
            JSON.stringify(prod.images),
            JSON.stringify(prod.availableSizes),
            JSON.stringify(prod.availableMouldings),
            prod.isCustomizable,
            prod.isActive,
            prod.stockQuantity,
          ]
        )
      }
    }
  }

  public async ensureConnected(): Promise<void> {
    if (this.initPromise) {
      await this.initPromise
    }
    if (
      !this.isPostgresConnected &&
      this.getDetectedDbUrl() &&
      Date.now() - this.lastConnectAttemptAt > 15000
    ) {
      this.initPromise = this.initializePostgres()
      await this.initPromise
    }
  }

  public isUsingLiveDatabase(): boolean {
    return this.isPostgresConnected
  }

  public getConnectionError(): string | null {
    return this.connectionError
  }

  public getConnectionDiagnostics() {
    const rawUrl = this.getDetectedDbUrl()
    let maskedUrl: string | null = null
    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl)
        maskedUrl = `${parsed.protocol}//${parsed.username}:••••@${parsed.host}${parsed.pathname}`
      } catch {
        maskedUrl = 'Valid connection string present (masked)'
      }
    }

    return {
      isLivePostgres: this.isPostgresConnected,
      mode: this.isPostgresConnected ? 'PostgreSQL Connection Active' : 'Persistent Storage Fallback',
      connectionStringDetected: !!rawUrl,
      detectedUrlMasked: maskedUrl,
      connectionError: this.connectionError,
    }
  }

  // ----------------------------------------------------------------------------
  // Products
  // ----------------------------------------------------------------------------
  public async getProducts(): Promise<DBProduct[]> {
    if (this.pool && this.isPostgresConnected) {
      const res = await this.pool.query(
        `SELECT id, category_id AS "categoryId", title, slug, description,
                base_price_inr AS "basePriceINR", compare_at_price_inr AS "compareAtPriceINR",
                images, available_sizes AS "availableSizes", available_mouldings AS "availableMouldings",
                is_customizable AS "isCustomizable", is_active AS "isActive",
                stock_quantity AS "stockQuantity", created_at AS "createdAt", updated_at AS "updatedAt"
         FROM products
         ORDER BY created_at DESC`
      )
      return res.rows.map((row: any) => ({
        ...row,
        basePriceINR: Number(row.basePriceINR),
        compareAtPriceINR: row.compareAtPriceINR ? Number(row.compareAtPriceINR) : undefined,
        availableSizes: ['A4'],
        availableMouldings: ['Deep Black', 'Minimalist White'],
      }))
    }
    return this.products.map((p) => ({
      ...p,
      availableSizes: ['A4'],
      availableMouldings: ['Deep Black', 'Minimalist White'],
    }))
  }

  public async getProductBySlug(slug: string): Promise<DBProduct | undefined> {
    if (this.pool && this.isPostgresConnected) {
      const res = await this.pool.query(
        `SELECT id, category_id AS "categoryId", title, slug, description,
                base_price_inr AS "basePriceINR", compare_at_price_inr AS "compareAtPriceINR",
                images, available_sizes AS "availableSizes", available_mouldings AS "availableMouldings",
                is_customizable AS "isCustomizable", is_active AS "isActive",
                stock_quantity AS "stockQuantity", created_at AS "createdAt", updated_at AS "updatedAt"
         FROM products
         WHERE slug = $1 OR id = $1
         LIMIT 1`,
        [slug]
      )
      if (res.rows.length > 0) {
        const row = res.rows[0]
        return {
          ...row,
          basePriceINR: Number(row.basePriceINR),
          compareAtPriceINR: row.compareAtPriceINR ? Number(row.compareAtPriceINR) : undefined,
          availableSizes: ['A4'],
          availableMouldings: ['Deep Black', 'Minimalist White'],
        }
      }
      return undefined
    }
    const found = this.products.find((p) => p.slug === slug || p.id === slug)
    return found
      ? {
          ...found,
          availableSizes: ['A4'],
          availableMouldings: ['Deep Black', 'Minimalist White'],
        }
      : undefined
  }

  public async saveProduct(product: DBProduct): Promise<DBProduct> {
    const normalized: DBProduct = {
      ...product,
      availableSizes: ['A4'],
      availableMouldings: ['Deep Black', 'Minimalist White'],
      updatedAt: new Date().toISOString(),
    }

    if (this.pool && this.isPostgresConnected) {
      // Prevent unique slug collisions across different product IDs
      const slugCheck = await this.pool.query(
        `SELECT id FROM products WHERE slug = $1 AND id <> $2 LIMIT 1`,
        [normalized.slug, normalized.id]
      )
      if (slugCheck.rows.length > 0) {
        normalized.slug = `${normalized.slug}-${Date.now().toString().slice(-4)}`
      }

      const res = await this.pool.query(
        `INSERT INTO products (
           id, category_id, title, slug, description, base_price_inr, compare_at_price_inr,
           images, available_sizes, available_mouldings, is_customizable, is_active, stock_quantity, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12, $13, NOW())
         ON CONFLICT (id) DO UPDATE SET
           category_id = EXCLUDED.category_id,
           title = EXCLUDED.title,
           slug = EXCLUDED.slug,
           description = EXCLUDED.description,
           base_price_inr = EXCLUDED.base_price_inr,
           compare_at_price_inr = EXCLUDED.compare_at_price_inr,
           images = EXCLUDED.images,
           available_sizes = EXCLUDED.available_sizes,
           available_mouldings = EXCLUDED.available_mouldings,
           is_customizable = EXCLUDED.is_customizable,
           is_active = EXCLUDED.is_active,
           stock_quantity = EXCLUDED.stock_quantity,
           updated_at = NOW()
         RETURNING id, category_id AS "categoryId", title, slug, description,
                   base_price_inr AS "basePriceINR", compare_at_price_inr AS "compareAtPriceINR",
                   images, available_sizes AS "availableSizes", available_mouldings AS "availableMouldings",
                   is_customizable AS "isCustomizable", is_active AS "isActive",
                   stock_quantity AS "stockQuantity", created_at AS "createdAt", updated_at AS "updatedAt"`,
        [
          normalized.id,
          normalized.categoryId || null,
          normalized.title,
          normalized.slug,
          normalized.description || '',
          normalized.basePriceINR,
          normalized.compareAtPriceINR || null,
          JSON.stringify(normalized.images || []),
          JSON.stringify(normalized.availableSizes),
          JSON.stringify(normalized.availableMouldings),
          normalized.isCustomizable ?? true,
          normalized.isActive ?? true,
          normalized.stockQuantity ?? 25,
        ]
      )
      const saved = {
        ...res.rows[0],
        basePriceINR: Number(res.rows[0].basePriceINR),
        compareAtPriceINR: res.rows[0].compareAtPriceINR ? Number(res.rows[0].compareAtPriceINR) : undefined,
      }
      const idx = this.products.findIndex((p) => p.id === saved.id)
      if (idx >= 0) this.products[idx] = saved
      else this.products.unshift(saved)
      this.saveToFile()
      return saved
    }

    const slugTaken = this.products.some((p) => p.slug === normalized.slug && p.id !== normalized.id)
    if (slugTaken) {
      normalized.slug = `${normalized.slug}-${Date.now().toString().slice(-4)}`
    }

    const idx = this.products.findIndex((p) => p.id === normalized.id)
    if (idx >= 0) {
      this.products[idx] = normalized
    } else {
      this.products.unshift({
        ...normalized,
        createdAt: normalized.createdAt || new Date().toISOString(),
      })
    }
    this.saveToFile()
    return normalized
  }

  public async deleteProduct(id: string): Promise<boolean> {
    if (this.pool && this.isPostgresConnected) {
      const res = await this.pool.query(`DELETE FROM products WHERE id = $1 OR slug = $1`, [id])
      this.products = this.products.filter((p) => p.id !== id && p.slug !== id)
      this.saveToFile()
      return (res.rowCount || 0) > 0
    }

    const prevLen = this.products.length
    this.products = this.products.filter((p) => p.id !== id && p.slug !== id)
    this.saveToFile()
    return this.products.length < prevLen
  }

  // ----------------------------------------------------------------------------
  // Categories
  // ----------------------------------------------------------------------------
  public async getCategories(): Promise<DBCategory[]> {
    if (this.pool && this.isPostgresConnected) {
      const res = await this.pool.query(
        `SELECT id, name, slug, description, image_url AS "imageUrl", display_order AS "displayOrder", is_active AS "isActive"
         FROM categories
         WHERE is_active = true
         ORDER BY display_order ASC, created_at ASC`
      )
      return res.rows
    }
    return this.categories
  }

  public async saveCategory(cat: DBCategory): Promise<DBCategory> {
    const toSave = { ...cat }

    if (this.pool && this.isPostgresConnected) {
      const slugCheck = await this.pool.query(
        `SELECT id FROM categories WHERE slug = $1 AND id <> $2 LIMIT 1`,
        [toSave.slug, toSave.id]
      )
      if (slugCheck.rows.length > 0) {
        toSave.slug = `${toSave.slug}-${Date.now().toString().slice(-4)}`
      }

      const res = await this.pool.query(
        `INSERT INTO categories (id, name, slug, description, image_url, display_order, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           slug = EXCLUDED.slug,
           description = EXCLUDED.description,
           image_url = EXCLUDED.image_url,
           display_order = EXCLUDED.display_order,
           is_active = EXCLUDED.is_active
         RETURNING id, name, slug, description, image_url AS "imageUrl", display_order AS "displayOrder", is_active AS "isActive"`,
        [
          toSave.id,
          toSave.name,
          toSave.slug,
          toSave.description || '',
          toSave.imageUrl || '',
          toSave.displayOrder || 0,
          toSave.isActive ?? true,
        ]
      )
      const saved = res.rows[0]
      const idx = this.categories.findIndex((c) => c.id === saved.id)
      if (idx >= 0) this.categories[idx] = saved
      else this.categories.push(saved)
      this.saveToFile()
      return saved
    }

    const slugTaken = this.categories.some((c) => c.slug === toSave.slug && c.id !== toSave.id)
    if (slugTaken) {
      toSave.slug = `${toSave.slug}-${Date.now().toString().slice(-4)}`
    }

    const idx = this.categories.findIndex((c) => c.id === toSave.id)
    if (idx >= 0) {
      this.categories[idx] = { ...this.categories[idx], ...toSave }
    } else {
      this.categories.push(toSave)
    }
    this.saveToFile()
    return toSave
  }

  public async deleteCategory(id: string): Promise<boolean> {
    if (this.pool && this.isPostgresConnected) {
      const res = await this.pool.query(`DELETE FROM categories WHERE id = $1 OR slug = $1`, [id])
      this.categories = this.categories.filter((c) => c.id !== id && c.slug !== id)
      this.saveToFile()
      return (res.rowCount || 0) > 0
    }

    const prevLen = this.categories.length
    this.categories = this.categories.filter((c) => c.id !== id && c.slug !== id)
    this.saveToFile()
    return this.categories.length < prevLen
  }

  // ----------------------------------------------------------------------------
  // Orders
  // ----------------------------------------------------------------------------
  public async getOrders(): Promise<DBOrder[]> {
    if (this.pool && this.isPostgresConnected) {
      try {
        const res = await this.pool.query(
          `SELECT id, order_number AS "orderNumber", user_id AS "userId", status,
                  payment_method AS "paymentMethod", payment_status AS "paymentStatus",
                  currency, subtotal_inr AS "subtotalINR", discount_inr AS "discountINR",
                  shipping_fee_inr AS "shippingFeeINR", cod_charge_inr AS "codChargeINR",
                  total_inr AS "totalINR", shipping_address AS "shippingAddress", items,
                  notes, awb_code AS "awbCode", courier_partner AS "courierPartner",
                  created_at AS "createdAt", updated_at AS "updatedAt"
           FROM orders
           ORDER BY created_at DESC`
        )
        if (res.rows.length > 0) {
          return res.rows.map((row: any) => ({
            ...row,
            subtotalINR: Number(row.subtotalINR),
            discountINR: Number(row.discountINR),
            shippingFeeINR: Number(row.shippingFeeINR),
            codChargeINR: Number(row.codChargeINR),
            totalINR: Number(row.totalINR),
          })) as DBOrder[]
        }
      } catch (err) {
        console.warn('Postgres getOrders error, using fallback:', err)
      }
    }
    return this.orders
  }

  public async getOrderByNumber(orderNumber: string): Promise<DBOrder | undefined> {
    if (this.pool && this.isPostgresConnected) {
      try {
        const res = await this.pool.query(
          `SELECT id, order_number AS "orderNumber", user_id AS "userId", status,
                  payment_method AS "paymentMethod", payment_status AS "paymentStatus",
                  currency, subtotal_inr AS "subtotalINR", discount_inr AS "discountINR",
                  shipping_fee_inr AS "shippingFeeINR", cod_charge_inr AS "codChargeINR",
                  total_inr AS "totalINR", shipping_address AS "shippingAddress", items,
                  notes, awb_code AS "awbCode", courier_partner AS "courierPartner",
                  created_at AS "createdAt", updated_at AS "updatedAt"
           FROM orders
           WHERE order_number = $1 OR id = $1
           LIMIT 1`,
          [orderNumber]
        )
        if (res.rows.length > 0) {
          const row = res.rows[0]
          return {
            ...row,
            subtotalINR: Number(row.subtotalINR),
            discountINR: Number(row.discountINR),
            shippingFeeINR: Number(row.shippingFeeINR),
            codChargeINR: Number(row.codChargeINR),
            totalINR: Number(row.totalINR),
          } as DBOrder
        }
      } catch (err) {
        console.warn('Postgres getOrderByNumber error, using fallback:', err)
      }
    }
    return this.orders.find((o) => o.orderNumber === orderNumber || o.id === orderNumber)
  }

  public async getOrdersByCustomer(query: string): Promise<DBOrder[]> {
    const clean = query.trim()
    if (this.pool && this.isPostgresConnected) {
      try {
        const res = await this.pool.query(
          `SELECT id, order_number AS "orderNumber", user_id AS "userId", status,
                  payment_method AS "paymentMethod", payment_status AS "paymentStatus",
                  currency, subtotal_inr AS "subtotalINR", discount_inr AS "discountINR",
                  shipping_fee_inr AS "shippingFeeINR", cod_charge_inr AS "codChargeINR",
                  total_inr AS "totalINR", shipping_address AS "shippingAddress", items,
                  notes, awb_code AS "awbCode", courier_partner AS "courierPartner",
                  created_at AS "createdAt", updated_at AS "updatedAt"
           FROM orders
           WHERE user_id = $1 OR (shipping_address->>'phone') = $1 OR order_number = $1
           ORDER BY created_at DESC`,
          [clean]
        )
        if (res.rows.length > 0) {
          return res.rows.map((row: any) => ({
            ...row,
            subtotalINR: Number(row.subtotalINR),
            discountINR: Number(row.discountINR),
            shippingFeeINR: Number(row.shippingFeeINR),
            codChargeINR: Number(row.codChargeINR),
            totalINR: Number(row.totalINR),
          })) as DBOrder[]
        }
      } catch (err) {
        console.warn('Postgres getOrdersByCustomer error, using fallback:', err)
      }
    }
    return this.orders.filter(
      (o) => o.userId === clean || o.shippingAddress?.phone === clean || o.orderNumber === clean
    )
  }

  public async createOrder(order: DBOrder): Promise<DBOrder> {
    this.orders.unshift(order)
    this.saveToFile()

    if (this.pool && this.isPostgresConnected) {
      try {
        await this.pool.query(
          `INSERT INTO orders (
            id, order_number, user_id, status, payment_method, payment_status,
            currency, subtotal_inr, discount_inr, shipping_fee_inr, cod_charge_inr,
            total_inr, shipping_address, items, notes, awb_code, courier_partner,
            created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            payment_status = EXCLUDED.payment_status,
            updated_at = NOW()`,
          [
            order.id,
            order.orderNumber,
            order.userId || null,
            order.status,
            order.paymentMethod,
            order.paymentStatus,
            order.currency || 'INR',
            order.subtotalINR,
            order.discountINR || 0,
            order.shippingFeeINR || 0,
            order.codChargeINR || 0,
            order.totalINR,
            JSON.stringify(order.shippingAddress),
            JSON.stringify(order.items),
            order.notes || null,
            order.awbCode || null,
            order.courierPartner || null,
            order.createdAt,
            order.updatedAt,
          ]
        )
      } catch (err) {
        console.warn('Postgres createOrder error, saved in fallback store:', err)
      }
    }
    return order
  }

  public async updateOrderStatus(
    orderNumber: string,
    status: DBOrder['status'],
    details?: { awbCode?: string; courierPartner?: DBOrder['courierPartner']; paymentStatus?: DBOrder['paymentStatus'] }
  ): Promise<DBOrder | undefined> {
    let order = this.orders.find((o) => o.orderNumber === orderNumber || o.id === orderNumber)
    if (order) {
      order.status = status
      order.updatedAt = new Date().toISOString()
      if (details?.awbCode) order.awbCode = details.awbCode
      if (details?.courierPartner) order.courierPartner = details.courierPartner
      if (details?.paymentStatus) order.paymentStatus = details.paymentStatus
      this.saveToFile()
    }

    if (this.pool && this.isPostgresConnected) {
      try {
        await this.pool.query(
          `UPDATE orders
           SET status = $1,
               awb_code = COALESCE($2, awb_code),
               courier_partner = COALESCE($3, courier_partner),
               payment_status = COALESCE($4, payment_status),
               updated_at = NOW()
           WHERE order_number = $5 OR id = $5`,
          [status, details?.awbCode || null, details?.courierPartner || null, details?.paymentStatus || null, orderNumber]
        )
        if (!order) {
          order = await this.getOrderByNumber(orderNumber)
        }
      } catch (err) {
        console.warn('Postgres updateOrderStatus error:', err)
      }
    }
    return order
  }

  // ----------------------------------------------------------------------------
  // Customer Cart (Persistent Across Sessions & Devices)
  // ----------------------------------------------------------------------------
  public async getCart(userId: string): Promise<{ items: any[]; coupon: any } | null> {
    if (this.pool && this.isPostgresConnected) {
      try {
        const res = await this.pool.query(
          'SELECT items, coupon FROM customer_carts WHERE user_id = $1 LIMIT 1',
          [userId]
        )
        if (res.rows.length > 0) {
          return {
            items: res.rows[0].items || [],
            coupon: res.rows[0].coupon || null,
          }
        }
      } catch (err) {
        console.warn('Postgres getCart error, using fallback:', err)
      }
    }
    const local = this.carts[userId]
    return local ? { items: local.items, coupon: local.coupon } : null
  }

  public async saveCart(userId: string, items: any[], coupon: any = null): Promise<void> {
    const updatedAt = new Date().toISOString()
    this.carts[userId] = { items, coupon, updatedAt }
    this.saveToFile()

    if (this.pool && this.isPostgresConnected) {
      try {
        await this.pool.query(
          `INSERT INTO customer_carts (user_id, items, coupon, updated_at)
           VALUES ($1, $2, $3, NOW())
           ON CONFLICT (user_id)
           DO UPDATE SET items = EXCLUDED.items, coupon = EXCLUDED.coupon, updated_at = NOW()`,
          [userId, JSON.stringify(items), coupon ? JSON.stringify(coupon) : null]
        )
      } catch (err) {
        console.warn('Postgres saveCart error:', err)
      }
    }
  }

  public async clearCart(userId: string): Promise<void> {
    delete this.carts[userId]
    this.saveToFile()

    if (this.pool && this.isPostgresConnected) {
      try {
        await this.pool.query('DELETE FROM customer_carts WHERE user_id = $1', [userId])
      } catch (err) {
        console.warn('Postgres clearCart error:', err)
      }
    }
  }

  // ----------------------------------------------------------------------------
  // Admin Users & Auth
  // ----------------------------------------------------------------------------
  public async getAdminByEmail(email: string): Promise<DBAdminUser | undefined> {
    return this.adminUsers.find((u) => u.email.toLowerCase() === email.toLowerCase())
  }

  public async getAdminById(id: string): Promise<DBAdminUser | undefined> {
    return this.adminUsers.find((u) => u.id === id)
  }

  public async getAllAdmins(): Promise<DBAdminUser[]> {
    return this.adminUsers
  }

  public async saveAdminUser(user: DBAdminUser): Promise<DBAdminUser> {
    const idx = this.adminUsers.findIndex((u) => u.id === user.id)
    if (idx >= 0) {
      this.adminUsers[idx] = user
    } else {
      this.adminUsers.push(user)
    }
    this.saveToFile()
    return user
  }

  public async deleteAdminUser(id: string): Promise<boolean> {
    const prev = this.adminUsers.length
    this.adminUsers = this.adminUsers.filter((u) => u.id !== id)
    this.saveToFile()
    return this.adminUsers.length < prev
  }

  // ----------------------------------------------------------------------------
  // Site Settings & Visual Homepage CMS
  // ----------------------------------------------------------------------------
  public async getSettings(): Promise<DBSiteSettings> {
    if (
      !this.siteSettings.announcementText ||
      this.siteSettings.announcementText.includes('A4 Frames') ||
      this.siteSettings.announcementText.includes('Deep Black') ||
      this.siteSettings.announcementText.includes('WELCOME10') ||
      this.siteSettings.announcementText.includes('Pan-India')
    ) {
      this.siteSettings.announcementText = 'Free Shipping Above ₹999'
      this.saveToFile()
    }
    return this.siteSettings
  }

  public async updateSettings(newSettings: Partial<DBSiteSettings>): Promise<DBSiteSettings> {
    this.siteSettings = {
      ...this.siteSettings,
      ...newSettings,
      updatedAt: new Date().toISOString(),
    }
    this.saveToFile()
    return this.siteSettings
  }

  public async getHomepageSections(): Promise<DBHomepageSection[]> {
    return this.homepageSections.sort((a, b) => a.order - b.order)
  }

  public async getDraftHomepageSections(): Promise<DBHomepageSection[]> {
    return this.draftHomepageSections.sort((a, b) => a.order - b.order)
  }

  public async updateDraftHomepageSections(sections: DBHomepageSection[]): Promise<void> {
    this.draftHomepageSections = sections
    this.saveToFile()
  }

  public async publishDraftHomepage(): Promise<void> {
    this.homepageSections = [...this.draftHomepageSections]
    this.siteSettings = { ...this.draftSiteSettings, updatedAt: new Date().toISOString() }
    this.saveToFile()
  }

  // ----------------------------------------------------------------------------
  // Audit Logs
  // ----------------------------------------------------------------------------
  public async saveAuditLog(log: DBAuditLog): Promise<void> {
    this.auditLogs.unshift(log)
    if (this.auditLogs.length > 500) this.auditLogs.pop()
    this.saveToFile()
  }

  public async getAuditLogs(): Promise<DBAuditLog[]> {
    return this.auditLogs
  }

  // ----------------------------------------------------------------------------
  // OTP Verification Datastore (PostgreSQL + Multi-Instance Fallback)
  // ----------------------------------------------------------------------------
  public async saveOtp(
    phone: string,
    record: { phone: string; code: string; purpose: string; expiresAt: number; attempts: number }
  ): Promise<void> {
    this.otps[phone] = record
    this.saveToFile()

    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO otp_records (phone, code, purpose, expires_at, attempts, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW())
           ON CONFLICT (phone) DO UPDATE SET
             code = EXCLUDED.code,
             purpose = EXCLUDED.purpose,
             expires_at = EXCLUDED.expires_at,
             attempts = EXCLUDED.attempts,
             updated_at = NOW()`,
          [phone, record.code, record.purpose, record.expiresAt, record.attempts]
        )
      } catch (err) {
        console.warn('Postgres saveOtp failed, using fallback store:', err)
      }
    }
  }

  public async getOtp(
    phone: string
  ): Promise<{ phone: string; code: string; purpose: string; expiresAt: number; attempts: number } | null> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          'SELECT phone, code, purpose, expires_at, attempts FROM otp_records WHERE phone = $1',
          [phone]
        )
        if (res.rows && res.rows.length > 0) {
          const row = res.rows[0]
          return {
            phone: row.phone,
            code: row.code,
            purpose: row.purpose,
            expiresAt: Number(row.expires_at),
            attempts: Number(row.attempts || 0),
          }
        }
      } catch (err) {
        console.warn('Postgres getOtp failed, checking fallback store:', err)
      }
    }

    this.loadFromFile()
    return this.otps[phone] || null
  }

  public async deleteOtp(phone: string): Promise<void> {
    delete this.otps[phone]
    this.saveToFile()

    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query('DELETE FROM otp_records WHERE phone = $1', [phone])
      } catch (err) {
        console.warn('Postgres deleteOtp failed:', err)
      }
    }
  }

  public async saveEmailOtp(
    email: string,
    record: { phone: string; code: string; purpose: string; expiresAt: number; attempts: number }
  ): Promise<void> {
    const cleanEmail = email.trim().toLowerCase()
    const key = `email:${cleanEmail}`
    this.otps[key] = record
    this.saveToFile()

    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO email_otp_records (email, code, purpose, expires_at, attempts, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW())
           ON CONFLICT (email) DO UPDATE SET
             code = EXCLUDED.code,
             purpose = EXCLUDED.purpose,
             expires_at = EXCLUDED.expires_at,
             attempts = EXCLUDED.attempts,
             updated_at = NOW()`,
          [cleanEmail, record.code, record.purpose, record.expiresAt, record.attempts]
        )
      } catch (err) {
        console.warn('Postgres saveEmailOtp failed, using fallback store:', err)
      }
    }
  }

  public async getEmailOtp(
    email: string
  ): Promise<{ phone: string; code: string; purpose: string; expiresAt: number; attempts: number } | null> {
    const cleanEmail = email.trim().toLowerCase()
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          'SELECT email, code, purpose, expires_at, attempts FROM email_otp_records WHERE email = $1',
          [cleanEmail]
        )
        if (res.rows && res.rows.length > 0) {
          const row = res.rows[0]
          return {
            phone: row.email,
            code: row.code,
            purpose: row.purpose,
            expiresAt: Number(row.expires_at),
            attempts: Number(row.attempts) || 0,
          }
        }
      } catch (err) {
        console.warn('Postgres getEmailOtp failed, checking fallback store:', err)
      }
    }

    this.loadFromFile()
    return this.otps[`email:${cleanEmail}`] || null
  }

  public async deleteEmailOtp(email: string): Promise<void> {
    const cleanEmail = email.trim().toLowerCase()
    delete this.otps[`email:${cleanEmail}`]
    this.saveToFile()

    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query('DELETE FROM email_otp_records WHERE email = $1', [cleanEmail])
      } catch (err) {
        console.warn('Postgres deleteEmailOtp failed:', err)
      }
    }
  }

  // ----------------------------------------------------------------------------
  // Registered Customers & Patrons
  // ----------------------------------------------------------------------------
  public async upsertCustomerByEmail(input: {
    name?: string
    email: string
    phone?: string
  }): Promise<DBCustomer | null> {
    const cleanEmail = input.email.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return null

    const cleanedPhone = (input.phone || '').replace(/\D/g, '').slice(-10)
    if (cleanedPhone.length === 10) {
      return this.upsertCustomer({
        name: input.name,
        email: cleanEmail,
        phone: cleanedPhone,
        isPhoneVerified: false,
      })
    }

    const emailHash = crypto.createHash('sha256').update(cleanEmail).digest('hex').slice(0, 12)
    const syntheticPhone = `em-${emailHash}`
    const defaultName = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'Customer'
    const now = new Date().toISOString()

    const existing = this.customers.find((c) => c.email.toLowerCase() === cleanEmail)
    let saved: DBCustomer
    if (existing) {
      if (input.name && input.name.trim()) existing.name = input.name.trim()
      existing.lastLoginAt = now
      saved = existing
    } else {
      saved = {
        id: `usr-em-${emailHash}`,
        name: input.name?.trim() || defaultName,
        email: cleanEmail,
        phone: syntheticPhone,
        isPhoneVerified: false,
        lastLoginAt: now,
        createdAt: now,
      }
      this.customers.unshift(saved)
    }
    this.saveToFile()

    if (this.isPostgresConnected && this.pool) {
      try {
        const existingPg = await this.pool.query(
          `SELECT id, name, email, phone, is_phone_verified AS "isPhoneVerified", last_login_at AS "lastLoginAt", created_at AS "createdAt"
           FROM customers WHERE LOWER(email) = LOWER($1) LIMIT 1`,
          [cleanEmail]
        )
        if (existingPg.rows && existingPg.rows.length > 0) {
          const row = existingPg.rows[0] as DBCustomer
          const updated = await this.pool.query(
            `UPDATE customers SET name = COALESCE(NULLIF($2, ''), name), last_login_at = NOW()
             WHERE id = $1
             RETURNING id, name, email, phone, is_phone_verified AS "isPhoneVerified", last_login_at AS "lastLoginAt", created_at AS "createdAt"`,
            [row.id, input.name?.trim() || '']
          )
          return (updated.rows[0] || row) as DBCustomer
        }

        const inserted = await this.pool.query(
          `INSERT INTO customers (id, name, email, phone, is_phone_verified, last_login_at, created_at)
           VALUES ($1, $2, $3, $4, FALSE, NOW(), NOW())
           ON CONFLICT (phone) DO UPDATE SET
             name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
             last_login_at = NOW()
           RETURNING id, name, email, phone, is_phone_verified AS "isPhoneVerified", last_login_at AS "lastLoginAt", created_at AS "createdAt"`,
          [saved.id, saved.name, cleanEmail, syntheticPhone]
        )
        if (inserted.rows && inserted.rows[0]) {
          return inserted.rows[0] as DBCustomer
        }
      } catch (err) {
        console.warn('Postgres upsertCustomerByEmail error, using fallback:', err)
      }
    }

    return saved
  }
  public async upsertCustomer(input: {
    id?: string
    name?: string
    email?: string
    phone: string
    isPhoneVerified?: boolean
  }): Promise<DBCustomer | null> {
    const cleanPhone = input.phone.replace(/\D/g, '').slice(-10)
    if (cleanPhone.length !== 10) return null

    const now = new Date().toISOString()
    const isPlaceholderName = !input.name || input.name.startsWith('Customer (+91')
    const isPlaceholderEmail = !input.email || input.email.endsWith('@customer.yourframies.com')

    const existing = this.customers.find((c) => c.phone === cleanPhone)
    let saved: DBCustomer
    if (existing) {
      if (!isPlaceholderName && input.name) existing.name = input.name.trim()
      if (!isPlaceholderEmail && input.email) existing.email = input.email.trim().toLowerCase()
      if (input.isPhoneVerified !== undefined) existing.isPhoneVerified = input.isPhoneVerified
      existing.lastLoginAt = now
      saved = existing
    } else {
      saved = {
        id: input.id || `usr-${cleanPhone}`,
        name: input.name?.trim() || `Customer (+91 ${cleanPhone.slice(-4)})`,
        email: input.email?.trim().toLowerCase() || `${cleanPhone}@customer.yourframies.com`,
        phone: cleanPhone,
        isPhoneVerified: input.isPhoneVerified ?? true,
        lastLoginAt: now,
        createdAt: now,
      }
      this.customers.unshift(saved)
    }
    this.saveToFile()

    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `INSERT INTO customers (id, name, email, phone, is_phone_verified, last_login_at, created_at)
           VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
           ON CONFLICT (phone) DO UPDATE SET
             name = CASE
               WHEN EXCLUDED.name NOT LIKE 'Customer (+91%' AND EXCLUDED.name <> '' THEN EXCLUDED.name
               ELSE customers.name
             END,
             email = CASE
               WHEN EXCLUDED.email NOT LIKE '%@customer.yourframies.com' AND EXCLUDED.email <> '' THEN EXCLUDED.email
               ELSE customers.email
             END,
             is_phone_verified = customers.is_phone_verified OR EXCLUDED.is_phone_verified,
             last_login_at = NOW()
           RETURNING id, name, email, phone, is_phone_verified AS "isPhoneVerified", last_login_at AS "lastLoginAt", created_at AS "createdAt"`,
          [saved.id, saved.name, saved.email, cleanPhone, saved.isPhoneVerified]
        )
        if (res.rows && res.rows[0]) {
          return res.rows[0] as DBCustomer
        }
      } catch (err) {
        console.warn('Postgres upsertCustomer error, using fallback:', err)
      }
    }

    return saved
  }

  public async getCustomers(): Promise<DBCustomer[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, name, email, phone, is_phone_verified AS "isPhoneVerified",
                  last_login_at AS "lastLoginAt", created_at AS "createdAt"
           FROM customers
           ORDER BY last_login_at DESC`
        )
        if (res.rows) {
          return res.rows as DBCustomer[]
        }
      } catch (err) {
        console.warn('Postgres getCustomers error, using fallback:', err)
      }
    }
    return this.customers
  }

  // ----------------------------------------------------------------------------
  // Customer Contact Inquiries & Newsletter Subscribers
  // ----------------------------------------------------------------------------
  public async saveInquiry(inquiry: DBContactInquiry): Promise<DBContactInquiry> {
    this.inquiries.unshift(inquiry)
    if (this.inquiries.length > 500) this.inquiries.pop()
    this.saveToFile()

    if (this.isPostgresConnected && this.pool) {
      try {
        await this.pool.query(
          `INSERT INTO contact_inquiries (id, inquiry_type, name, email, phone, message, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            inquiry.id,
            inquiry.type,
            inquiry.name || null,
            inquiry.email,
            inquiry.phone || null,
            inquiry.message || null,
            inquiry.status,
            inquiry.createdAt,
          ]
        )
      } catch (err) {
        console.warn('Postgres saveInquiry error:', err)
      }
    }
    return inquiry
  }

  public async getInquiries(): Promise<DBContactInquiry[]> {
    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `SELECT id, inquiry_type AS "type", name, email, phone, message, status, created_at AS "createdAt"
           FROM contact_inquiries
           ORDER BY created_at DESC`
        )
        if (res.rows) {
          return res.rows as DBContactInquiry[]
        }
      } catch (err) {
        console.warn('Postgres getInquiries error, using fallback:', err)
      }
    }
    return this.inquiries
  }

  public async updateInquiryStatus(
    id: string,
    status: DBContactInquiry['status']
  ): Promise<DBContactInquiry | undefined> {
    let found = this.inquiries.find((i) => i.id === id)
    if (found) {
      found.status = status
      this.saveToFile()
    }

    if (this.isPostgresConnected && this.pool) {
      try {
        const res = await this.pool.query(
          `UPDATE contact_inquiries SET status = $1 WHERE id = $2
           RETURNING id, inquiry_type AS "type", name, email, phone, message, status, created_at AS "createdAt"`,
          [status, id]
        )
        if (res.rows && res.rows[0]) {
          found = res.rows[0] as DBContactInquiry
        }
      } catch (err) {
        console.warn('Postgres updateInquiryStatus error:', err)
      }
    }
    return found
  }
}

// Global Singleton Instance
export const db = new DataStore()
