import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, ShoppingBag, Image as ImageIcon } from 'lucide-react'
import { Product } from '../../types'
import { useWishlist } from '../../context/WishlistContext'
import { useCart } from '../../context/CartContext'

interface ProductCardProps {
  product: Product
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({ product }) => {
  const { isInWishlist, toggleWishlist } = useWishlist()
  const { addToCart } = useCart()
  const navigate = useNavigate()

  const inWishlist = isInWishlist(product.id)

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    addToCart(product, {
      frameSize: 'A4',
      moulding: 'Deep Black',
    })
    navigate('/cart')
  }

  return (
    <div className="group relative flex flex-col justify-between bg-neutral-900 rounded-lg border border-white/10 overflow-hidden hover:border-amber-400/35 transition-colors duration-200">
      {/* Framed Image Container (edge-to-edge) */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-neutral-950">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.title}
              className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300 ease-out"
              loading="eager"
              decoding="async"
              onError={(e) => {
                e.currentTarget.src = '/bg-frames.jpg'
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-neutral-900 text-neutral-500">
              <ImageIcon className="w-8 h-8" />
            </div>
          )}
        </Link>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            toggleWishlist(product.id)
          }}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-md flex items-center justify-center active:scale-90 transition-all ${inWishlist
            ? 'bg-red-950/90 text-red-400 border border-red-500/40'
            : 'bg-neutral-950/75 text-white/85 border border-white/15 hover:text-white'
            }`}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`w-4 h-4 ${inWishlist ? 'fill-red-400 text-red-400' : ''}`} />
        </button>
      </div>

      {/* Add to Bag Button */}
      <div>
        <button
          type="button"
          onClick={handleQuickAdd}
          className="w-full py-2.5 sm:py-3 flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold text-xs uppercase tracking-wider active:scale-[0.99] transition-colors cursor-pointer"
          aria-label={`Add ${product.title} to bag`}
        >
          <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.25]" />
          <span>Add to Bag</span>
        </button>
      </div>
    </div>
  )
})