import React, { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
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

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams)
    if (slug === 'all') {
      next.delete('category')
    } else {
      next.set('category', slug)
    }
    setSearchParams(next)
  }

  return (
    <div className="min-h-screen py-6 sm:py-10 bg-neutral-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clean A4 + Rs 225 Header & Interactive Collection Filter Rail */}
        <div className="pb-4 border-b border-white/10 mb-5 sm:mb-7 space-y-4">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div
              aria-hidden="true"
              className="pointer-events-none select-none flex items-baseline gap-2.5 sm:gap-4"
            >
              <h1 className="font-serif text-5xl sm:text-7xl md:text-8xl font-bold leading-none tracking-tight text-emerald-400">
                A4
              </h1>
              <span className="font-serif text-2xl sm:text-4xl md:text-5xl font-bold leading-none tracking-tight whitespace-nowrap text-amber-300">
                Rs 225
              </span>
            </div>

            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams)
                  next.delete('search')
                  setSearchParams(next)
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neutral-900 border border-white/15 text-xs text-neutral-300 hover:text-white transition-colors"
              >
                <span>Search: &ldquo;{searchQuery}&rdquo;</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {categoriesList.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors ${
                  activeCategorySlug === 'all'
                    ? 'bg-amber-400 text-neutral-950'
                    : 'bg-neutral-900 text-neutral-300 border border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                All ({productsList.filter((p) => p.isActive !== false).length})
              </button>
              {categoriesList.map((cat) => {
                const count = productsList.filter(
                  (p) => p.categoryId === cat.id && p.isActive !== false
                ).length
                const isActive = activeCategorySlug === cat.slug
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.slug)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-amber-400 text-neutral-950 font-semibold'
                        : 'bg-neutral-900 text-neutral-300 border border-white/10 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center bg-neutral-900/60 rounded-lg border border-white/10">
            <SlidersHorizontal className="w-8 h-8 text-neutral-500 mx-auto mb-3" />
            <h3 className="text-sm font-medium text-neutral-200">No frames found</h3>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="mt-5 px-5 py-2.5 rounded-md bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs uppercase tracking-wider font-bold transition-colors"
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
