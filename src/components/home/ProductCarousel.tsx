import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { getStoreProducts, syncProductsFromApi } from '../../data/products'
import { ProductCard } from '../product/ProductCard'
import { Product } from '../../types'

interface SlidingProductRowProps {
  products: Product[]
  intervalMs: number
  initialDelayMs?: number
}

const SlidingProductRow: React.FC<SlidingProductRowProps> = ({
  products,
  intervalMs,
  initialDelayMs = 0,
}) => {
  const count = products.length
  const [stepIndex, setStepIndex] = useState(0)
  const [animateTransition, setAnimateTransition] = useState(true)
  const [isPaused, setIsPaused] = useState(false)
  const touchStartXRef = useRef<number | null>(null)

  const canSlide = count > 2
  const displayItems = canSlide ? [...products, products[0], products[1]] : products

  useEffect(() => {
    setStepIndex(0)
    setAnimateTransition(true)
  }, [count])

  useEffect(() => {
    if (!canSlide || isPaused) return

    let intervalId: number | undefined
    const delayId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setAnimateTransition(true)
        setStepIndex((prev) => prev + 1)
      }, intervalMs)
    }, initialDelayMs)

    return () => {
      window.clearTimeout(delayId)
      if (intervalId) window.clearInterval(intervalId)
    }
  }, [canSlide, isPaused, intervalMs, initialDelayMs])

  // Seamlessly reset after sliding onto the cloned wrap item
  useEffect(() => {
    if (!canSlide || stepIndex < count) return
    const resetTimer = window.setTimeout(() => {
      setAnimateTransition(false)
      setStepIndex(0)
    }, 720)
    return () => window.clearTimeout(resetTimer)
  }, [canSlide, stepIndex, count])

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true)
    touchStartXRef.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (canSlide && touchStartXRef.current !== null) {
      const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
      const dx = endX - touchStartXRef.current
      if (Math.abs(dx) > 40) {
        setAnimateTransition(true)
        setStepIndex((prev) => {
          if (dx < 0) return prev + 1
          return prev > 0 ? prev - 1 : count - 1
        })
      }
    }
    touchStartXRef.current = null
    window.setTimeout(() => setIsPaused(false), 2000)
  }

  return (
    <div
      className="overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`flex ${
          animateTransition ? 'transition-transform duration-700 ease-in-out' : ''
        }`}
        style={{
          transform: `translate3d(-${stepIndex * 50}%, 0, 0)`,
        }}
      >
        {displayItems.map((product, idx) => (
          <div key={`${product.id}-${idx}`} className="w-1/2 shrink-0 px-1.5 sm:px-3">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  )
}

export const ProductCarousel: React.FC = () => {
  const [productsList, setProductsList] = useState(() => getStoreProducts())

  useEffect(() => {
    const handleUpdate = () => setProductsList(getStoreProducts())
    window.addEventListener('yourframies_products_updated', handleUpdate)
    syncProductsFromApi().then(setProductsList)
    return () => window.removeEventListener('yourframies_products_updated', handleUpdate)
  }, [])

  const activeProducts = productsList.filter((p) => p.isActive !== false)

  // Split products into 2 staggered rows (Row 1: even indices, Row 2: odd indices)
  const rowOneRaw = activeProducts.filter((_, idx) => idx % 2 === 0)
  const rowTwoRaw = activeProducts.filter((_, idx) => idx % 2 === 1)
  const rowOneProducts = rowOneRaw.length > 0 ? rowOneRaw : activeProducts
  const rowTwoProducts =
    rowTwoRaw.length >= 2
      ? rowTwoRaw
      : activeProducts.length > 1
        ? [...activeProducts.slice(Math.ceil(activeProducts.length / 2)), ...rowTwoRaw].slice(
            0,
            Math.max(2, activeProducts.length)
          )
        : activeProducts

  return (
    <>
      {/* A4 Section - Seamless blend from Hero */}
      <section className="relative z-10 pt-2 pb-12 sm:pt-3 sm:pb-16 bg-gradient-to-b from-neutral-950 via-neutral-950/90 to-neutral-950/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Row: Left Green A4 + Yellow-Gradient Rs 225 | Right-Aligned More Button */}
          <div className="flex items-center justify-between gap-3">
            <div
              aria-hidden="true"
              className="pointer-events-none select-none flex items-baseline gap-2.5 sm:gap-5"
            >
              <h2 className="font-serif text-[88px] sm:text-[135px] md:text-[175px] lg:text-[200px] font-black leading-[1.1] py-1 pr-2 tracking-tight bg-gradient-to-b from-emerald-200 via-emerald-400/90 to-emerald-600/45 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(16,185,129,0.28)]">
                A4
              </h2>
              <span className="relative -top-2 sm:-top-3 md:-top-4 font-serif text-[36px] sm:text-[54px] md:text-[70px] lg:text-[82px] font-black leading-[1.15] py-1 pr-2 tracking-tight whitespace-nowrap bg-gradient-to-b from-yellow-200 via-yellow-400/95 to-amber-600/50 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(250,204,21,0.3)]">
                Rs 225
              </span>
            </div>

            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 hover:brightness-105 text-neutral-950 text-xs font-extrabold uppercase tracking-widest transition-all active:scale-95 shrink-0 shadow-[0_4px_16px_rgba(251,191,36,0.3)]"
            >
              <span>More</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </Link>
          </div>

          {/* 2-Column x 2-Row Staggered Auto-Sliding Carousels */}
          <div className="mt-2 sm:mt-4">
            {activeProducts.length === 0 ? (
              <div className="py-14 px-6 bg-white/5 border border-dashed border-white/20 rounded-xl text-center">
                <p className="text-sm font-semibold text-neutral-200">Catalog coming soon</p>
              </div>
            ) : (
              <div className="-mx-1.5 sm:-mx-3 space-y-3 sm:space-y-6">
                <SlidingProductRow products={rowOneProducts} intervalMs={2400} initialDelayMs={0} />
                {activeProducts.length > 1 && (
                  <SlidingProductRow products={rowTwoProducts} intervalMs={3500} initialDelayMs={900} />
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* A3 Section - Clean Left-Aligned Green A3 above Coming Soon Card */}
      <section className="relative z-10 pt-4 pb-12 sm:pt-6 sm:pb-16 bg-gradient-to-b from-neutral-950/70 to-white/[0.04] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none flex items-baseline"
          >
            <h2 className="font-serif text-[88px] sm:text-[135px] md:text-[175px] lg:text-[200px] font-black leading-[1.1] py-1 pr-2 tracking-tight bg-gradient-to-b from-emerald-200 via-emerald-400/90 to-emerald-600/45 bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(16,185,129,0.28)]">
              A3
            </h2>
          </div>

          <div className="mt-2 sm:mt-4">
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
