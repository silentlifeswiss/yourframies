import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getStoreCategories, syncCategoriesFromApi, Category } from '../../data/categories'
import { getStoreProducts, syncProductsFromApi } from '../../data/products'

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

  const [virtualPos, setVirtualPos] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [stepPx, setStepPx] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 224 : 296
  )

  const count = categoriesList.length

  const currentPosRef = useRef(0)
  const targetPosRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number>(0)
  const isDraggingRef = useRef(false)
  const hasDraggedRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartPosRef = useRef(0)
  const lastManualInteractionRef = useRef<number>(0)
  const wheelSnapTimerRef = useRef<number | null>(null)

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
      setStepPx(window.innerWidth < 640 ? 224 : 296)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Automatic background slideshow crossfade every 2.8s
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % HERO_IMAGES.length)
    }, 2800)
    return () => clearInterval(timer)
  }, [])

  // Frame-rate-independent smooth spring animation loop
  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return
    lastFrameTimeRef.current = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000))
      lastFrameTimeRef.current = now

      const target = targetPosRef.current
      const current = currentPosRef.current
      const diff = target - current

      if (isDraggingRef.current) {
        currentPosRef.current = target
        setVirtualPos(target)
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      if (Math.abs(diff) < 0.0015) {
        currentPosRef.current = target
        setVirtualPos(target)
        rafRef.current = null
        return
      }

      const factor = 1 - Math.exp(-10 * dt)
      const next = current + diff * factor
      currentPosRef.current = next
      setVirtualPos(next)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
      }
      if (wheelSnapTimerRef.current) {
        window.clearTimeout(wheelSnapTimerRef.current)
      }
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

  // Auto-slide smoothly forward 1 category at a time when idle (zero jump at loop wrap)
  useEffect(() => {
    if (count <= 1) return

    const timer = setInterval(() => {
      if (isPaused || isDraggingRef.current) return
      if (Date.now() - lastManualInteractionRef.current < 2200) return

      goToTarget(Math.round(targetPosRef.current) + 1)
    }, 1800)

    return () => clearInterval(timer)
  }, [count, isPaused, goToTarget])

  // Pointer drag / touch swipe sideways handling (activate drag only after 12px horizontal swipe so mobile taps stay crisp)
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
      const nextPos = dragStartPosRef.current - dx / stepPx
      targetPosRef.current = nextPos
      currentPosRef.current = nextPos
      setVirtualPos(nextPos)
    }

    const handleWindowUp = () => {
      window.removeEventListener('pointermove', handleWindowMove)
      window.removeEventListener('pointerup', handleWindowUp)
      window.removeEventListener('pointercancel', handleWindowUp)

      if (isDraggingRef.current) {
        isDraggingRef.current = false
        setIsDragging(false)
        markManualInteraction()
        // Snap cleanly to nearest card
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
    const nextPos = targetPosRef.current + e.deltaX / stepPx
    targetPosRef.current = nextPos
    currentPosRef.current = nextPos
    setVirtualPos(nextPos)

    if (wheelSnapTimerRef.current) {
      window.clearTimeout(wheelSnapTimerRef.current)
    }
    wheelSnapTimerRef.current = window.setTimeout(() => {
      goToTarget(Math.round(currentPosRef.current))
    }, 110)
  }

  // Active dot index computed smoothly via modulo
  const activeRealIndex =
    count > 0 ? (((Math.round(virtualPos) % count) + count) % count) : 0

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

  const wrappedVirtual = count > 0 ? ((virtualPos % count) + count) % count : 0

  return (
    <section
      aria-label="Categories showcase"
      className="relative bg-neutral-950 text-white overflow-hidden min-h-[220px] sm:min-h-[255px] flex flex-col justify-center"
    >
      {/* Background Photography Slideshow with Seamless Bottom Blend into A4 Section */}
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
        {/* Soft gradient dissolving smoothly into neutral-950 below */}
        <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/60 via-neutral-950/35 to-neutral-950" />
      </div>

      {/* Headless Circular Fisheye Categories Stage */}
      <div
        className="relative z-10 w-full pt-4 pb-4 sm:pt-5 sm:pb-5"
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
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-neutral-950/75 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-lg backdrop-blur-md transition-all hover:scale-105"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next category"
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-neutral-950/75 hover:bg-neutral-900 border border-white/20 text-white items-center justify-center shadow-lg backdrop-blur-md transition-all hover:scale-105"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Smooth 60fps Circular Fisheye Viewport */}
          <div
            onPointerDown={handlePointerDown}
            onWheel={handleWheel}
            style={{ perspective: '1100px', touchAction: 'pan-y' }}
            className={`relative w-full h-[168px] sm:h-[200px] select-none overflow-hidden ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {categoriesList.map((cat, idx) => {
              const itemCount = productsList.filter(
                (p) => p.categoryId === cat.id && p.isActive !== false
              ).length

              // Circular shortest signed distance in [-count/2, +count/2]
              let offset = count > 0 ? (((idx - wrappedVirtual) % count) + count) % count : 0
              if (count > 1 && offset > count / 2) {
                offset -= count
              }

              const absOffset = Math.abs(offset)
              const isFocused = absOffset < 0.45

              // Smooth fisheye scale, 3D tilt, horizontal translation & off-screen fade
              const scale = Math.max(0.68, 1.06 - absOffset * 0.17)
              const rotateY = Math.max(-22, Math.min(22, -offset * 11))
              const translateX = offset * stepPx
              // Fade completely to 0 before wrapping around the back of the circle
              const opacity = absOffset > 2.25 ? 0 : Math.max(0, 1 - absOffset * 0.34)
              const zIndex = Math.round(30 - absOffset * 6)

              return (
                <Link
                  key={cat.id}
                  to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  draggable={false}
                  onClick={(e) => {
                    if (hasDraggedRef.current) {
                      e.preventDefault()
                      return
                    }
                    // Tapping a flanking card brings it to focus first if desired, or navigates directly
                  }}
                  style={{
                    transform: `translate3d(calc(-50% + ${translateX.toFixed(2)}px), -50%, 0) scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(2)}deg)`,
                    opacity: Number(opacity.toFixed(3)),
                    zIndex,
                    pointerEvents: absOffset > 1.8 ? 'none' : 'auto',
                  }}
                  className={`absolute left-1/2 top-1/2 w-[250px] sm:w-[330px] h-[136px] sm:h-[168px] rounded-lg overflow-hidden bg-neutral-950 flex flex-col justify-end p-4 will-change-transform ${
                    isFocused
                      ? 'border-2 border-amber-400/75 shadow-[0_14px_38px_rgba(0,0,0,0.8)]'
                      : 'border border-white/15 shadow-lg'
                  }`}
                >
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                      loading="eager"
                      decoding="async"
                    />
                  )}
                  <div
                    className={`absolute inset-0 ${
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
