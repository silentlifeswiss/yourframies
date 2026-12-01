import React, { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { getStoreProducts, syncProductsFromApi } from '../data/products'
import { getStoreCategories, syncCategoriesFromApi, Category } from '../data/categories'
import { ProductCard } from '../components/product/ProductCard'

export const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategorySlug = searchParams.get('category') || 'all'
  const searchQuery = searchParams.get('search') || ''

  const [productsList, setProductsList] = useState(() => getStoreProducts())
  const [categoriesList, setCategoriesList] = useState<Category[]>(() => getStoreCategories())

  useEffect(() => {
    const handleUpdate = () => setProductsList(getStoreProducts())
    const handleCatUpdate = () => setCategoriesList(getStoreCategories())

    window.addEventListener('yourframies_products_updated', handleUpdate)
    window.addEventListener('yourframies_categories_updated', handleCatUpdate)

    syncProductsFromApi().then(setProductsList)
    syncCategoriesFromApi().then(setCategoriesList)

    return () => {
      window.removeEventListener('yourframies_products_updated', handleUpdate)
      window.removeEventListener('yourframies_categories_updated', handleCatUpdate)
    }
  }, [])

  const filteredProducts = useMemo(() => {
    return productsList.filter((product) => {
      if (product.isActive === false) return false

      if (activeCategorySlug !== 'all') {
        const cat = categoriesList.find((c) => c.slug === activeCategorySlug)
        if (cat && product.categoryId !== cat.id) return false
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchesTitle = product.title.toLowerCase().includes(q)
        const matchesDesc = product.description.toLowerCase().includes(q)
        if (!matchesTitle && !matchesDesc) return false
      }

      return true
    })
  }, [productsList, categoriesList, activeCategorySlug, searchQuery])

  return (
    <div className="min-h-screen py-4 sm:py-10 bg-gradient-to-b from-neutral-950 via-neutral-950/90 to-neutral-950/75">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Exact Home-Style Green A4 + Yellow-Gradient Rs 225 */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none flex items-baseline gap-2.5 sm:gap-5 mb-2 sm:mb-4"
        >
          <h1 className="font-serif text-[88px] sm:text-[135px] md:text-[175px] lg:text-[200px] font-black leading-[1.1] py-1 pr-2 tracking-tight bg-gradient-to-b from-emerald-200 via-emerald-400/90 to-emerald-600/45 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(16,185,129,0.28)]">
            A4
          </h1>
          <span className="relative -top-2 sm:-top-3 md:-top-4 font-serif text-[36px] sm:text-[54px] md:text-[70px] lg:text-[82px] font-black leading-[1.15] py-1 pr-2 tracking-tight whitespace-nowrap bg-gradient-to-b from-yellow-200 via-yellow-400/95 to-amber-600/50 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(250,204,21,0.3)]">
            Rs 225
          </span>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-24 text-center bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
            <SlidersHorizontal className="w-10 h-10 text-neutral-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-neutral-200">No frames found</h3>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="mt-5 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 text-xs uppercase tracking-wider font-bold shadow-md hover:brightness-105 transition-all"
            >
              Show All Frames
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 lg:gap-8">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
