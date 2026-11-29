import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Heart,
  User as UserIcon,
  Menu,
  X,
  Truck,
  Frame,
  LogOut,
  Box,
  Sparkles,
} from 'lucide-react'
import { useWishlist } from '../../context/WishlistContext'
import { useAuth } from '../../context/AuthContext'
import { getStoreProducts, syncProductsFromApi } from '../../data/products'
import { getStoreCategories, syncCategoriesFromApi, Category } from '../../data/categories'
import { ThreeDFramesModal } from '../common/ThreeDFramesModal'

export const Navbar: React.FC = () => {
  const { wishlistCount } = useWishlist()
  const { user, isAuthenticated, logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [is3DModalOpen, setIs3DModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoriesList, setCategoriesList] = useState<Category[]>(() => getStoreCategories())
  const [productsList, setProductsList] = useState(() => getStoreProducts())
  const navigate = useNavigate()

  React.useEffect(() => {
    const handleCats = () => setCategoriesList(getStoreCategories())
    const handleProds = () => setProductsList(getStoreProducts())
    window.addEventListener('yourframies_categories_updated', handleCats)
    window.addEventListener('yourframies_products_updated', handleProds)
    syncCategoriesFromApi().then(setCategoriesList)
    syncProductsFromApi().then(setProductsList)
    return () => {
      window.removeEventListener('yourframies_categories_updated', handleCats)
      window.removeEventListener('yourframies_products_updated', handleProds)
    }
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`)
      setSearchOpen(false)
      setSearchQuery('')
    }
  }

  const searchResults = searchQuery.trim()
    ? productsList.filter(
      (p) =>
        p.isActive !== false &&
        (p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase()))
    ).slice(0, 4)
    : []

  return (
    <>
      <header className="sticky top-0 z-40 bg-neutral-950/80 backdrop-blur-md border-b border-white/10 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Left: Mobile Menu Trigger & Main Navigation */}
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 text-neutral-300 hover:text-white focus:outline-none"
                aria-label="Open mobile menu"
              >
                <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              <nav className="hidden lg:flex items-center space-x-7 text-xs tracking-widest uppercase font-semibold text-neutral-300">
                <Link to="/shop" className="hover:text-white transition-colors">
                  Shop All
                </Link>
                {categoriesList.slice(0, 3).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${cat.slug}`}
                    className="hover:text-white transition-colors whitespace-nowrap"
                  >
                    {cat.name}
                  </Link>
                ))}
                <Link
                  to="/customize"
                  className="text-white border-b-2 border-white pb-0.5 hover:text-neutral-300 transition-colors whitespace-nowrap"
                >
                  Custom Studio
                </Link>
                <Link to="/track-order" className="hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap">
                  <Truck className="w-3.5 h-3.5 text-neutral-400" />
                  Track Order
                </Link>
                <button
                  type="button"
                  onClick={() => setIs3DModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 transition-all whitespace-nowrap text-[11px] font-semibold"
                >
                  <Box className="w-3.5 h-3.5 text-amber-300" />
                  <span>3D Frames</span>
                  <span className="text-[9px] bg-amber-400 text-neutral-950 font-bold px-1.5 py-0.2 rounded-full uppercase tracking-tight">
                    Soon
                  </span>
                </button>
              </nav>
            </div>

            {/* Center: Brand Logo */}
            <div className="flex-1 text-center lg:flex-initial">
              <Link to="/" className="inline-flex flex-col items-center group">
                <span className="font-serif text-lg sm:text-3xl font-normal tracking-widest text-white uppercase">
                  Your Framies
                </span>
                <span className="text-[9px] tracking-[0.2em] sm:tracking-[0.25em] uppercase text-neutral-400 font-sans mt-0.5">
                  A4 Frames • Black & White
                </span>
              </Link>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center space-x-3 sm:space-x-5">
              {/* Search Toggle */}
              <button
                type="button"
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 text-neutral-300 hover:text-white transition-colors"
                aria-label="Search products"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Wishlist */}
              <Link
                to="/wishlist"
                className="relative p-2 text-neutral-300 hover:text-white transition-colors hidden sm:block"
                aria-label="Wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-neutral-900 text-white rounded-full text-[10px] font-medium flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Customer Account */}
              {isAuthenticated ? (
                <div className="relative group">
                  <Link
                    to="/account"
                    className="p-2 flex items-center gap-1.5 text-neutral-300 hover:text-white transition-colors"
                  >
                    <UserIcon className="w-5 h-5" />
                  </Link>
                  {/* Dropdown */}
                  <div className="absolute right-0 mt-1 w-48 bg-white border border-neutral-200 shadow-xl rounded-md py-2 hidden group-hover:block z-50">
                    <div className="px-4 py-2 border-b border-neutral-100 text-xs text-neutral-500">
                      Signed in as <strong className="text-neutral-900">{user?.name}</strong>
                    </div>
                    <Link
                      to="/account"
                      className="block px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50"
                    >
                      My Profile & Orders
                    </Link>
                    <Link
                      to="/track-order"
                      className="block px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50"
                    >
                      Track Package
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-400 hover:bg-red-900/20 border-t border-white/10"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="p-2 text-neutral-300 hover:text-white transition-colors"
                  aria-label="Login or register"
                >
                  <UserIcon className="w-5 h-5" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Sub-Navbar 3D Frames Banner / Teaser Row */}
        <div className="border-t border-white/5 bg-black/40 backdrop-blur-md px-3 sm:px-6 py-1.5 text-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setIs3DModalOpen(true)}
              className="group flex items-center gap-2 hover:opacity-95 transition-all text-left"
            >
              <span className="flex items-center justify-center w-5 h-5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 group-hover:scale-105 transition-transform">
                <Box className="w-3 h-3" />
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-neutral-200 flex items-center gap-1.5 whitespace-nowrap">
                <strong className="text-white font-semibold">3D Frames Studio:</strong>
                <span className="text-neutral-400 hidden xs:inline">Interactive room visualizer &amp; AR wall view</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[9px] font-bold uppercase tracking-wider whitespace-nowrap">
                <Sparkles className="w-2.5 h-2.5" /> Coming Soon
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIs3DModalOpen(true)}
              className="text-[10px] sm:text-[11px] font-semibold text-neutral-400 hover:text-white underline underline-offset-2 whitespace-nowrap shrink-0 pl-2"
            >
              Preview 3D Window &rarr;
            </button>
          </div>
        </div>

        {/* Live Search Drawer / Dropdown */}
        {searchOpen && (
          <div className="border-t border-white/10 bg-neutral-950/80 py-4 px-4 sm:px-8">
            <div className="max-w-3xl mx-auto">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="absolute left-4 w-5 h-5 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search frames by name, style, car model (e.g. Porsche, Fern, Collage)..."
                  className="w-full pl-12 pr-10 py-3 rounded-full border border-white/20 bg-neutral-900 text-base sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white focus:border-transparent transition-all"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="absolute right-4 text-neutral-400 hover:text-neutral-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              {/* Search Suggestions */}
              {searchResults.length > 0 && (
                <div className="mt-3 bg-neutral-900 border border-white/20 rounded-xl shadow-lg p-3 space-y-2">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-neutral-400 px-2">
                    Quick Results
                  </div>
                  {searchResults.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="w-12 h-12 object-cover rounded border border-neutral-200"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                        <p className="text-[11px] text-neutral-500">₹{item.basePriceINR.toLocaleString('en-IN')}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 3D Interactive Modal */}
      <ThreeDFramesModal
        isOpen={is3DModalOpen}
        onClose={() => setIs3DModalOpen(false)}
      />

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-4/5 max-w-sm bg-neutral-950/95 backdrop-blur-xl border-r border-white/10 text-white h-full shadow-2xl flex flex-col justify-between p-6 z-10 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-white/10">
                <span className="font-serif text-xl tracking-widest uppercase text-white">Your Framies</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-neutral-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="py-6 space-y-5 text-sm uppercase tracking-wider font-semibold text-neutral-300">
                <Link
                  to="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block hover:text-white transition-colors"
                >
                  All Collections
                </Link>
                {categoriesList.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block hover:text-white transition-colors text-neutral-400"
                  >
                    {cat.name}
                  </Link>
                ))}
                <Link
                  to="/customize"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-white font-bold border-l-2 border-white pl-2"
                >
                  Custom Frame Builder
                </Link>
                <Link
                  to="/track-order"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-neutral-300 hover:text-white transition-colors"
                >
                  <Truck className="w-4 h-4" /> Track Package
                </Link>
                <Link
                  to="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-neutral-300 hover:text-white transition-colors"
                >
                  <Heart className="w-4 h-4" /> Wishlist ({wishlistCount})
                </Link>
              </div>
            </div>

            <div className="pt-6 border-t border-white/10">
              {isAuthenticated ? (
                <div className="space-y-3">
                  <div className="text-xs text-neutral-400">Hello, {user?.name}</div>
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block text-xs uppercase tracking-wider font-semibold text-white hover:text-neutral-300"
                  >
                    My Profile & Orders
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout()
                      setMobileMenuOpen(false)
                    }}
                    className="text-xs uppercase tracking-wider text-red-400 hover:text-red-300 font-semibold"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 text-center text-xs uppercase tracking-wider font-semibold border border-white/20 rounded-xl text-white hover:bg-white/10 transition-colors"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 text-center text-xs uppercase tracking-wider font-semibold bg-white text-neutral-950 rounded-xl hover:bg-neutral-200 transition-colors"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
