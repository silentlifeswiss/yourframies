import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { getStoreCategories, syncCategoriesFromApi, Category } from '../../data/categories'
import { getStoreProducts } from '../../data/products'

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1600&q=85', // Minimalist botanical frames
  'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1600&q=85', // Automotive supercar gallery
  'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=1600&q=85', // Minimalist interior wall frame
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=85', // Porsche classic framing
]

interface HeroBannerProps {
  title?: string
  subtitle?: string
  imageUrl?: string
  ctaText?: string
  ctaLink?: string
  badgeText?: string
}

export const HeroBanner: React.FC<HeroBannerProps> = () => {
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [categoriesList, setCategoriesList] = useState<Category[]>(() => getStoreCategories())
  const [productsList, setProductsList] = useState(() => getStoreProducts())

  const [activeIndex, setActiveIndex] = useState(0)
  const [virtualIndex, setVirtualIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const trackRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const lastManualInteractionRef = useRef<number>(0)
  const activeIndexRef = useRef(0)

  // Keep categories & products synced
  useEffect(() => {
    const handleCatUpdate = () => setCategoriesList(getStoreCategories())
    const handleProdUpdate = () => setProductsList(getStoreProducts())
    window.addEventListener('yourframies_categories_updated', handleCatUpdate)
    window.addEventListener('yourframies_products_updated', handleProdUpdate)
    syncCategoriesFromApi().then(setCategoriesList).catch(() => {})
    return () => {
      window.removeEventListener('yourframies_categories_updated', handleCatUpdate)
      window.removeEventListener('yourframies_products_updated', handleProdUpdate)
    }
  }, [])

  // Automatic background slideshow crossfade every 4.5s
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % HERO_IMAGES.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [])

  const scrollToCategory = useCallback((targetIdx: number, smooth = true) => {
    const track = trackRef.current
    const card = cardRefs.current[targetIdx]
    if (!track || !card) {
      setActiveIndex(targetIdx)
      setVirtualIndex(targetIdx)
      activeIndexRef.current = targetIdx
      return
    }

    const trackCenter = track.clientWidth / 2
    const cardCenter = card.offsetLeft + card.clientWidth / 2
    const targetLeft = Math.max(0, cardCenter - trackCenter)

    if (typeof track.scrollTo === 'function') {
      track.scrollTo({
        left: targetLeft,
        behavior: smooth ? 'smooth' : 'auto',
      })
    } else {
      track.scrollLeft = targetLeft
    }

    setActiveIndex(targetIdx)
    activeIndexRef.current = targetIdx
  }, [])

  // Center first category cleanly on mount / category list load
  useEffect(() => {
    if (categoriesList.length === 0) return
    const raf = requestAnimationFrame(() => {
      scrollToCategory(0, false)
    })
    return () => cancelAnimationFrame(raf)
  }, [categoriesList.length, scrollToCategory])

  // Update fisheye virtual index smoothly on horizontal scroll
  const handleTrackScroll = useCallback(() => {
    const track = trackRef.current
    if (!track || categoriesList.length === 0) return

    const viewportCenter = track.scrollLeft + track.clientWidth / 2
    let closestIdx = 0
    let minDistance = Infinity
    let computedVirtual = activeIndexRef.current

    const centers: number[] = []
    for (let i = 0; i < categoriesList.length; i++) {
      const el = cardRefs.current[i]
      if (!el) continue
      const c = el.offsetLeft + el.clientWidth / 2
      centers[i] = c
      const dist = Math.abs(c - viewportCenter)
      if (dist < minDistance) {
        minDistance = dist
        closestIdx = i
      }
    }

    if (centers.length > 1) {
      const cardStep = Math.max(1, Math.abs(centers[1] - centers[0]))
      computedVirtual = (viewportCenter - centers[0]) / cardStep
      setVirtualIndex(Math.max(-0.5, Math.min(categoriesList.length - 0.5, computedVirtual)))
    } else {
      setVirtualIndex(closestIdx)
    }

    if (closestIdx !== activeIndexRef.current) {
      activeIndexRef.current = closestIdx
      setActiveIndex(closestIdx)
    }
  }, [categoriesList.length])

  // Auto-slide 1 category at a time in fisheye style when idle
  useEffect(() => {
    if (categoriesList.length <= 1) return

    const timer = setInterval(() => {
      if (isPaused) return
      if (Date.now() - lastManualInteractionRef.current < 3800) return

      const nextIdx = (activeIndexRef.current + 1) % categoriesList.length
      scrollToCategory(nextIdx, true)
    }, 3400)

    return () => clearInterval(timer)
  }, [categoriesList.length, isPaused, scrollToCategory])

  const markManualInteraction = () => {
    lastManualInteractionRef.current = Date.now()
  }

  const handleStep = (delta: number) => {
    if (categoriesList.length === 0) return
    markManualInteraction()
    const nextIdx = (activeIndexRef.current + delta + categoriesList.length) % categoriesList.length
    scrollToCategory(nextIdx, true)
  }

  return (
    <section className="relative bg-neutral-900 text-white overflow-hidden min-h-[470px] sm:min-h-[560px] flex flex-col justify-center border-b border-white/10">
      {/* Background Photography Slideshow */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {HERO_IMAGES.map((imgUrl, idx) => (
          <img
            key={imgUrl}
            src={imgUrl}
            alt={`Your Framies showcase ${idx + 1}`}
            fetchPriority={idx === 0 ? 'high' : 'low'}
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-in-out ${
              idx === activeImageIndex ? 'opacity-45 scale-100' : 'opacity-0 scale-105'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/60 to-neutral-950/75" />
      </div>

      {/* Categories Fisheye Carousel Showcase */}
      <div
        className="relative z-10 w-full py-10 sm:py-14"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
              Curated Collections
            </span>
            <h1 className="font-serif text-2xl sm:text-4xl text-white mt-1">
              Shop by Category
            </h1>
          </div>

          <Link
            to="/shop"
            className="text-xs font-semibold uppercase tracking-widest text-amber-300 hover:text-amber-200 transition-colors flex items-center gap-1.5 min-h-[36px] shrink-0"
          >
            <span>View All Frames</span>
            <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
          </Link>
        </div>

        {/* Horizontal Snap + Fisheye Lens Track */}
        <div className="relative max-w-7xl mx-auto">
          {/* Desktop Left/Right Controls */}
          {categoriesList.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous category"
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-neutral-950/80 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-xl backdrop-blur-md transition-all hover:scale-105"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next category"
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-neutral-950/80 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-xl backdrop-blur-md transition-all hover:scale-105"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Sideways Scrollable Carousel (1 centered card in focus + fisheye flanking cards) */}
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            onTouchStart={markManualInteraction}
            onWheel={markManualInteraction}
            onPointerDown={markManualInteraction}
            style={{ perspective: '1100px' }}
            className="flex items-center overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-6 py-6 px-[calc(50%-135px)] sm:px-[calc(50%-175px)] md:px-[calc(50%-200px)] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {categoriesList.map((cat, idx) => {
              const count = productsList.filter(
                (p) => p.categoryId === cat.id && p.isActive !== false
              ).length

              const offset = idx - virtualIndex
              const absOffset = Math.min(2.5, Math.abs(offset))
              const isFocused = absOffset < 0.45

              // Smooth fisheye curve: center bulges out (1.06x), sides curve inward & shrink
              const scale = Math.max(0.72, 1.06 - absOffset * 0.17)
              const rotateY = Math.max(-18, Math.min(18, -offset * 9))
              const opacity = Math.max(0.38, 1 - absOffset * 0.28)
              const zIndex = Math.round(20 - absOffset * 5)

              return (
                <Link
                  key={cat.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el
                  }}
                  to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  style={{
                    transform: `scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(2)}deg)`,
                    opacity: Number(opacity.toFixed(2)),
                    zIndex,
                    transformStyle: 'preserve-3d',
                  }}
                  className={`snap-center shrink-0 w-[270px] sm:w-[350px] md:w-[400px] h-[270px] sm:h-[320px] relative rounded-2xl overflow-hidden bg-neutral-950 flex flex-col justify-end p-5 sm:p-7 transition-[box-shadow,border-color] duration-300 ease-out will-change-transform ${
                    isFocused
                      ? 'border-2 border-amber-400/70 shadow-[0_18px_50px_rgba(0,0,0,0.75)]'
                      : 'border border-white/15 shadow-lg'
                  }`}
                >
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover"
                      loading={idx <= 1 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                  )}
                  <div
                    className={`absolute inset-0 transition-opacity duration-300 ${
                      isFocused
                        ? 'bg-gradient-to-t from-black/95 via-black/45 to-transparent'
                        : 'bg-gradient-to-t from-black/95 via-black/65 to-black/25'
                    }`}
                  />

                  <div className="relative z-10 text-white">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/35 text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                      {count} {count === 1 ? 'Design' : 'Designs'}
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-normal text-white mt-2 leading-snug">
                      {cat.name}
                    </h2>
                    {cat.description && (
                      <p className="text-xs text-neutral-300 mt-1.5 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Indicator Dots */}
          {categoriesList.length > 1 && (
            <div className="flex items-center justify-center gap-2 mt-2">
              {categoriesList.map((cat, idx) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-label={`Show ${cat.name}`}
                  onClick={() => {
                    markManualInteraction()
                    scrollToCategory(idx, true)
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? 'w-7 bg-amber-400'
                      : 'w-2 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
