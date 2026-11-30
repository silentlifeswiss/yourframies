import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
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

  const count = categoriesList.length
  const loopedCategories = useMemo(() => {
    if (count === 0) return []
    if (count === 1) return categoriesList
    return [...categoriesList, ...categoriesList, ...categoriesList]
  }, [categoriesList, count])

  const initialRenderIndex = count > 1 ? count : 0
  const [activeRenderIndex, setActiveRenderIndex] = useState(initialRenderIndex)
  const [virtualIndex, setVirtualIndex] = useState(initialRenderIndex)
  const [isPaused, setIsPaused] = useState(false)

  const trackRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const lastManualInteractionRef = useRef<number>(0)
  const activeRenderIndexRef = useRef(initialRenderIndex)
  const settleTimerRef = useRef<number | null>(null)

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

  const scrollToRenderIndex = useCallback((targetIdx: number, smooth = true) => {
    const track = trackRef.current
    const card = cardRefs.current[targetIdx]
    if (!track || !card) {
      setActiveRenderIndex(targetIdx)
      setVirtualIndex(targetIdx)
      activeRenderIndexRef.current = targetIdx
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

    if (!smooth) {
      setVirtualIndex(targetIdx)
    }
    setActiveRenderIndex(targetIdx)
    activeRenderIndexRef.current = targetIdx
  }, [])

  // Center the middle copy's first item cleanly on mount / category count change
  useEffect(() => {
    if (count === 0) return
    const middleStart = count > 1 ? count : 0
    const raf = requestAnimationFrame(() => {
      scrollToRenderIndex(middleStart, false)
    })
    return () => cancelAnimationFrame(raf)
  }, [count, scrollToRenderIndex])

  // Silently normalize back into the middle set [count .. 2*count - 1] once scroll settles
  const normalizeLoopPosition = useCallback(() => {
    if (count <= 1) return
    const track = trackRef.current
    const currentIdx = activeRenderIndexRef.current
    if (!track || (currentIdx >= count && currentIdx < count * 2)) return

    const modIdx = ((currentIdx % count) + count) % count
    const middleIdx = count + modIdx
    const currentCard = cardRefs.current[currentIdx]
    const middleCard = cardRefs.current[middleIdx]
    if (!currentCard || !middleCard) return

    const shiftPx = middleCard.offsetLeft - currentCard.offsetLeft
    track.scrollLeft += shiftPx
    activeRenderIndexRef.current = middleIdx
    setActiveRenderIndex(middleIdx)
    setVirtualIndex((prev) => prev + (middleIdx - currentIdx))
  }, [count])

  // Update fisheye virtual index smoothly on horizontal scroll
  const handleTrackScroll = useCallback(() => {
    const track = trackRef.current
    if (!track || loopedCategories.length === 0) return

    const viewportCenter = track.scrollLeft + track.clientWidth / 2
    let closestIdx = activeRenderIndexRef.current
    let minDistance = Infinity

    const centers: number[] = []
    for (let i = 0; i < loopedCategories.length; i++) {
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

    if (centers.length > 1 && centers[0] !== undefined && centers[1] !== undefined) {
      const cardStep = Math.max(1, Math.abs(centers[1] - centers[0]))
      const computedVirtual = (viewportCenter - centers[0]) / cardStep
      setVirtualIndex(Math.max(-0.5, Math.min(loopedCategories.length - 0.5, computedVirtual)))
    } else {
      setVirtualIndex(closestIdx)
    }

    if (closestIdx !== activeRenderIndexRef.current) {
      activeRenderIndexRef.current = closestIdx
      setActiveRenderIndex(closestIdx)
    }

    if (settleTimerRef.current) {
      window.clearTimeout(settleTimerRef.current)
    }
    settleTimerRef.current = window.setTimeout(() => {
      normalizeLoopPosition()
    }, 160)
  }, [loopedCategories.length, normalizeLoopPosition])

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current)
      }
    }
  }, [])

  // Auto-slide seamlessly forward 1 category at a time in idle
  useEffect(() => {
    if (count <= 1) return

    const timer = setInterval(() => {
      if (isPaused) return
      if (Date.now() - lastManualInteractionRef.current < 3600) return

      normalizeLoopPosition()
      const nextIdx = activeRenderIndexRef.current + 1
      scrollToRenderIndex(nextIdx, true)
    }, 3200)

    return () => clearInterval(timer)
  }, [count, isPaused, normalizeLoopPosition, scrollToRenderIndex])

  const markManualInteraction = () => {
    lastManualInteractionRef.current = Date.now()
  }

  const handleStep = (delta: number) => {
    if (count <= 1) return
    markManualInteraction()
    normalizeLoopPosition()
    const targetIdx = activeRenderIndexRef.current + delta
    scrollToRenderIndex(targetIdx, true)
  }

  const activeCategoryIndex = count > 0 ? ((activeRenderIndex % count) + count) % count : 0

  return (
    <section
      aria-label="Categories showcase"
      className="relative bg-neutral-900 text-white overflow-hidden min-h-[270px] sm:min-h-[320px] flex flex-col justify-center border-b border-white/10"
    >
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
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/55 to-neutral-950/70" />
      </div>

      {/* Compact Headless Fisheye Categories Carousel */}
      <div
        className="relative z-10 w-full py-5 sm:py-7"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="relative max-w-7xl mx-auto">
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous category"
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-neutral-950/80 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-lg backdrop-blur-md transition-all hover:scale-105"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next category"
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-neutral-950/80 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-lg backdrop-blur-md transition-all hover:scale-105"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Horizontal Snap + Fisheye Lens Track */}
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            onTouchStart={markManualInteraction}
            onWheel={markManualInteraction}
            onPointerDown={markManualInteraction}
            style={{ perspective: '1000px' }}
            className="flex items-center overflow-x-auto snap-x snap-mandatory gap-3 sm:gap-5 py-4 px-[calc(50%-100px)] sm:px-[calc(50%-115px)] md:px-[calc(50%-125px)] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {loopedCategories.map((cat, idx) => {
              const itemCount = productsList.filter(
                (p) => p.categoryId === cat.id && p.isActive !== false
              ).length

              const offset = idx - virtualIndex
              const absOffset = Math.min(2.5, Math.abs(offset))
              const isFocused = absOffset < 0.45

              // Fisheye lens scale + slight inward tilt on neighbor cards
              const scale = Math.max(0.72, 1.05 - absOffset * 0.16)
              const rotateY = Math.max(-16, Math.min(16, -offset * 8))
              const opacity = Math.max(0.38, 1 - absOffset * 0.28)
              const zIndex = Math.round(20 - absOffset * 5)

              return (
                <Link
                  key={`${cat.id}-${idx}`}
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
                  className={`snap-center shrink-0 w-[200px] sm:w-[230px] md:w-[250px] h-[185px] sm:h-[210px] relative rounded-2xl overflow-hidden bg-neutral-950 flex flex-col justify-end p-4 transition-[box-shadow,border-color] duration-300 ease-out will-change-transform ${
                    isFocused
                      ? 'border-2 border-amber-400/70 shadow-[0_14px_38px_rgba(0,0,0,0.75)]'
                      : 'border border-white/15 shadow-md'
                  }`}
                >
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover"
                      loading="eager"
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
                    <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/35 text-[9px] uppercase tracking-wider text-amber-300 font-semibold">
                      {itemCount} {itemCount === 1 ? 'Design' : 'Designs'}
                    </span>
                    <h2 className="font-serif text-base sm:text-lg font-normal text-white mt-1.5 leading-snug truncate">
                      {cat.name}
                    </h2>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Indicator Dots */}
          {count > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-1">
              {categoriesList.map((cat, idx) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-label={`Show ${cat.name}`}
                  onClick={() => {
                    markManualInteraction()
                    normalizeLoopPosition()
                    scrollToRenderIndex(count + idx, true)
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeCategoryIndex
                      ? 'w-6 bg-amber-400'
                      : 'w-1.5 bg-white/25 hover:bg-white/50'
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
