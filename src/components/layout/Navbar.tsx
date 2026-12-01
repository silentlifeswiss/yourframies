import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Heart,
  User as UserIcon,
  Menu,
  X,
  Frame,
  LogOut,
  Package,
  ChevronDown,
  LayoutGrid,
  ShoppingBag,
} from 'lucide-react'
import { useWishlist } from '../../context/WishlistContext'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { getStoreProducts, syncProductsFromApi } from '../../data/products'
import { getStoreCategories, syncCategoriesFromApi, Category } from '../../data/categories'

export const Navbar: React.FC = () => {
  const { wishlistCount } = useWishlist()
  const { itemCount } = useCart()
  const { user, isAuthenticated, logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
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

              <nav className="hidden lg:flex items-center space-x-6 text-xs tracking-widest uppercase font-semibold text-neutral-300">
                <Link
                  to="/customize"
                  className="text-white border-b-2 border-white pb-0.5 hover:text-neutral-300 transition-colors whitespace-nowrap"
                >
                  Custom Studio
                </Link>

                {/* Categories Dropdown Section */}
                <div
                  className="relative"
                  onMouseEnter={() => setCategoriesOpen(true)}
                  onMouseLeave={() => setCategoriesOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setCategoriesOpen((prev) => !prev)}
                    aria-expanded={categoriesOpen}
                    className="hover:text-amber-300 text-neutral-200 transition-colors flex items-center gap-1 whitespace-nowrap py-2 uppercase tracking-widest"
                  >
                    <span>Categories</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        categoriesOpen ? 'rotate-180 text-amber-300' : ''
                      }`}
                    />
                  </button>

                  {categoriesOpen && (
                    <div className="absolute left-0 top-full pt-1.5 w-80 z-50">
                      <div className="bg-neutral-950 border border-white/15 rounded-lg shadow-xl p-2 space-y-1">
                        <Link
                          to="/shop"
                          onClick={() => setCategoriesOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-md bg-white/5 hover:bg-white/10 text-white transition-colors"
                        >
                          <LayoutGrid className="w-4 h-4 text-amber-300 shrink-0" />
                          <div>
                            <p className="text-xs font-semibold tracking-wider uppercase text-amber-300">All Frames</p>
                            <p className="text-[11px] font-normal normal-case tracking-normal text-neutral-400">
                              Browse our full A4 collection
                            </p>
                          </div>
                        </Link>

                        <div className="pt-1 border-t border-white/10 space-y-0.5 max-h-80 overflow-y-auto">
                          {categoriesList.map((cat) => (
                            <Link
                              key={cat.id}
                              to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                              onClick={() => setCategoriesOpen(false)}
                              className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 transition-colors group"
                            >
                              <img
                                src={cat.imageUrl}
                                alt={cat.name}
                                className="w-8 h-8 rounded object-cover border border-white/15 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium normal-case tracking-normal text-white group-hover:text-amber-300 truncate transition-colors">
                                  {cat.name}
                                </p>
                                <p className="text-[10px] font-normal normal-case tracking-normal text-neutral-400 truncate">
                                  {cat.description}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/account"
                  className="hover:text-amber-300 text-neutral-200 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Package className="w-3.5 h-3.5 text-amber-400" />
                  <span>Your Orders</span>
                </Link>
              </nav>
            </div>

            {/* Center: Brand Logo */}
            <div className="flex-1 text-center lg:flex-initial">
              <Link to="/" className="inline-flex flex-col items-center group">
                <span className="font-serif text-lg sm:text-3xl font-normal tracking-widest text-white uppercase">
                  Your Framies
                </span>
                <span className="text-[9px] tracking-[0.2em] sm:tracking-[0.25em] uppercase text-neutral-400 font-sans mt-0.5">
                  A4 (21 × 29.7 cm) • Flat ₹225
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
                  <span className="absolute top-1 right-1 w-4 h-4 bg-amber-400 text-neutral-950 rounded-full text-[10px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Shopping Bag Page Link */}
              <Link
                to="/cart"
                className="relative p-2 text-neutral-300 hover:text-white transition-colors"
                aria-label="Shopping Bag"
              >
                <ShoppingBag className="w-5 h-5" />
                {itemCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-amber-400 text-neutral-950 rounded-full text-[10px] font-bold flex items-center justify-center">
                    {itemCount > 9 ? '9+' : itemCount}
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
                  <div className="absolute right-0 mt-1 w-52 bg-neutral-950 border border-white/15 shadow-xl rounded-lg py-1.5 hidden group-hover:block z-50">
                    <div className="px-4 py-2 border-b border-white/10 text-xs text-neutral-400">
                      Signed in as <strong className="text-white">{user?.name}</strong>
                    </div>
                    <Link
                      to="/account"
                      className="block px-4 py-2 text-xs text-neutral-200 hover:bg-white/10 hover:text-white transition-colors"
                    >
                      Your Orders &amp; Profile
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-400 hover:bg-red-950/50 border-t border-white/10 transition-colors"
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

        {/* Live Search Drawer / Dropdown */}
        {searchOpen && (
          <div className="border-t border-white/10 bg-neutral-950 py-3.5 px-4 sm:px-8">
            <div className="max-w-3xl mx-auto">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search className="absolute left-3.5 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search frames by name, style, car model (e.g. Porsche, Fern, Collage)..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-white/20 bg-neutral-900 text-base sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-400 transition-colors"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="absolute right-3.5 text-neutral-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              {/* Search Suggestions */}
              {searchResults.length > 0 && (
                <div className="mt-2.5 bg-neutral-900 border border-white/15 rounded-lg shadow-lg p-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold tracking-wider uppercase text-neutral-400 px-2">
                    Quick Results
                  </div>
                  {searchResults.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 p-2 hover:bg-white/10 rounded-md transition-colors"
                    >
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="w-11 h-11 object-cover rounded border border-white/15"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                        <p className="text-[11px] text-neutral-400">₹{item.basePriceINR.toLocaleString('en-IN')}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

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
                  to="/customize"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-white font-bold border-l-2 border-white pl-2"
                >
                  Custom Frame Builder
                </Link>
                <Link
                  to="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-amber-300 font-bold hover:text-amber-200 transition-colors"
                >
                  <Package className="w-4 h-4" /> Your Orders
                </Link>

                {/* Mobile Categories Section */}
                <div className="pt-4 border-t border-white/10 space-y-2.5">
                  <span className="text-[11px] uppercase tracking-widest text-neutral-400 font-bold block">
                    Categories
                  </span>
                  <div className="space-y-1.5 pl-1">
                    <Link
                      to="/shop"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-1.5 text-xs normal-case tracking-normal font-semibold text-amber-300 hover:text-amber-200"
                    >
                      All Frames
                    </Link>
                    {categoriesList.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2.5 py-1.5 text-xs normal-case tracking-normal font-medium text-neutral-200 hover:text-white"
                      >
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          className="w-7 h-7 rounded-md object-cover border border-white/15 shrink-0"
                        />
                        <span className="truncate">{cat.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>

                <Link
                  to="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-neutral-300 hover:text-white transition-colors pt-2 border-t border-white/10"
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
