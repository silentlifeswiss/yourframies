import React, { useState, useEffect } from 'react'
import { Sparkles } from 'lucide-react'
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
      <section className="pt-1 pb-12 sm:pt-2 sm:pb-16 bg-gradient-to-b from-neutral-950 via-neutral-950/90 to-neutral-950/70 overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Oversized Left-Aligned Green A4 tucked slightly higher behind top of Product Cards */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-2 sm:-top-4 left-4 sm:left-6 lg:left-8 z-0"
          >
            <h2 className="font-serif text-[145px] sm:text-[220px] md:text-[280px] lg:text-[320px] font-black leading-[0.78] tracking-tighter bg-gradient-to-b from-emerald-300 via-emerald-400/80 to-emerald-700/30 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(16,185,129,0.25)]">
              A4
            </h2>
          </div>

          <div className="relative z-10 pt-16 sm:pt-24 md:pt-32 lg:pt-36">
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
        </div>
      </section>

      {/* A3 Section - Coming Soon */}
      <section className="py-10 sm:py-14 bg-gradient-to-b from-neutral-950/70 to-white/[0.04] border-b border-white/10 overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 left-4 sm:left-6 lg:left-8 z-0"
          >
            <h2 className="font-serif text-[115px] sm:text-[175px] md:text-[220px] font-black leading-[0.78] tracking-tighter bg-gradient-to-b from-emerald-400/65 via-emerald-500/40 to-emerald-800/20 bg-clip-text text-transparent">
              A3
            </h2>
          </div>

          <div className="relative z-10 pt-16 sm:pt-24 md:pt-28">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-8 sm:p-12 text-center backdrop-blur-md">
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
        </div>
      </section>
    </>
  )
}
