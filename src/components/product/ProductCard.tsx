import React from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Image as ImageIcon } from 'lucide-react'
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
    <div className="relative flex flex-col justify-between bg-neutral-900/60 backdrop-blur-xl rounded-2xl border border-white/10 p-2.5 shadow-lg active:scale-[0.98] transition-transform duration-150">
      {/* Framed Image Container */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-neutral-950 border border-white/5 shadow-inner">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.title}
              className="w-full h-full object-cover object-center"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-neutral-900 text-neutral-500">
              <ImageIcon className="w-8 h-8" />
            </div>
          )}
        </Link>

        {/* Wishlist Button - Touchscreen-friendly 34px target with instant scale tap feedback */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleWishlist(product.id)
          }}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center shadow-md active:scale-75 transition-transform ${
            inWishlist
              ? 'bg-red-500/25 text-red-400 border border-red-500/40'
              : 'bg-black/60 text-white/90 border border-white/20'
          }`}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`w-4 h-4 ${inWishlist ? 'fill-red-400 text-red-400' : ''}`} />
        </button>

        {/* Discount Badge - Emerald Green */}
        {discountPercent > 0 && (
          <div className="absolute top-2 left-2 px-2 py-0.5 bg-emerald-500 text-white text-[9px] tracking-wider font-bold uppercase rounded-full shadow-md border border-emerald-400/40">
            Save {discountPercent}%
          </div>
        )}
      </div>

      {/* Product Details Section */}
      <div className="pt-2.5 flex flex-col flex-1 justify-between">
        <Link to={`/product/${product.slug}`} className="block">
          <div className="flex items-center justify-between gap-1 mb-0.5">
            <h3 className="text-xs sm:text-sm font-semibold text-white line-clamp-1 leading-snug">
              {product.title}
            </h3>
            <span className="text-[10px] font-bold text-amber-300 flex items-center gap-0.5 shrink-0">
              ★ 4.9
            </span>
          </div>
          <p className="text-[11px] text-neutral-300 truncate font-light flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span>A4 Handcrafted • Black &amp; White</span>
          </p>
        </Link>

        {/* Price & Touchscreen-Native Add Action */}
        <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-1.5">
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-bold text-amber-300 font-mono tracking-tight leading-none">
              {formatINR(product.basePriceINR)}
            </span>
            {product.compareAtPriceINR && (
              <span className="text-[10px] text-neutral-400 line-through font-mono mt-0.5">
                {formatINR(product.compareAtPriceINR)}
              </span>
            )}
          </div>

          {/* Golden Yellow Vibrant Touch Add Button */}
          <button
            type="button"
            onClick={handleQuickAdd}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 font-bold text-xs shadow-[0_2px_12px_rgba(251,191,36,0.35)] active:scale-90 transition-all shrink-0 hover:from-amber-300 hover:to-yellow-200"
            aria-label={`Add ${product.title} to bag`}
          >
            <ShoppingBag className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  )
}