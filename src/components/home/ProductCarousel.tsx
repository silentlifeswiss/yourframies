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
      <section className="pt-4 pb-12 sm:pt-6 sm:pb-16 bg-gradient-to-b from-neutral-950 via-neutral-950/90 to-neutral-950/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Big Readable Green-Shaded A4 in the Gap Between Carousel & Product Cards */}
          <div className="flex justify-center py-3 sm:py-5 mb-3 sm:mb-5 select-none">
            <h2 className="font-serif text-7xl sm:text-8xl md:text-9xl font-black leading-none tracking-tight bg-gradient-to-b from-emerald-300 via-emerald-400/85 to-emerald-700/45 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(16,185,129,0.28)]">
              A4
            </h2>
          </div>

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
          <div className="flex justify-center py-2 sm:py-4 mb-3 sm:mb-5 select-none">
            <h2 className="font-serif text-6xl sm:text-7xl md:text-8xl font-black leading-none tracking-tight bg-gradient-to-b from-emerald-400/70 via-emerald-500/45 to-emerald-800/25 bg-clip-text text-transparent">
              A3
            </h2>
          </div>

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
      </section>
    </>
  )
}
