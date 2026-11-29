import React, { useState, useEffect } from 'react'
import { Sparkles } from 'lucide-react'
import { getStoreProducts, syncProductsFromApi } from '../../data/products'
import { ProductCard } from '../product/ProductCard'

export const ProductCarousel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'bestsellers' | 'new-arrivals'>('bestsellers')
  const [productsList, setProductsList] = useState(() => getStoreProducts())

  useEffect(() => {
    const handleUpdate = () => setProductsList(getStoreProducts())
    window.addEventListener('yourframies_products_updated', handleUpdate)
    syncProductsFromApi().then(setProductsList)
    return () => window.removeEventListener('yourframies_products_updated', handleUpdate)
  }, [])

  const activeProducts = productsList.filter((p) => p.isActive !== false)
  const productsToShow =
    activeTab === 'bestsellers'
      ? activeProducts.slice(0, 4)
      : activeProducts.slice(4, 8).length > 0
        ? activeProducts.slice(4, 8)
        : activeProducts.slice(0, 4)

  return (
    <>
      {/* A4 Section */}
      <section className="py-10 sm:py-16 bg-white/5 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-10 gap-4">
            <div className="flex items-center justify-between sm:justify-start gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>21 × 29.7 cm · Premium Frames</span>
                </span>
                <h2 className="font-serif text-3xl sm:text-5xl text-white font-bold mt-1 tracking-tight">
                  A4
                </h2>
              </div>
              {/* Mobile Right-most Price */}
              <div className="sm:hidden px-3.5 py-1.5 rounded-xl bg-amber-400/10 border border-amber-400/30">
                <span className="text-xl font-black font-mono text-amber-300">₹225</span>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-6">
              {/* Tab Switcher */}
              <div className="inline-flex p-1 bg-white/10 rounded-full border border-white/20">
                <button
                  type="button"
                  onClick={() => setActiveTab('bestsellers')}
                  className={`px-3.5 sm:px-5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold tracking-wider uppercase rounded-full transition-all ${
                    activeTab === 'bestsellers'
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 font-bold shadow-sm'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  Bestsellers
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('new-arrivals')}
                  className={`px-3.5 sm:px-5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold tracking-wider uppercase rounded-full transition-all ${
                    activeTab === 'new-arrivals'
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 font-bold shadow-sm'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  New Arrivals
                </button>
              </div>

              {/* Desktop Right-most Price */}
              <div className="hidden sm:flex items-center px-4 py-2 rounded-2xl bg-amber-400/10 border border-amber-400/30 shadow-[0_0_20px_rgba(251,191,36,0.15)]">
                <span className="text-2xl lg:text-3xl font-black font-mono text-amber-300 tracking-tight">
                  ₹225
                </span>
              </div>
            </div>
          </div>

          {/* Product Grid - 2 cols on mobile */}
          {productsToShow.length === 0 ? (
            <div className="py-14 px-6 bg-white/5 border border-dashed border-white/20 rounded-xl text-center">
              <p className="text-sm font-semibold text-neutral-200">Catalog coming soon</p>
              <p className="text-xs text-neutral-400 mt-1">
                Frames published in the Admin Panel will appear here automatically.
              </p>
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
      <section className="py-10 sm:py-16 bg-white/5 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6 sm:mb-10">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                <span>29.7 × 42 cm · Large Gallery Size</span>
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl text-white font-bold mt-1 tracking-tight">
                A3
              </h2>
            </div>

            {/* Right-most Price for A3 */}
            <div className="flex items-center px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl bg-white/10 border border-white/20 shadow-sm">
              <span className="text-xl sm:text-2xl lg:text-3xl font-black font-mono text-neutral-300 tracking-tight">
                ₹??
              </span>
            </div>
          </div>

          {/* Coming Soon display instead of products */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-8 sm:p-14 text-center backdrop-blur-xl">
            <div className="relative z-10 max-w-lg mx-auto flex flex-col items-center">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest bg-amber-400/10 text-amber-300 border border-amber-400/25 mb-4 shadow-[0_0_15px_rgba(251,191,36,0.15)]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Coming Soon</span>
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl text-white font-bold mb-2">
                A3 Statement Frames Dropping Soon
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-md leading-relaxed">
                Double the scale, twice the impact. Our handcrafted 29.7 × 42 cm gallery frames with high-clarity shatterproof acrylic will be available soon.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
