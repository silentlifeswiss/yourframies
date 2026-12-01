import React, { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { syncProductsFromApi } from './data/products'
import { syncCategoriesFromApi } from './data/categories'
import { CartProvider } from './context/CartContext'
import { WishlistProvider } from './context/WishlistContext'
import { AuthProvider } from './context/AuthContext'
import { OrderProvider } from './context/OrderContext'
import { SiteContentProvider } from './context/SiteContentContext'
import { MediaProvider } from './context/MediaContext'
import { AdminAuthProvider } from './context/AdminAuthContext'
import { ADMIN_CONFIG } from './config/adminConfig'
import { applyInAppBrowserClass } from './utils/browserEnv'

// Layout Components (Public Storefront)
import { AnnouncementBar } from './components/layout/AnnouncementBar'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { CartDrawer } from './components/cart/CartDrawer'
import { MobileBottomNav } from './components/layout/MobileBottomNav'
import { WhatsAppButton } from './components/common/WhatsAppButton'
import { ScrollToTop } from './components/common/ScrollToTop'

// Eagerly bundle public storefront routes for instant zero-waterfall navigation on mobile
import { HomePage } from './pages/HomePage'
import { ShopPage } from './pages/ShopPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import { CustomizerPage } from './pages/CustomizerPage'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { OrderConfirmationPage } from './pages/OrderConfirmationPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { AccountPage } from './pages/AccountPage'
import { OrderDetailPage } from './pages/OrderDetailPage'
import { WishlistPage } from './pages/WishlistPage'
import { AboutPage } from './pages/AboutPage'
import { ContactPage } from './pages/ContactPage'
import { FaqPage } from './pages/FaqPage'
import { PolicyPage } from './pages/PolicyPage'

// Private Dedicated Admin Portal (completely isolated from storefront bundle)
const AdminLayout = lazy(() => import('./admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const AdminLogin = lazy(() => import('./admin/AdminLogin').then((m) => ({ default: m.AdminLogin })))

const RouteFallback: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center p-8">
    <div className="w-6 h-6 border-2 border-white/20 border-t-amber-400 rounded-full animate-spin" aria-label="Loading" />
  </div>
)

const AppContent: React.FC = () => {
  const location = useLocation()
  const isAdminRoute =
    location.pathname.startsWith(ADMIN_CONFIG.basePath) ||
    location.pathname.startsWith('/admin')

  // Warm catalog & category caches once at app startup + apply Meta/Instagram WebView CSS class
  useEffect(() => {
    applyInAppBrowserClass()
    if (!isAdminRoute) {
      syncProductsFromApi().catch(() => {})
      syncCategoriesFromApi().catch(() => {})
    }
  }, [isAdminRoute])

  if (isAdminRoute) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-neutral-950 flex items-center justify-center text-neutral-400 text-xs">Loading admin...</div>}>
        <Routes>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/*" element={<AdminLayout />} />
          <Route path={`${ADMIN_CONFIG.basePath}/login`} element={<AdminLogin />} />
          <Route path={`${ADMIN_CONFIG.basePath}/*`} element={<AdminLayout />} />
        </Routes>
      </Suspense>
    )
  }

  return (
    <div className="min-h-screen flex flex-col text-neutral-100 font-sans selection:bg-white/20 selection:text-white bg-neutral-950">
      {/* Fixed background image with dark gradient overlay (lightweight layer for mobile & Instagram WebViews) */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/bg-frames.jpg')" }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/85 via-neutral-950/80 to-neutral-950/90" aria-hidden="true" />
      </div>

      {/* All content above the background */}
      <div className="relative z-10 min-h-screen flex flex-col">
      <AnnouncementBar />
      <Navbar />
      <CartDrawer />

      <main className="flex-1 pb-24 sm:pb-16">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/customize" element={<CustomizerPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
            <Route path="/track-order" element={<Navigate to="/account" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/account/orders/:orderNumber" element={<OrderDetailPage />} />
            <Route path="/orders/:orderNumber" element={<OrderDetailPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faqs" element={<FaqPage />} />
            <Route path="/policy/:type" element={<PolicyPage />} />
            <Route path="/policy" element={<PolicyPage />} />
            {/* Catch-all unknown routes redirect to home */}
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </main>

      <WhatsAppButton />
      <MobileBottomNav />
      <Footer />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <AuthProvider>
        <AdminAuthProvider>
          <SiteContentProvider>
            <MediaProvider>
              <OrderProvider>
                <WishlistProvider>
                  <CartProvider>
                    <AppContent />
                  </CartProvider>
                </WishlistProvider>
              </OrderProvider>
            </MediaProvider>
          </SiteContentProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </Router>
  )
}
