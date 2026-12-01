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
      <section className="relative z-10 pt-2 pb-20 sm:pt-4 sm:pb-24 md:pb-28 bg-gradient-to-b from-neutral-950 via-neutral-950/90 to-neutral-950/70 overflow-x-clip">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Left-Aligned Green A4 + Smaller Matching Serif Yellow-Gradient 225 */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-11 sm:-top-14 md:-top-16 lg:-top-20 left-4 sm:left-6 lg:left-8 z-0 flex items-baseline gap-2.5 sm:gap-4"
          >
            <h2 className="font-serif text-[92px] sm:text-[145px] md:text-[185px] lg:text-[210px] font-black leading-[0.88] tracking-tighter bg-gradient-to-b from-emerald-200 via-emerald-400/90 to-emerald-600/45 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(16,185,129,0.28)]">
              A4
            </h2>
            <span className="font-serif text-[44px] sm:text-[68px] md:text-[86px] lg:text-[98px] font-black leading-[0.88] tracking-tighter bg-gradient-to-b from-yellow-200 via-yellow-400/90 to-amber-600/45 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(250,204,21,0.28)]">
              225
            </span>
          </div>

          <div className="relative z-10 pt-8 sm:pt-14 md:pt-20 lg:pt-20">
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

      {/* A3 Section - Matching Left-Aligned Green A3 */}
      <section className="relative z-10 pt-2 pb-12 sm:pt-4 sm:pb-16 bg-gradient-to-b from-neutral-950/70 to-white/[0.04] border-b border-white/10 overflow-x-clip">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-11 sm:-top-14 md:-top-16 lg:-top-20 left-4 sm:left-6 lg:left-8 z-0"
          >
            <h2 className="font-serif text-[92px] sm:text-[145px] md:text-[185px] lg:text-[210px] font-black leading-[0.88] tracking-tighter bg-gradient-to-b from-emerald-200 via-emerald-400/90 to-emerald-600/45 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(16,185,129,0.28)]">
              A3
            </h2>
          </div>

          <div className="relative z-10 pt-8 sm:pt-14 md:pt-20 lg:pt-20">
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
