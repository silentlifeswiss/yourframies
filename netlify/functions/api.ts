import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions'
import { db } from './lib/db.ts'
import {
  authenticateAdmin,
  checkRateLimitAndLogin,
  hashPassword,
  isSmsGatewayConfigured,
  isEmailGatewayConfigured,
  sendMobileOtp,
  verifyMobileOtp,
  sendEmailCode,
  verifyEmailCode,
  sendOrderConfirmationSms,
} from './lib/auth.ts'
import { payments } from './lib/payments.ts'
import { shipping } from './lib/shipping.ts'
import {
  CreateOrderRequestSchema,
  ProductSchema,
  CategorySchema,
  AdminLoginSchema,
  PincodeCheckSchema,
  RazorpayCreateOrderSchema,
  RazorpayVerifyPaymentSchema,
  RefundRequestSchema,
  ContactInquirySchema,
  DBOrder,
  DBProduct,
  DBCategory,
  DBContactInquiry,
} from './lib/types.ts'

// Helper for CORS & JSON response
const makeResponse = (statusCode: number, data: any, extraHeaders: Record<string, string> = {}) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    ...extraHeaders,
  },
  body: JSON.stringify(data),
})

export const handler: Handler = async (event: HandlerEvent, _context?: HandlerContext) => {
  // Normalize path by stripping Netlify / function prefixes and any query string
  const rawPath = event.path
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '')
    .split('?')[0]
  const path = rawPath === '' ? '/' : rawPath
  const method = event.httpMethod.toUpperCase()
  const clientIp =
    event.headers['x-forwarded-for']?.split(',')[0].trim() ||
    event.headers['client-ip'] ||
    '127.0.0.1'

  // Pre-flight CORS
  if (method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      },
      body: '',
    }
  }

  try {
    // Ensure database connection & auto-migrations are ready on cold starts
    await db.ensureConnected()

    // ==========================================================================
    // 1. Health & Environment Status
    // ==========================================================================
    if (path === '/health' && method === 'GET') {
      return makeResponse(200, {
        status: 'ok',
        success: true,
        brand: 'Your Framies',
        currency: 'INR',
        service: 'Your Framies API',
        timestamp: new Date().toISOString(),
        database: db.getConnectionDiagnostics(),
        integrations: {
          razorpay: {
            configured: payments.isRazorpayConfigured(),
            mode: payments.isRazorpayConfigured() ? 'Live / Active API' : 'Sandbox Simulated Mode',
          },
          sms: {
            configured: isSmsGatewayConfigured(),
          },
          email: {
            configured: isEmailGatewayConfigured(),
          },
          couriers: shipping.getConnectedCouriers(),
        },
      })
    }

    // ==========================================================================
    // 2. Products & Catalog Endpoints
    // ==========================================================================
    if (path === '/products' && method === 'GET') {
      const allProducts = await db.getProducts()
      const categoryParam = event.queryStringParameters?.category

      const filtered = categoryParam
        ? allProducts.filter((p: any) => p.categoryId === categoryParam)
        : allProducts

      const cacheHeaders = {
        'Cache-Control': db.isUsingLiveDatabase()
          ? 'public, max-age=0, s-maxage=15, must-revalidate'
          : 'no-store',
      }

      return makeResponse(
        200,
        {
          success: true,
          count: filtered.length,
          data: filtered,
        },
        cacheHeaders
      )
    }

    // Single Product GET /products/:slug
    if (path.startsWith('/products/') && method === 'GET') {
      const slug = path.replace('/products/', '')
      const product = await db.getProductBySlug(slug)

      if (!product) {
        return makeResponse(404, { success: false, message: 'Product not found' }, { 'Cache-Control': 'no-store' })
      }
      return makeResponse(
        200,
        { success: true, data: product },
        {
          'Cache-Control': db.isUsingLiveDatabase()
            ? 'public, max-age=0, s-maxage=15, must-revalidate'
            : 'no-store',
        }
      )
    }

    // Categories GET /categories
    if (path === '/categories' && method === 'GET') {
      const categories = await db.getCategories()
      return makeResponse(
        200,
        { success: true, count: categories.length, data: categories },
        {
          'Cache-Control': db.isUsingLiveDatabase()
            ? 'public, max-age=0, s-maxage=15, must-revalidate'
            : 'no-store',
        }
      )
    }

    // Admin: Create Category POST /admin/categories
    if (path === '/admin/categories' && method === 'POST') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const body = JSON.parse(event.body || '{}')
      const validation = CategorySchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, errors: validation.error.format() })
      }

      const cData = validation.data
      const newCategory: DBCategory = {
        id: cData.id || `cat-${cData.slug || Date.now()}`,
        name: cData.name,
        slug: cData.slug,
        description: cData.description,
        imageUrl: cData.imageUrl,
        displayOrder: cData.displayOrder || 0,
        isActive: cData.isActive ?? true,
      }

      const saved = await db.saveCategory(newCategory)
      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'CATEGORY_CREATED',
        entityType: 'CATEGORY',
        entityId: saved.id,
        details: `Created category "${saved.name}" (${saved.slug})`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(201, { success: true, data: saved })
    }

    // Admin: Update Category PUT /admin/categories/:id
    if (path.startsWith('/admin/categories/') && method === 'PUT') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const id = path.replace('/admin/categories/', '')
      const body = JSON.parse(event.body || '{}')
      const validation = CategorySchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, errors: validation.error.format() })
      }

      const cData = validation.data
      const updatedCat: DBCategory = {
        id,
        name: cData.name,
        slug: cData.slug,
        description: cData.description,
        imageUrl: cData.imageUrl,
        displayOrder: cData.displayOrder || 0,
        isActive: cData.isActive ?? true,
      }

      const saved = await db.saveCategory(updatedCat)
      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'CATEGORY_UPDATED',
        entityType: 'CATEGORY',
        entityId: id,
        details: `Updated category "${saved.name}" (${saved.slug})`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, data: saved })
    }

    // Admin: Delete Category DELETE /admin/categories/:id
    if (path.startsWith('/admin/categories/') && method === 'DELETE') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const id = path.replace('/admin/categories/', '')
      const deleted = await db.deleteCategory(id)

      if (!deleted) {
        return makeResponse(404, { success: false, message: 'Category not found' })
      }

      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'CATEGORY_DELETED',
        entityType: 'CATEGORY',
        entityId: id,
        details: `Deleted category ID ${id}`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, message: 'Category deleted' })
    }

    // Admin: Create Product POST /admin/products
    if (path === '/admin/products' && method === 'POST') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const body = JSON.parse(event.body || '{}')
      const validation = ProductSchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, message: 'Invalid product data', errors: validation.error.format() })
      }

      const pData = validation.data
      const newProduct: DBProduct = {
        id: pData.id || `yf-${Date.now()}`,
        categoryId: pData.categoryId,
        title: pData.title,
        slug: pData.slug,
        description: pData.description,
        basePriceINR: pData.basePriceINR,
        compareAtPriceINR: pData.compareAtPriceINR || undefined,
        images: pData.images,
        availableSizes: pData.availableSizes,
        availableMouldings: pData.availableMouldings,
        isCustomizable: pData.isCustomizable,
        isActive: pData.isActive,
        stockQuantity: pData.stockQuantity,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      const saved = await db.saveProduct(newProduct)
      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'PRODUCT_CREATED',
        entityType: 'PRODUCT',
        entityId: saved.id,
        details: `Created artwork "${saved.title}" (₹${saved.basePriceINR})`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(201, { success: true, data: saved })
    }

    // Admin: Update Product PUT /admin/products/:id
    if (path.startsWith('/admin/products/') && method === 'PUT') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const id = decodeURIComponent(path.replace('/admin/products/', ''))
      const body = JSON.parse(event.body || '{}')
      const validation = ProductSchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, message: 'Invalid product data', errors: validation.error.format() })
      }

      const existing = await db.getProductBySlug(id)
      const pData = validation.data
      const updatedProduct: DBProduct = {
        id: existing?.id || id,
        categoryId: pData.categoryId ?? existing?.categoryId,
        title: pData.title,
        slug: pData.slug,
        description: pData.description,
        basePriceINR: pData.basePriceINR,
        compareAtPriceINR: pData.compareAtPriceINR || undefined,
        images: pData.images,
        availableSizes: pData.availableSizes,
        availableMouldings: pData.availableMouldings,
        isCustomizable: pData.isCustomizable,
        isActive: pData.isActive,
        stockQuantity: pData.stockQuantity,
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      const saved = await db.saveProduct(updatedProduct)
      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: existing ? 'PRODUCT_UPDATED' : 'PRODUCT_CREATED',
        entityType: 'PRODUCT',
        entityId: saved.id,
        details: `${existing ? 'Updated' : 'Created'} artwork "${saved.title}"`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, data: saved })
    }

    // Admin: Delete Product DELETE /admin/products/:id
    if (path.startsWith('/admin/products/') && method === 'DELETE') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const id = path.replace('/admin/products/', '')
      const deleted = await db.deleteProduct(id)

      if (!deleted) {
        return makeResponse(404, { success: false, message: 'Product not found' })
      }

      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'PRODUCT_DELETED',
        entityType: 'PRODUCT',
        entityId: id,
        details: `Deleted product ID ${id}`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, message: 'Product deleted' })
    }

    // ==========================================================================
    // 3. Homepage & Visual CMS Settings Endpoints
    // ==========================================================================
    if (path === '/homepage' && method === 'GET') {
      const sections = await db.getHomepageSections()
      const settings = await db.getSettings()
      return makeResponse(200, { success: true, data: { sections, settings } })
    }

    if (path === '/settings' && method === 'GET') {
      const settings = await db.getSettings()
      return makeResponse(200, { success: true, data: settings })
    }

    if (path === '/admin/homepage/draft' && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const sections = await db.getDraftHomepageSections()
      const settings = await db.getSettings()
      return makeResponse(200, { success: true, data: { sections, settings } })
    }

    if (path === '/admin/homepage/sections' && method === 'PUT') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const { sections } = JSON.parse(event.body || '{}')
      if (!Array.isArray(sections)) {
        return makeResponse(400, { success: false, message: 'Sections array required' })
      }

      await db.updateDraftHomepageSections(sections)
      return makeResponse(200, { success: true, message: 'Draft sections updated' })
    }

    if (path === '/admin/homepage/publish' && method === 'POST') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      await db.publishDraftHomepage()
      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'HOMEPAGE_PUBLISHED',
        entityType: 'HOMEPAGE',
        details: 'Published visual homepage drafts to live storefront',
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, message: 'Homepage changes are now live!' })
    }

    if (path === '/admin/settings' && method === 'PUT') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const body = JSON.parse(event.body || '{}')
      const updated = await db.updateSettings(body)

      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'SETTINGS_UPDATED',
        entityType: 'SITE_SETTINGS',
        details: `Updated store brand name: "${updated.brandName}"`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, data: updated })
    }

    // ==========================================================================
    // 4. Orders & Checkout Endpoints
    // ==========================================================================
    if (path === '/orders' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      const validation = CreateOrderRequestSchema.safeParse(body)
      if (!validation.success) {
        const errorDetails = validation.error.issues
          .map((e: any) => `${e.path.join('.') || 'field'}: ${e.message}`)
          .join(', ')
        console.warn('Order validation failed:', errorDetails)
        return makeResponse(400, {
          success: false,
          message: `Please review order details: ${errorDetails}`,
          errors: validation.error.format(),
        })
      }

      const {
        userId,
        items,
        shippingAddress,
        paymentMethod,
        notes,
        couponCode,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      } = validation.data

      // Server-Side PIN Serviceability Verification (fast synchronous postal check; Shadowfax booking follows)
      const pinCheck = await shipping.checkPincode(shippingAddress.pincode, paymentMethod === 'COD', false)
      if (!pinCheck.isServiceable) {
        return makeResponse(400, {
          success: false,
          message: `The entered PIN code (${shippingAddress.pincode}) is currently unserviceable by our courier partners. Please check your 6-digit PIN code.`,
        })
      }

      // Auto-fill city and state from PIN check if not provided
      if (!shippingAddress.city || shippingAddress.city.trim() === '') {
        shippingAddress.city = pinCheck.city || 'Metro Area'
      }
      if (!shippingAddress.state || shippingAddress.state.trim() === '') {
        shippingAddress.state = pinCheck.state || 'India'
      }

      // Server-Side Price Verification in parallel (NEVER trust frontend price totals!)
      const uniqueProductIds = Array.from(
        new Set(items.map((i) => i.productId).filter((id): id is string => Boolean(id)))
      )
      const fetchedProducts = await Promise.all(
        uniqueProductIds.map((id) => db.getProductBySlug(id).catch(() => undefined))
      )
      const productMap = new Map<string, any>()
      uniqueProductIds.forEach((id, idx) => {
        if (fetchedProducts[idx]) productMap.set(id, fetchedProducts[idx])
      })

      let subtotalINR = 0
      const validatedItems = []

      for (const item of items) {
        // Look up true base price from pre-fetched map
        const catalogProduct = item.productId ? productMap.get(item.productId) || null : null
        const verifiedBasePrice = catalogProduct ? catalogProduct.basePriceINR : item.priceINR

        let sizeAddon = 0
        if (item.customization?.frameSize === '12x18') sizeAddon = 300
        if (item.customization?.frameSize === '16x24') sizeAddon = 700
        if (item.customization?.frameSize === '20x30') sizeAddon = 1200
        if (item.customization?.frameSize === '24x36') sizeAddon = 1800

        const glassAddon = item.customization?.glassType === 'Anti-Glare UV Glass' ? 350 : 0
        const itemUnitPrice = verifiedBasePrice + sizeAddon + glassAddon

        subtotalINR += itemUnitPrice * item.quantity

        validatedItems.push({
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          orderId: '',
          productId: item.productId,
          title: item.title,
          priceINR: itemUnitPrice,
          quantity: item.quantity,
          customization: {
            ...(item.customization || {
              frameSize: 'A4',
              moulding: 'Deep Black',
              glassType: 'Acrylic Glaze',
            }),
            photoUrl: item.customization?.photoUrl || catalogProduct?.images?.[0],
          },
        })
      }

      // Discount & coupon rules (must match CartContext pricing rules)
      const normalizedCoupon = couponCode?.trim().toUpperCase() || ''
      let discountINR = 0
      if (normalizedCoupon === 'WELCOME10' || normalizedCoupon === 'FIRST10') {
        discountINR = Math.round(subtotalINR * 0.1)
      } else if (normalizedCoupon === 'FRAMIES100' && subtotalINR >= 499) {
        discountINR = 100
      } else if (normalizedCoupon === 'FRAMIES50') {
        discountINR = Math.min(50, subtotalINR)
      }

      // Shipping rate calculation (waive delivery fee when FREESHIP coupon is active)
      const rateCalc = shipping.calculateShippingRate(
        validatedItems.map((i) => ({ frameSize: i.customization?.frameSize, quantity: i.quantity })),
        subtotalINR,
        shippingAddress.pincode
      )
      const shippingFeeINR = normalizedCoupon === 'FREESHIP' ? 0 : rateCalc.shippingFeeINR

      // COD Handling validation
      let codChargeINR = 0
      if (paymentMethod === 'COD') {
        const codCheck = payments.validateCodEligibility(shippingAddress.pincode, subtotalINR)
        if (!codCheck.eligible) {
          return makeResponse(400, { success: false, message: codCheck.message })
        }
        codChargeINR = codCheck.feeINR
      }

      // For Prepaid Razorpay: enforce cryptographic verification before order is saved
      let paymentStatus: 'PENDING' | 'CAPTURED' = 'PENDING'
      if (paymentMethod === 'PREPAID_RAZORPAY') {
        if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
          return makeResponse(400, {
            success: false,
            message: 'Razorpay payment confirmation is required before placing a prepaid order.',
          })
        }

        const verifyResult = payments.verifySignature(
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature
        )

        if (!verifyResult.isValid) {
          return makeResponse(400, {
            success: false,
            message: 'Cryptographic signature verification failed: untrusted payment attempt.',
          })
        }

        paymentStatus = 'CAPTURED'
      }

      const totalINR = subtotalINR - discountINR + shippingFeeINR + codChargeINR
      const orderNumber = `YF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`

      // Place shipment on Shadowfax 360 before DB insert so everything persists in a single DB write
      let bookedAwb: string | undefined
      let bookedCourier: DBOrder['courierPartner'] = 'SHADOWFAX'
      let bookedTrackingUrl: string | undefined
      try {
        const booking = await shipping.bookShipment({
          orderNumber,
          shippingAddress,
          totalINR,
          isCod: paymentMethod === 'COD',
          items: validatedItems.map((i) => ({
            title: i.title,
            quantity: i.quantity,
            frameSize: i.customization?.frameSize,
          })),
        })
        if (booking.awbCode) {
          bookedAwb = booking.awbCode
          bookedCourier = booking.courierPartner
          bookedTrackingUrl = booking.trackingUrl
        }
      } catch (bookErr) {
        console.warn('Automatic Shadowfax 360 booking error:', bookErr)
      }

      const newOrder: DBOrder = {
        id: `ord-${Date.now()}`,
        orderNumber,
        userId: userId || undefined,
        status: 'CONFIRMED',
        paymentMethod,
        paymentStatus,
        currency: 'INR',
        subtotalINR,
        discountINR,
        shippingFeeINR,
        codChargeINR,
        totalINR,
        shippingAddress,
        items: validatedItems,
        notes,
        awbCode: bookedAwb,
        courierPartner: bookedCourier,
        razorpayOrderId: razorpayOrderId || undefined,
        razorpayPaymentId: razorpayPaymentId || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      let savedOrder = await db.createOrder(newOrder)
      if (bookedTrackingUrl) {
        savedOrder = { ...savedOrder, trackingUrl: bookedTrackingUrl }
      }

      // Persist customer profile from checkout details for Admin Customers directory
      db.upsertCustomer({
        id: userId || `usr-${shippingAddress.phone.replace(/\D/g, '').slice(-10)}`,
        name: shippingAddress.fullName,
        email: shippingAddress.email || undefined,
        phone: shippingAddress.phone,
        isPhoneVerified: false,
      }).catch((e) => console.warn('Checkout customer upsert warning:', e))

      // Automatic Order Confirmation SMS via Shadowfax 360 & SMS Gateway
      sendOrderConfirmationSms(savedOrder).catch((e) => console.warn('Order SMS background dispatch error:', e))

      return makeResponse(201, { success: true, data: savedOrder })
    }

    // Customer/Public: List Customer Orders GET /orders?phone=... or ?userId=...
    if (path === '/orders' && method === 'GET') {
      const phone = event.queryStringParameters?.phone
      const userId = event.queryStringParameters?.userId
      const query = phone || userId

      if (!query) {
        return makeResponse(400, { success: false, message: 'phone or userId query parameter is required' })
      }

      const orders = await db.getOrdersByCustomer(query)
      return makeResponse(200, { success: true, count: orders.length, data: orders })
    }

    // Public: Track Order GET /orders/:orderNumber
    if (path.startsWith('/orders/') && method === 'GET') {
      const orderNumber = path.replace('/orders/', '')
      const order = await db.getOrderByNumber(orderNumber)

      if (!order) {
        return makeResponse(404, { success: false, message: 'Order not found' })
      }
      return makeResponse(200, { success: true, data: order })
    }

    // Public: Live Real-Time Order & Logistics Tracking POST /shipping/track-order
    if (path === '/shipping/track-order' && method === 'POST') {
      const { query } = JSON.parse(event.body || '{}')
      const clean = (query || '').toString().trim()
      if (!clean) {
        return makeResponse(400, { success: false, message: 'Please provide an order number or mobile number to track.' })
      }

      // Check if direct orderNumber / ID
      let order = await db.getOrderByNumber(clean)
      let customerOrders: DBOrder[] = []

      // If not direct order match, check by phone / customer identifier
      if (!order) {
        customerOrders = await db.getOrdersByCustomer(clean)
        if (customerOrders.length > 0) {
          order = customerOrders[0] // Primary latest order
        }
      }

      if (!order) {
        return makeResponse(404, {
          success: false,
          message: `No active order found matching "${clean}". Please verify your order number (e.g. YF-2026-1042) or registered phone.`,
        })
      }

      // If AWB code or courier partner exists, fetch live transit scans
      let trackingEvents: any = null
      if (order.awbCode) {
        try {
          trackingEvents = await shipping.getTrackingEvents(order.awbCode, order.courierPartner)
        } catch (err) {
          console.warn('Courier live track lookup failed:', err)
        }
      }

      return makeResponse(200, {
        success: true,
        data: {
          order,
          additionalOrders: customerOrders.length > 1 ? customerOrders.slice(1) : [],
          tracking: trackingEvents,
        },
      })
    }

    // Admin: List Orders GET /admin/orders
    if (path === '/admin/orders' && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER', 'SUPPORT'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const orders = await db.getOrders()
      return makeResponse(200, { success: true, count: orders.length, data: orders })
    }

    // Admin: Update Order Status PUT /admin/orders/:orderNumber/status
    if (path.startsWith('/admin/orders/') && path.endsWith('/status') && method === 'PUT') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const orderNumber = path.replace('/admin/orders/', '').replace('/status', '')
      const { status, awbCode, courierPartner, paymentStatus } = JSON.parse(event.body || '{}')

      if (status === 'CANCELLED') {
        const existingOrder = await db.getOrderByNumber(orderNumber)
        if (existingOrder?.awbCode && existingOrder.courierPartner === 'SHADOWFAX') {
          await shipping.cancelShipment(existingOrder.awbCode, 'Order cancelled from admin dashboard')
        }
      }

      const updated = await db.updateOrderStatus(orderNumber, status, {
        awbCode,
        courierPartner,
        paymentStatus,
      })

      if (!updated) {
        return makeResponse(404, { success: false, message: 'Order not found' })
      }

      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'ORDER_STATUS_CHANGED',
        entityType: 'ORDER',
        entityId: orderNumber,
        details: `Changed order status to ${status}${awbCode ? ` (AWB: ${awbCode})` : ''}`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, data: updated })
    }

    // ==========================================================================
    // 5. Payments & Razorpay Endpoints
    // ==========================================================================
    if (path === '/payments/razorpay/create-order' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      const validation = RazorpayCreateOrderSchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, errors: validation.error.format() })
      }

      const { amountINR, receipt, orderNumber } = validation.data
      const rzpResult = await payments.createRazorpayOrder(amountINR, receipt || `rcpt_${Date.now()}`, {
        orderNumber: orderNumber || '',
      })

      if (!rzpResult.success) {
        return makeResponse(400, { success: false, message: rzpResult.message })
      }

      return makeResponse(200, {
        success: true,
        data: rzpResult.data,
        keyId: payments.getKeyId(),
      })
    }

    if (path === '/payments/razorpay/verify' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      const validation = RazorpayVerifyPaymentSchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, errors: validation.error.format() })
      }

      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderNumber } =
        validation.data

      const verifyResult = payments.verifySignature(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      )

      if (!verifyResult.isValid) {
        return makeResponse(400, {
          success: false,
          verified: false,
          message: 'Cryptographic signature verification failed: payment untrusted',
        })
      }

      // Update Order Payment Status in database
      if (orderNumber) {
        await db.updateOrderStatus(orderNumber, 'CONFIRMED', { paymentStatus: 'CAPTURED' })
      }

      return makeResponse(200, {
        success: true,
        verified: true,
        paymentId: razorpay_payment_id,
      })
    }

    // Admin: Process Refund POST /admin/payments/refund
    if (path === '/admin/payments/refund' && method === 'POST') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const body = JSON.parse(event.body || '{}')
      const validation = RefundRequestSchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, errors: validation.error.format() })
      }

      const { paymentId, amountINR, reason } = validation.data
      const refundResult = await payments.processRefund(paymentId, amountINR, reason)

      if (!refundResult.success) {
        return makeResponse(400, { success: false, message: refundResult.message })
      }

      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'REFUND_PROCESSED',
        entityType: 'PAYMENT',
        entityId: paymentId,
        details: `Issued refund of ₹${amountINR}. Reason: ${reason}`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, data: refundResult.data })
    }

    // ==========================================================================
    // 6. Shipping & Logistics Endpoints
    // ==========================================================================
    if (path === '/shipping/check-pincode' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      const validation = PincodeCheckSchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, errors: validation.error.format() })
      }

      const { pincode, isCod } = validation.data
      const result = await shipping.checkPincode(pincode, isCod)
      return makeResponse(200, { success: true, data: result })
    }

    if (path === '/shipping/calculate-rates' && method === 'POST') {
      const { items, subtotalINR, pincode } = JSON.parse(event.body || '{}')
      const rates = shipping.calculateShippingRate(items || [], subtotalINR || 0, pincode || '560001')
      return makeResponse(200, { success: true, data: rates })
    }

    // Admin: List Connected Couriers GET /admin/shipping/couriers
    if (path === '/admin/shipping/couriers' && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })
      return makeResponse(200, { success: true, data: shipping.getConnectedCouriers() })
    }

    // Admin: Book Courier Shipment POST /admin/shipping/book-shipment
    if (path === '/admin/shipping/book-shipment' && method === 'POST') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const { orderNumber } = JSON.parse(event.body || '{}')
      const order = await db.getOrderByNumber(orderNumber)
      if (!order) {
        return makeResponse(404, { success: false, message: 'Order not found' })
      }

      const booking = await shipping.bookShipment({
        orderNumber: order.orderNumber,
        shippingAddress: order.shippingAddress,
        totalINR: order.totalINR,
        isCod: order.paymentMethod === 'COD',
        items: order.items.map((i: any) => ({ title: i.title, quantity: i.quantity })),
      })

      // Update order with AWB and status
      await db.updateOrderStatus(order.orderNumber, 'SHIPPED', {
        awbCode: booking.awbCode,
        courierPartner: booking.courierPartner,
      })

      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'SHIPMENT_BOOKED',
        entityType: 'SHIPPING',
        entityId: order.orderNumber,
        details: `Generated ${booking.courierPartner} AWB: ${booking.awbCode}`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(200, { success: true, data: booking })
    }

    // Public: Track Courier AWB GET /shipping/track/:awb
    if (path.startsWith('/shipping/track/') && method === 'GET') {
      const awb = path.replace('/shipping/track/', '')
      const tracking = await shipping.getTrackingEvents(awb)
      return makeResponse(200, { success: true, data: tracking })
    }

    // Admin: Generate Courier Shipping Label GET /admin/shipping/label/:awb
    if (path.startsWith('/admin/shipping/label/') && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const awb = path.replace('/admin/shipping/label/', '')
      const labelUrl = await shipping.generateShadowfaxLabel(awb)
      return makeResponse(200, { success: true, data: { awb, labelUrl } })
    }

    // Public Webhook: Shadowfax Real-Time Logistics Callbacks POST /shipping/shadowfax/webhook
    if ((path === '/shipping/shadowfax/webhook' || path === '/shipping/webhook') && method === 'POST') {
      const payload = JSON.parse(event.body || '{}')
      const orderId = payload.client_order_id || payload.order_id || payload.order_number
      const awb = payload.awb_number || payload.awb || payload.waybill
      const rawStatus = (payload.status || payload.event || '').toString().toUpperCase()
      const location = payload.current_location || payload.location || payload.city || 'In Transit'

      if (!orderId && !awb) {
        return makeResponse(400, { success: false, message: 'Missing order identifier or AWB in callback payload' })
      }

      // Map Shadowfax lifecycle event to internal OrderStatus
      let mappedStatus: DBOrder['status'] = 'CONFIRMED'
      if (['ACCEPTED', 'ALLOTTED'].includes(rawStatus)) {
        mappedStatus = 'CONFIRMED'
      } else if (['ARRIVED', 'DISPATCHED', 'PICKED_UP', 'IN_TRANSIT'].includes(rawStatus)) {
        mappedStatus = 'SHIPPED'
      } else if (['OUT_FOR_DELIVERY', 'OFD', 'ARRIVED_CUSTOMER_DOORSTEP'].includes(rawStatus)) {
        mappedStatus = 'OUT_FOR_DELIVERY'
      } else if (['DELIVERED', 'COMPLETED'].includes(rawStatus)) {
        mappedStatus = 'DELIVERED'
      } else if (['RTO', 'UNDELIVERED', 'CANCELLED', 'REJECTED'].includes(rawStatus)) {
        mappedStatus = 'CANCELLED'
      }

      const order = orderId ? await db.getOrderByNumber(orderId) : null
      const targetOrderNumber = order?.orderNumber || orderId

      if (targetOrderNumber) {
        await db.updateOrderStatus(targetOrderNumber, mappedStatus, {
          awbCode: awb || order?.awbCode,
          courierPartner: 'SHADOWFAX',
        })

        await db.saveAuditLog({
          id: `log-${Date.now()}`,
          adminId: 'SYSTEM_WEBHOOK',
          adminEmail: 'webhook@shadowfax.in',
          adminName: 'Shadowfax Webhook',
          action: 'ORDER_STATUS_CHANGED',
          entityType: 'ORDER',
          entityId: targetOrderNumber,
          details: `Shadowfax status callback: ${rawStatus} -> ${mappedStatus} (Location: ${location})`,
          ipAddress: clientIp,
          timestamp: new Date().toISOString(),
        })
      }

      return makeResponse(200, {
        success: true,
        message: 'Shadowfax webhook callback processed successfully',
        status: mappedStatus,
      })
    }

    // ==========================================================================
    // 6b. Customer Email Verification Code & Mobile OTP Authentication Endpoints
    // ==========================================================================
    if (path === '/auth/send-email-code' && method === 'POST') {
      const { email, purpose } = JSON.parse(event.body || '{}')
      if (!email) {
        return makeResponse(400, { success: false, message: 'Email address is required' })
      }

      const result = await sendEmailCode(email, purpose || 'login')
      return makeResponse(result.success ? 200 : 400, result)
    }

    if (path === '/auth/verify-email-code' && method === 'POST') {
      const { email, code, name, phone, purpose, challengeToken } = JSON.parse(event.body || '{}')
      if (!email || !code) {
        return makeResponse(400, { success: false, message: 'Email address and 6-digit verification code are required' })
      }

      const result = await verifyEmailCode(email, code, { name, phone, purpose, challengeToken })
      return makeResponse(result.success ? 200 : 400, result)
    }

    if (path === '/auth/send-otp' && method === 'POST') {
      const { phone, purpose } = JSON.parse(event.body || '{}')
      if (!phone) {
        return makeResponse(400, { success: false, message: 'Mobile number is required' })
      }

      const result = await sendMobileOtp(phone, purpose || 'login')
      return makeResponse(result.success ? 200 : 400, result)
    }

    if (path === '/auth/verify-otp' && method === 'POST') {
      const { phone, otp, name, email, purpose, challengeToken } = JSON.parse(event.body || '{}')
      if (!phone || !otp) {
        return makeResponse(400, { success: false, message: 'Phone and 6-digit OTP code are required' })
      }

      const result = await verifyMobileOtp(phone, otp, { name, email, purpose, challengeToken })
      return makeResponse(result.success ? 200 : 400, result)
    }

    if (path === '/auth/register' && method === 'POST') {
      const { phone, otp, name, email, code, challengeToken } = JSON.parse(event.body || '{}')
      if (email && code) {
        const result = await verifyEmailCode(email, code, { name, phone, purpose: 'register', challengeToken })
        return makeResponse(result.success ? 200 : 400, result)
      }
      if (!phone || !otp) {
        return makeResponse(400, { success: false, message: 'Email verification code is required to register.' })
      }

      const result = await verifyMobileOtp(phone, otp, { name, email, purpose: 'register', challengeToken })
      return makeResponse(result.success ? 200 : 400, result)
    }

    if (path === '/auth/login' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      if (body.email && body.code) {
        const result = await verifyEmailCode(body.email, body.code, {
          purpose: 'login',
          challengeToken: body.challengeToken,
        })
        return makeResponse(result.success ? 200 : 400, result)
      }

      if (body.phone && body.otp) {
        const result = await verifyMobileOtp(body.phone, body.otp, {
          purpose: 'login',
          challengeToken: body.challengeToken,
        })
        return makeResponse(result.success ? 200 : 400, result)
      }

      // Email/password login
      if (body.email && body.password) {
        const result = await checkRateLimitAndLogin(body.email, body.password, clientIp)
        if (!result.success) {
          return makeResponse(401, { success: false, message: result.message })
        }
        return makeResponse(200, {
          success: true,
          token: result.token,
          user: {
            id: result.user!.id,
            name: result.user!.name,
            email: result.user!.email,
            phone: '9999999999',
            role: result.user!.role === 'SUPER_ADMIN' ? 'ADMIN' : 'CUSTOMER',
            isPhoneVerified: true,
          },
        })
      }

      return makeResponse(400, { success: false, message: 'Email & verification code or Email & Password required.' })
    }

    // ==========================================================================
    // 7. Admin Authentication & Role Management Endpoints
    // ==========================================================================
    if (path === '/admin/login' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      const validation = AdminLoginSchema.safeParse(body)
      if (!validation.success) {
        return makeResponse(400, { success: false, errors: validation.error.format() })
      }

      const { email, password } = validation.data
      const result = await checkRateLimitAndLogin(email, password, clientIp)

      if (!result.success) {
        return makeResponse(401, {
          success: false,
          message: result.message,
          lockoutSeconds: result.lockoutSeconds,
        })
      }

      return makeResponse(200, {
        success: true,
        token: result.token,
        admin: {
          id: result.user!.id,
          name: result.user!.name,
          email: result.user!.email,
          role: result.user!.role,
        },
      })
    }

    // Admin: GET /admin/me
    if (path === '/admin/me' && method === 'GET') {
      const auth = await authenticateAdmin(event)
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      return makeResponse(200, {
        success: true,
        admin: {
          id: auth.user!.id,
          name: auth.user!.name,
          email: auth.user!.email,
          role: auth.user!.role,
        },
      })
    }

    // Admin: List Admins GET /admin/users
    if (path === '/admin/users' && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const users = await db.getAllAdmins()
      return makeResponse(200, {
        success: true,
        data: users.map((u: any) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          twoFactorEnabled: u.twoFactorEnabled,
          lastLoginAt: u.lastLoginAt,
          createdAt: u.createdAt,
        })),
      })
    }

    // Admin: Create Admin POST /admin/users (No public admin registration!)
    if (path === '/admin/users' && method === 'POST') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const { name, email, role, password } = JSON.parse(event.body || '{}')
      if (!name || !email || !password || password.length < 8) {
        return makeResponse(400, {
          success: false,
          message: 'Valid name, email, and password (min 8 characters) required.',
        })
      }

      const existing = await db.getAdminByEmail(email)
      if (existing) {
        return makeResponse(400, { success: false, message: 'Administrator email already exists' })
      }

      const newUser = {
        id: `adm-${Date.now()}`,
        name,
        email: email.toLowerCase(),
        role: (role as any) || 'MANAGER',
        passwordHash: hashPassword(password),
        isActive: true,
        twoFactorEnabled: false,
        failedAttempts: 0,
        createdAt: new Date().toISOString(),
      }

      await db.saveAdminUser(newUser)
      await db.saveAuditLog({
        id: `log-${Date.now()}`,
        adminId: auth.user!.id,
        adminEmail: auth.user!.email,
        adminName: auth.user!.name,
        action: 'ADMIN_INVITED',
        entityType: 'ADMIN_USER',
        entityId: newUser.id,
        details: `Invited new administrator "${newUser.name}" with role ${newUser.role}`,
        ipAddress: clientIp,
        timestamp: new Date().toISOString(),
      })

      return makeResponse(201, {
        success: true,
        data: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role },
      })
    }

    // Admin: GET /admin/audit-logs
    if (path === '/admin/audit-logs' && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const logs = await db.getAuditLogs()
      return makeResponse(200, { success: true, count: logs.length, data: logs })
    }

    // Admin: List Registered & Verified Customers GET /admin/customers
    if (path === '/admin/customers' && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER', 'SUPPORT'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const customers = await db.getCustomers()
      return makeResponse(200, { success: true, count: customers.length, data: customers })
    }

    // Public: Contact Form & Newsletter Submissions
    if (path === '/contact' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      const validation = ContactInquirySchema.safeParse({ ...body, type: 'CONTACT' })
      if (!validation.success) {
        return makeResponse(400, { success: false, message: 'Please provide a valid email and message.', errors: validation.error.format() })
      }

      const data = validation.data
      const inquiry: DBContactInquiry = {
        id: `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'CONTACT',
        name: data.name?.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone?.trim(),
        message: data.message?.trim(),
        status: 'NEW',
        createdAt: new Date().toISOString(),
      }
      const saved = await db.saveInquiry(inquiry)
      return makeResponse(201, { success: true, data: saved, message: 'Thank you! Your message has been received.' })
    }

    if (path === '/newsletter' && method === 'POST') {
      const body = JSON.parse(event.body || '{}')
      const validation = ContactInquirySchema.safeParse({ email: body.email, type: 'NEWSLETTER' })
      if (!validation.success) {
        return makeResponse(400, { success: false, message: 'Please enter a valid email address.' })
      }

      const inquiry: DBContactInquiry = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'NEWSLETTER',
        email: validation.data.email.trim().toLowerCase(),
        message: 'Subscribed to New Drops & ₹200 Off Newsletter',
        status: 'NEW',
        createdAt: new Date().toISOString(),
      }
      const saved = await db.saveInquiry(inquiry)
      return makeResponse(201, { success: true, data: saved, message: 'Subscribed successfully!' })
    }

    // Admin: List Contact Inquiries & Newsletter Subscribers GET /admin/inquiries
    if (path === '/admin/inquiries' && method === 'GET') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER', 'SUPPORT'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const inquiries = await db.getInquiries()
      return makeResponse(200, { success: true, count: inquiries.length, data: inquiries })
    }

    // Admin: Update Inquiry Status PUT /admin/inquiries/:id
    if (path.startsWith('/admin/inquiries/') && method === 'PUT') {
      const auth = await authenticateAdmin(event, ['SUPER_ADMIN', 'MANAGER', 'SUPPORT'])
      if (auth.error) return makeResponse(auth.status || 401, { success: false, message: auth.error })

      const id = path.replace('/admin/inquiries/', '')
      const { status } = JSON.parse(event.body || '{}')
      const updated = await db.updateInquiryStatus(id, status || 'RESOLVED')
      if (!updated) {
        return makeResponse(404, { success: false, message: 'Inquiry not found' })
      }
      return makeResponse(200, { success: true, data: updated })
    }

    // ==========================================================================
    // 8. Customer Cart Persistence Endpoints (Syncs across devices & logins)
    // ==========================================================================
    if (path === '/cart' && method === 'GET') {
      const userId = event.queryStringParameters?.userId || event.queryStringParameters?.phone
      if (!userId) {
        return makeResponse(200, { success: true, data: { items: [], coupon: null } })
      }

      const cart = await db.getCart(userId)
      return makeResponse(200, {
        success: true,
        data: cart || { items: [], coupon: null },
      })
    }

    if (path === '/cart' && method === 'POST') {
      const { userId, items, coupon } = JSON.parse(event.body || '{}')
      if (!userId) {
        return makeResponse(400, { success: false, message: 'userId is required to persist cart' })
      }

      await db.saveCart(userId, items || [], coupon || null)
      return makeResponse(200, { success: true, message: 'Cart saved to database' })
    }

    if (path === '/cart' && method === 'DELETE') {
      const userId =
        event.queryStringParameters?.userId ||
        event.queryStringParameters?.phone ||
        JSON.parse(event.body || '{}').userId

      if (userId) {
        await db.clearCart(userId)
      }
      return makeResponse(200, { success: true, message: 'Cart cleared' })
    }

    // Default 404
    return makeResponse(404, {
      success: false,
      message: `Backend API route not found: [${method}] ${path}`,
    })
  } catch (error: any) {
    console.error('API Error:', error)
    return makeResponse(500, {
      success: false,
      error: error.message || 'Internal Server Error',
    })
  }
}
