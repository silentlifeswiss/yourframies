import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { getStoreProducts, syncProductsFromApi } from '../../data/products'
import { ProductCard } from '../product/ProductCard'

export const ProductCarousel: React.FC = () => {
  const [productsList, setProductsList] = useState(() => getStoreProducts())

  useEffect(() => {
    const handleUpdate = () => setProductsList(getStoreProducts())
    window.addEventListener('yourframies_products_updated', handleUpdate)
    syncProductsFromApi().then(setProductsList)
    return () => window.removeEventListener('yourframies_products_updated', handleUpdate)
  }, [])

  const activeProducts = productsList.filter((p) => p.isActive !== false)
  const productsToShow = activeProducts.slice(0, 4)

  return (
    <>
      {/* A4 Section - Seamless blend from Hero */}
      <section className="pt-6 pb-12 sm:pt-8 sm:pb-16 bg-gradient-to-b from-neutral-950 via-neutral-950/90 to-neutral-950/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8">
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-xl shadow-[0_8px_28px_rgba(0,0,0,0.45)] hover:border-amber-400/50 hover:bg-white/[0.09] transition-all group active:scale-[0.98]"
            >
              <h2 className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-xl bg-white/10 font-serif text-xl sm:text-2xl font-bold text-white tracking-tight leading-none">
                A4
              </h2>
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 sm:px-5 sm:py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 font-mono text-lg sm:text-xl font-extrabold tracking-tight leading-none shadow-[0_2px_14px_rgba(251,191,36,0.35)]">
                <span>₹225</span>
                <ArrowUpRight className="w-4 h-4 stroke-[2.5] opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </span>
            </Link>
          </div>

          {/* Product Grid - 2 cols on mobile */}
          {productsToShow.length === 0 ? (
            <div className="py-14 px-6 bg-white/5 border border-dashed border-white/20 rounded-xl text-center">
              <p className="text-sm font-semibold text-neutral-200">Catalog coming soon</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 lg:gap-8">
              {productsToShow.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* A3 Section - Coming Soon */}
      <section className="py-10 sm:py-14 bg-gradient-to-b from-neutral-950/70 to-white/[0.04] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8">
            <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-xl">
              <h2 className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-xl bg-white/10 font-serif text-xl sm:text-2xl font-bold text-white tracking-tight leading-none">
                A3
              </h2>
              <span className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-xl bg-white/[0.04] border border-white/10 font-mono text-lg sm:text-xl font-bold text-neutral-400 tracking-tight leading-none">
                ₹??
              </span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-8 sm:p-12 text-center backdrop-blur-xl">
            <div className="relative z-10 max-w-md mx-auto flex flex-col items-center">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest bg-amber-400/10 text-amber-300 border border-amber-400/25 mb-3 shadow-[0_0_15px_rgba(251,191,36,0.15)]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Coming Soon</span>
              </span>
              <h3 className="font-serif text-xl sm:text-2xl text-white font-bold">
                A3 Frames Dropping Soon
              </h3>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
