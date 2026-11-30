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
      {/* A4 Section - Seamless blend from Hero with Big Background A4 */}
      <section className="relative pt-14 pb-12 sm:pt-20 sm:pb-16 bg-gradient-to-b from-neutral-950 via-neutral-950/90 to-neutral-950/70 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-1 sm:top-2 flex justify-center overflow-hidden"
        >
          <span className="font-serif text-[135px] sm:text-[200px] md:text-[250px] font-black leading-[0.82] tracking-tighter bg-gradient-to-b from-white/[0.15] via-white/[0.06] to-transparent bg-clip-text text-transparent">
            A4
          </span>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10">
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
      <section className="relative pt-12 pb-12 sm:pt-16 sm:pb-14 bg-gradient-to-b from-neutral-950/70 to-white/[0.04] border-b border-white/10 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-1 flex justify-center overflow-hidden"
        >
          <span className="font-serif text-[110px] sm:text-[165px] font-black leading-[0.85] tracking-tighter bg-gradient-to-b from-white/[0.10] via-white/[0.04] to-transparent bg-clip-text text-transparent">
            A3
          </span>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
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
