import React from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Image as ImageIcon } from 'lucide-react'
import { Product } from '../../types'
import { useWishlist } from '../../context/WishlistContext'
import { useCart } from '../../context/CartContext'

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

  return (
    <div className="group relative flex flex-col justify-between bg-neutral-900/60 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-lg hover:border-amber-400/30 transition-all duration-200">
      {/* Framed Image Container */}
      <div className="p-2 sm:p-2.5 pb-0">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-neutral-950 border border-white/5 shadow-inner">
          <Link to={`/product/${product.slug}`} className="block w-full h-full">
            {product.images[0] ? (
              <img
                src={product.images[0]}
                alt={product.title}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300 ease-out"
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
        </div>
      </div>

      {/* Big Add Button - Spanning the whole product card overriding product padding */}
      <div className="pt-2 sm:pt-2.5">
        <button
          type="button"
          onClick={handleQuickAdd}
          className="w-full py-3 sm:py-3.5 flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-neutral-950 font-extrabold text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_16px_rgba(251,191,36,0.3)] active:scale-[0.98] transition-all cursor-pointer"
          aria-label={`Add ${product.title} to bag`}
        >
          <ShoppingBag className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.5]" />
          <span>Add to Bag</span>
        </button>
      </div>
    </div>
  )
}
