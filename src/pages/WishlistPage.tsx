import React from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingBag } from 'lucide-react'
import { useWishlist } from '../context/WishlistContext'
import { getStoreProducts } from '../data/products'
import { ProductCard } from '../components/product/ProductCard'

export const WishlistPage: React.FC = () => {
  const { wishlistIds, clearWishlist } = useWishlist()

  const wishlistProducts = getStoreProducts().filter((p) => wishlistIds.includes(p.id))

  if (wishlistProducts.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <Heart className="w-16 h-16 text-neutral-500 mb-4" />
        <h1 className="text-2xl font-serif text-white">Your Wishlist is Empty</h1>
        <p className="text-xs text-neutral-400 mt-2 max-w-sm">
          Save your favourite automotive frames and minimalist artwork here to easily purchase later.
        </p>
        <Link
          to="/shop"
          className="mt-6 px-8 py-3 bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 rounded-full text-xs uppercase tracking-widest font-bold hover:brightness-105 transition-colors shadow-md"
        >
          Explore Catalog
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-4 sm:py-12">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-6 sm:mb-8">
          <div>
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-amber-400">
              Saved Pieces
            </span>
            <h1 className="font-serif text-2xl sm:text-4xl text-white mt-1">
              My Wishlist ({wishlistProducts.length})
            </h1>
          </div>

          <button
            type="button"
            onClick={clearWishlist}
            className="text-xs text-neutral-400 hover:text-white underline transition-colors"
          >
            Clear Wishlist
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 lg:gap-8">
          {wishlistProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  )
}
