import React from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Image as ImageIcon, Sparkles } from 'lucide-react'
import { Product } from '../../types'
import { useWishlist } from '../../context/WishlistContext'
import { useCart } from '../../context/CartContext'
import { formatINR } from '../../utils/formatters'

interface ProductCardProps {
  product: Product
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isInWishlist, toggleWishlist } = useWishlist()
  const { addToCart } = useCart()

  const inWishlist = isInWishlist(product.id)

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    addToCart(product, {
      frameSize: 'A4',
      moulding: 'Deep Black',
    })
  }

  const discountPercent = product.compareAtPriceINR
    ? Math.round(((product.compareAtPriceINR - product.basePriceINR) / product.compareAtPriceINR) * 100)
    : 0

  return (
    <div className="group relative flex flex-col justify-between bg-neutral-900/50 backdrop-blur-md rounded-2xl border border-white/10 p-2.5 sm:p-3.5 shadow-lg hover:border-white/25 hover:shadow-2xl hover:bg-neutral-900/70 transition-all duration-300">
      {/* Top Media / Framed Image Container */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-neutral-950 border border-white/5 shadow-inner">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.title}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-neutral-900 text-neutral-500">
              <ImageIcon className="w-8 h-8" />
            </div>
          )}
        </Link>

        {/* Wishlist Button - accessible touch target */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleWishlist(product.id)
          }}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-8 h-8 sm:w-8 sm:h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-all shadow-md active:scale-90 ${
            inWishlist
              ? 'bg-red-500/20 text-red-400 border border-red-500/40'
              : 'bg-black/60 text-white/90 border border-white/20 hover:text-white hover:bg-black/80'
          }`}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`w-4 h-4 ${inWishlist ? 'fill-red-400 text-red-400' : ''}`} />
        </button>

        {/* Discount Badge */}
        {discountPercent > 0 && (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-2 py-0.5 bg-emerald-500/90 backdrop-blur-xs text-white text-[9px] sm:text-[10px] tracking-wider font-bold uppercase rounded-full shadow-md">
            Save {discountPercent}%
          </div>
        )}

        {/* Desktop Quick Add Button Overlay */}
        <div className="hidden sm:block absolute inset-x-2.5 bottom-2.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
          <button
            type="button"
            onClick={handleQuickAdd}
            className="w-full py-2 bg-white text-neutral-950 text-xs uppercase tracking-wider font-bold rounded-lg shadow-xl hover:bg-neutral-200 transition-colors flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Quick Add
          </button>
        </div>
      </div>

      {/* Product Details Section - padded and readable */}
      <div className="pt-2.5 sm:pt-3 flex flex-col flex-1 justify-between">
        <div>
          <h3 className="text-xs sm:text-sm font-semibold text-white group-hover:text-amber-200 transition-colors line-clamp-1 leading-snug">
            <Link to={`/product/${product.slug}`}>{product.title}</Link>
          </h3>
          <p className="mt-0.5 text-[11px] sm:text-xs text-neutral-400 truncate font-light">
            A4 Frame • Black &amp; White
          </p>
        </div>

        {/* Price & Action Row */}
        <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-1.5">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-sm sm:text-base font-bold text-white font-mono tracking-tight">
              {formatINR(product.basePriceINR)}
            </span>
            {product.compareAtPriceINR && (
              <span className="text-[10px] sm:text-xs text-neutral-500 line-through font-mono">
                {formatINR(product.compareAtPriceINR)}
              </span>
            )}
          </div>

          {/* Mobile Quick Add Button - optimized 34px tap area */}
          <button
            type="button"
            onClick={handleQuickAdd}
            className="sm:hidden w-8 h-8 rounded-full bg-white text-neutral-950 hover:bg-neutral-200 active:scale-90 transition-all shadow-md flex items-center justify-center shrink-0"
            aria-label={`Add ${product.title} to bag`}
          >
            <ShoppingBag className="w-3.5 h-3.5 stroke-[2.25]" />
          </button>
        </div>
      </div>
    </div>
  )
}