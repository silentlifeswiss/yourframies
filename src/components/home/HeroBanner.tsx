import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getStoreCategories, syncCategoriesFromApi, Category } from '../../data/categories'
import { getStoreProducts, syncProductsFromApi } from '../../data/products'

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1080&q=75',
  'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1080&q=75',
  'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=1080&q=75',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1080&q=75',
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

  const [activeRealIndex, setActiveRealIndex] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const count = categoriesList.length
  const stepPxRef = useRef(typeof window !== 'undefined' && window.innerWidth < 640 ? 224 : 296)
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const currentPosRef = useRef(0)
  const targetPosRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number>(0)
  const isPausedRef = useRef(false)
  const isDraggingRef = useRef(false)
  const hasDraggedRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartPosRef = useRef(0)
  const lastManualInteractionRef = useRef<number>(0)
  const wheelSnapTimerRef = useRef<number | null>(null)
  const activeRealIndexRef = useRef(0)

  // Direct DOM GPU style application (zero React re-renders per frame)
  const applyTransforms = useCallback(
    (pos: number) => {
      if (count === 0) return
      const stepPx = stepPxRef.current
      const wrappedVirtual = ((pos % count) + count) % count

      for (let idx = 0; idx < count; idx++) {
        const el = cardRefs.current[idx]
        if (!el) continue

        let offset = (((idx - wrappedVirtual) % count) + count) % count
        if (count > 1 && offset > count / 2) {
          offset -= count
        }

        const absOffset = Math.abs(offset)
        const scale = Math.max(0.68, 1.06 - absOffset * 0.17)
        const rotateY = Math.max(-22, Math.min(22, -offset * 11))
        const translateX = offset * stepPx
        const opacity = absOffset > 2.25 ? 0 : Math.max(0, 1 - absOffset * 0.34)
        const zIndex = Math.round(30 - absOffset * 6)

        el.style.transform = `translate3d(calc(-50% + ${translateX.toFixed(2)}px), -50%, 0) scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(2)}deg)`
        el.style.opacity = opacity.toFixed(3)
        el.style.zIndex = String(zIndex)
        el.style.pointerEvents = absOffset > 1.8 ? 'none' : 'auto'
        el.style.borderColor = absOffset < 0.45 ? 'rgba(251, 191, 36, 0.75)' : 'rgba(255, 255, 255, 0.15)'
      }

      const nextReal = (((Math.round(pos) % count) + count) % count)
      if (nextReal !== activeRealIndexRef.current) {
        activeRealIndexRef.current = nextReal
        setActiveRealIndex(nextReal)
      }
    },
    [count]
  )

  // Apply initial positions whenever categories count/list changes
  useEffect(() => {
    applyTransforms(currentPosRef.current)
  }, [categoriesList, applyTransforms])

  // Keep categories & products synced
  useEffect(() => {
    const handleCatUpdate = () => setCategoriesList(getStoreCategories())
    const handleProdUpdate = () => setProductsList(getStoreProducts())
    window.addEventListener('yourframies_categories_updated', handleCatUpdate)
    window.addEventListener('yourframies_products_updated', handleProdUpdate)
    syncCategoriesFromApi().then(setCategoriesList).catch(() => {})
    syncProductsFromApi().then(setProductsList).catch(() => {})
    return () => {
      window.removeEventListener('yourframies_categories_updated', handleCatUpdate)
      window.removeEventListener('yourframies_products_updated', handleProdUpdate)
    }
  }, [])

  // Responsive step spacing
  useEffect(() => {
    const onResize = () => {
      stepPxRef.current = window.innerWidth < 640 ? 224 : 296
      applyTransforms(currentPosRef.current)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [applyTransforms])

  // Automatic background slideshow crossfade every 2.8s
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % HERO_IMAGES.length)
    }, 2800)
    return () => clearInterval(timer)
  }, [])

  // Frame-rate-independent GPU spring animation loop (0 React re-renders during motion)
  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return
    lastFrameTimeRef.current = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000))
      lastFrameTimeRef.current = now

      if (isDraggingRef.current) {
        applyTransforms(currentPosRef.current)
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      const diff = targetPosRef.current - currentPosRef.current
      if (Math.abs(diff) < 0.0015) {
        currentPosRef.current = targetPosRef.current
        applyTransforms(targetPosRef.current)
        rafRef.current = null
        return
      }

      const factor = 1 - Math.exp(-10 * dt)
      const next = currentPosRef.current + diff * factor
      currentPosRef.current = next
      applyTransforms(next)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [applyTransforms])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (wheelSnapTimerRef.current) window.clearTimeout(wheelSnapTimerRef.current)
    }
  }, [])

  const markManualInteraction = useCallback(() => {
    lastManualInteractionRef.current = Date.now()
  }, [])

  const goToTarget = useCallback(
    (nextTarget: number) => {
      targetPosRef.current = nextTarget
      startAnimationLoop()
    },
    [startAnimationLoop]
  )

  const handleStep = (delta: number) => {
    if (count <= 1) return
    markManualInteraction()
    goToTarget(Math.round(targetPosRef.current) + delta)
  }

  // Auto-slide smoothly forward 1 category at a time when idle
  useEffect(() => {
    if (count <= 1) return

    const timer = setInterval(() => {
      if (isPausedRef.current || isDraggingRef.current) return
      if (Date.now() - lastManualInteractionRef.current < 2200) return

      goToTarget(Math.round(targetPosRef.current) + 1)
    }, 1800)

    return () => clearInterval(timer)
  }, [count, goToTarget])

  // Pointer drag / touch swipe sideways handling (activate drag only after 12px horizontal swipe)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (count <= 1) return
    if (e.button !== 0 && e.pointerType === 'mouse') return

    markManualInteraction()
    isDraggingRef.current = false
    hasDraggedRef.current = false
    dragStartXRef.current = e.clientX
    dragStartPosRef.current = currentPosRef.current

    const handleWindowMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - dragStartXRef.current
      if (!isDraggingRef.current) {
        if (Math.abs(dx) <= 12) return
        isDraggingRef.current = true
        hasDraggedRef.current = true
        setIsDragging(true)
        startAnimationLoop()
      }
      const nextPos = dragStartPosRef.current - dx / stepPxRef.current
      targetPosRef.current = nextPos
      currentPosRef.current = nextPos
      applyTransforms(nextPos)
    }

    const handleWindowUp = () => {
      window.removeEventListener('pointermove', handleWindowMove)
      window.removeEventListener('pointerup', handleWindowUp)
      window.removeEventListener('pointercancel', handleWindowUp)

      if (isDraggingRef.current) {
        isDraggingRef.current = false
        setIsDragging(false)
        markManualInteraction()
        goToTarget(Math.round(currentPosRef.current))
      }
      window.setTimeout(() => {
        hasDraggedRef.current = false
      }, 80)
    }

    window.addEventListener('pointermove', handleWindowMove)
    window.addEventListener('pointerup', handleWindowUp)
    window.addEventListener('pointercancel', handleWindowUp)
  }

  // Horizontal trackpad wheel support (leaves vertical page scrolling native)
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (count <= 1) return
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return

    markManualInteraction()
    const nextPos = targetPosRef.current + e.deltaX / stepPxRef.current
    targetPosRef.current = nextPos
    currentPosRef.current = nextPos
    applyTransforms(nextPos)

    if (wheelSnapTimerRef.current) {
      window.clearTimeout(wheelSnapTimerRef.current)
    }
    wheelSnapTimerRef.current = window.setTimeout(() => {
      goToTarget(Math.round(currentPosRef.current))
    }, 110)
  }

  const handleDotClick = (targetRealIdx: number) => {
    if (count <= 1) return
    markManualInteraction()
    const currentRounded = Math.round(targetPosRef.current)
    const currentMod = ((currentRounded % count) + count) % count
    let shortestDelta = targetRealIdx - currentMod
    if (shortestDelta > count / 2) shortestDelta -= count
    if (shortestDelta < -count / 2) shortestDelta += count
    goToTarget(currentRounded + shortestDelta)
  }

  return (
    <section
      aria-label="Categories showcase"
      className="relative bg-neutral-950 text-white overflow-hidden min-h-[220px] sm:min-h-[255px] flex flex-col justify-center"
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
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-in-out ${
              idx === activeImageIndex ? 'opacity-40' : 'opacity-0'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/60 via-neutral-950/35 to-neutral-950" />
      </div>

      {/* Headless Circular Fisheye Categories Stage */}
      <div
        className="relative z-10 w-full pt-4 pb-4 sm:pt-5 sm:pb-5"
        onMouseEnter={() => {
          isPausedRef.current = true
        }}
        onMouseLeave={() => {
          isPausedRef.current = false
        }}
      >
        <div className="relative max-w-7xl mx-auto">
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous category"
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-neutral-950/85 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-lg transition-transform hover:scale-105"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next category"
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-neutral-950/85 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-lg transition-transform hover:scale-105"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Smooth 60fps Direct-DOM Circular Fisheye Viewport */}
          <div
            onPointerDown={handlePointerDown}
            onWheel={handleWheel}
            style={{ perspective: '1100px', WebkitPerspective: '1100px', touchAction: 'pan-y' }}
            className={`relative w-full h-[168px] sm:h-[200px] select-none overflow-hidden ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {categoriesList.map((cat, idx) => {
              const itemCount = productsList.filter(
                (p) => p.categoryId === cat.id && p.isActive !== false
              ).length

              return (
                <Link
                  key={cat.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el
                  }}
                  to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  draggable={false}
                  onClick={(e) => {
                    if (hasDraggedRef.current) {
                      e.preventDefault()
                    }
                  }}
                  style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                  className="absolute left-1/2 top-1/2 w-[250px] sm:w-[330px] h-[136px] sm:h-[168px] rounded-lg overflow-hidden bg-neutral-950 border border-white/15 shadow-lg flex flex-col justify-end p-4 will-change-transform"
                >
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15" />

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
                  onClick={() => handleDotClick(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeRealIndex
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
