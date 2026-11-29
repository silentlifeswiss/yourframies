import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, Compass, Sparkles, Box, ShoppingBag } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { ThreeDFramesModal } from '../common/ThreeDFramesModal'

export const MobileBottomNav: React.FC = () => {
  const location = useLocation()
  const { itemCount, isCartOpen, setIsCartOpen } = useCart()
  const [is3DModalOpen, setIs3DModalOpen] = useState(false)

  // Hide bottom bar during checkout or on admin pages
  const isHidden =
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/order-confirmation')

  if (isHidden) return null

  const isActive = (path: string) => {
    if (isCartOpen) return false
    if (path === '/') return location.pathname === '/'
    return location.pathname.startsWith(path)
  }

  const isCartActive = isCartOpen || location.pathname.startsWith('/cart')

  const handleNavClick = () => {
    if (isCartOpen) setIsCartOpen(false)
  }

  const handleBagClick = () => {
    if (location.pathname.startsWith('/cart')) {
      setIsCartOpen(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setIsCartOpen(!isCartOpen)
  }

  return (
    <>
      <nav
        aria-label="Sticky bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-neutral-950/95 backdrop-blur-xl border-t border-white/10 shadow-[0_-4px_24px_rgba(0,0,0,0.6)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="max-w-3xl mx-auto flex items-center justify-around h-16 px-1">
          {/* 1. Home */}
          <Link
            to="/"
            onClick={handleNavClick}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors active:scale-95 ${
              isActive('/') ? 'text-white font-semibold' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Home className={`w-5 h-5 ${isActive('/') ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
            <span className="text-[10px] tracking-wider uppercase mt-1">Home</span>
          </Link>

          {/* 2. Shop Catalog */}
          <Link
            to="/shop"
            onClick={handleNavClick}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors active:scale-95 ${
              isActive('/shop') ? 'text-white font-semibold' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Compass className={`w-5 h-5 ${isActive('/shop') ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
            <span className="text-[10px] tracking-wider uppercase mt-1">Catalog</span>
          </Link>

          {/* 3. Custom Studio (Center Featured) */}
          <Link
            to="/customize"
            onClick={handleNavClick}
            className="flex flex-col items-center justify-center flex-1 py-1 -mt-3 group relative active:scale-95"
            aria-label="Custom Frame Studio"
          >
            <div className={`w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-all border-2 border-neutral-900 ${
              isActive('/customize')
                ? 'bg-gradient-to-tr from-amber-400 to-yellow-300 text-neutral-950 shadow-amber-400/40 ring-2 ring-amber-400/50'
                : 'bg-gradient-to-tr from-amber-400 to-yellow-300 text-neutral-950 shadow-amber-400/25'
            }`}>
              <Sparkles className="w-5 h-5 text-neutral-950 stroke-[2.5]" />
            </div>
            <span className={`text-[10px] tracking-wider uppercase font-bold mt-1 ${
              isActive('/customize') ? 'text-amber-300' : 'text-amber-400'
            }`}>
              Studio
            </span>
          </Link>

          {/* 4. 3D Frames (Interactive Window: 1" & 2" Depth) */}
          <button
            type="button"
            onClick={() => setIs3DModalOpen(true)}
            className="flex flex-col items-center justify-center flex-1 py-1 transition-colors active:scale-95 relative focus:outline-none"
            aria-label="3D Frames (1 & 2 Inch Depth) - Coming Soon"
          >
            <div className="relative">
              <Box className="w-5 h-5 text-emerald-400 stroke-[1.85]" />
              <span className="absolute -top-1.5 -right-3 px-1 py-0.2 bg-emerald-500 text-white rounded-full text-[7px] font-black uppercase tracking-tight shadow-xs">
                Soon
              </span>
            </div>
            <span className="text-[10px] tracking-wider uppercase font-medium text-emerald-400 mt-1">
              3D Frames
            </span>
          </button>

          {/* 5. Cart / Bag */}
          <button
            type="button"
            onClick={handleBagClick}
            className={`relative flex flex-col items-center justify-center flex-1 py-1 transition-colors active:scale-95 ${
              isCartActive ? 'text-white font-semibold' : 'text-neutral-400 hover:text-neutral-200'
            }`}
            aria-label="Open Shopping Bag"
            aria-pressed={isCartActive}
          >
            <div className="relative">
              <ShoppingBag className={`w-5 h-5 ${isCartActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 bg-emerald-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center shadow-xs">
                  {itemCount > 9 ? '9+' : itemCount}
                </span>
              )}
            </div>
            <span className="text-[10px] tracking-wider uppercase mt-1">Bag</span>
          </button>
        </div>
      </nav>

      {/* 3D Frames (1" & 2" Depth) Interactive Window Modal */}
      <ThreeDFramesModal
        isOpen={is3DModalOpen}
        onClose={() => setIs3DModalOpen(false)}
      />
    </>
  )
}