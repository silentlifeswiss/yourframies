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
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-neutral-950/95 border-t border-white/10 pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-5 h-15 px-1">
          {/* 1. Home */}
          <Link
            to="/"
            onClick={handleNavClick}
            className={`flex flex-col items-center justify-center border-t-2 transition-colors active:scale-95 ${
              isActive('/') ? 'border-amber-400 text-white font-semibold' : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Home className={`w-4.5 h-4.5 ${isActive('/') ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
            <span className="text-[10px] tracking-wider uppercase mt-1">Home</span>
          </Link>

          {/* 2. Custom Studio */}
          <Link
            to="/customize"
            onClick={handleNavClick}
            className={`flex flex-col items-center justify-center border-t-2 transition-colors active:scale-95 ${
              isActive('/customize')
                ? 'border-amber-400 text-amber-300 font-semibold'
                : 'border-transparent text-amber-400 hover:text-amber-300'
            }`}
            aria-label="Custom Frame Studio"
          >
            <Sparkles className="w-4.5 h-4.5 stroke-[2]" />
            <span className="text-[10px] tracking-wider uppercase font-semibold mt-1">
              Studio
            </span>
          </Link>

          {/* 3. Explore Catalog */}
          <Link
            to="/shop"
            onClick={handleNavClick}
            className={`flex flex-col items-center justify-center border-t-2 transition-colors active:scale-95 ${
              isActive('/shop') ? 'border-amber-400 text-white font-semibold' : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Compass className={`w-4.5 h-4.5 ${isActive('/shop') ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
            <span className="text-[10px] tracking-wider uppercase mt-1">Explore</span>
          </Link>

          {/* 4. 3D Frames (Interactive Window: 1" & 2" Depth) */}
          <button
            type="button"
            onClick={() => setIs3DModalOpen(true)}
            className="flex flex-col items-center justify-center border-t-2 border-transparent text-emerald-400 hover:text-emerald-300 transition-colors active:scale-95 relative focus:outline-none"
            aria-label="3D Frames (1 & 2 Inch Depth) - Coming Soon"
          >
            <div className="relative">
              <Box className="w-4.5 h-4.5 stroke-[1.85]" />
              <span className="absolute -top-1 -right-2 w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </div>
            <span className="text-[10px] tracking-wider uppercase font-medium mt-1">
              3D
            </span>
          </button>

          {/* 4. Cart / Bag */}
          <button
            type="button"
            onClick={handleBagClick}
            className={`relative flex flex-col items-center justify-center border-t-2 transition-colors active:scale-95 ${
              isCartActive ? 'border-amber-400 text-white font-semibold' : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
            aria-label="Open Shopping Bag"
            aria-pressed={isCartActive}
          >
            <div className="relative">
              <ShoppingBag className={`w-4.5 h-4.5 ${isCartActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 bg-amber-400 text-neutral-950 rounded-full text-[9px] font-bold flex items-center justify-center">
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