import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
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

export const HeroBanner: React.FC<HeroBannerProps> = ({
  title = 'A4 Wall Art & Custom Photo Frames.',
  subtitle = 'Ready-to-hang A4 frames featuring iconic supercar photography, clean botanical prints, and your own personal memories — finished in Deep Black or Minimalist White.',
  ctaText = 'Shop Collection',
  ctaLink = '/shop',
}) => {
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
        const scale = Math.max(0.72, 1.04 - absOffset * 0.16)
        const rotateY = Math.max(-20, Math.min(20, -offset * 10))
        const translateX = offset * stepPx
        const opacity = absOffset > 1.55 ? 0 : Math.max(0, 1 - absOffset * 0.45)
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
      className="relative bg-neutral-950 text-white overflow-hidden border-b border-white/10"
    >
      {/* Background Photography Crossfade */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {HERO_IMAGES.map((imgUrl, idx) => (
          <img
            key={imgUrl}
            src={imgUrl}
            alt={`Your Framies showcase ${idx + 1}`}
            fetchPriority={idx === 0 ? 'high' : 'low'}
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-in-out ${
              idx === activeImageIndex ? 'opacity-25' : 'opacity-0'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/75 via-neutral-950/70 to-neutral-950" />
      </div>

      {/* Asymmetrical Editorial Split: Atelier Thesis + Interactive Collection Stage */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:py-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          {/* Left Editorial Spine */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400">
              <span>Standard A4 · 21 × 29.7 cm</span>
              <span className="text-white/25">/</span>
              <span>Flat ₹225</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-normal text-white leading-[1.12] tracking-tight">
              {title}
            </h1>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-md">
              {subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={ctaLink || '/shop'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-bold uppercase tracking-widest transition-colors active:scale-[0.98]"
              >
                <span>{ctaText || 'Shop Collection'}</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.25]" />
              </Link>
              <Link
                to="/customize"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-white/20 hover:border-white/45 bg-neutral-900/60 text-white text-xs font-semibold uppercase tracking-widest transition-colors"
              >
                Frame Your Photo
              </Link>
            </div>

            {/* Printshop Spec Ledger */}
            <div className="pt-4 border-t border-white/10 grid grid-cols-3 gap-4 text-[11px]">
              <div>
                <span className="block font-mono text-neutral-500 uppercase">Format</span>
                <span className="font-semibold text-neutral-200 mt-0.5 block">21 × 29.7 cm</span>
              </div>
              <div>
                <span className="block font-mono text-neutral-500 uppercase">Finishes</span>
                <span className="font-semibold text-neutral-200 mt-0.5 block">Black &amp; White</span>
              </div>
              <div>
                <span className="block font-mono text-neutral-500 uppercase">Every Frame</span>
                <span className="font-semibold text-amber-300 mt-0.5 block">₹225 Flat</span>
              </div>
            </div>
          </div>

          {/* Right: Interactive Categories Showcase Stage */}
          <div
            className="lg:col-span-7"
            onMouseEnter={() => {
              isPausedRef.current = true
            }}
            onMouseLeave={() => {
              isPausedRef.current = false
            }}
          >
            <div className="flex items-center justify-between mb-3 px-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                Curated Collections
              </span>
              {count > 1 && (
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-neutral-400">
                    {String(activeRealIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                  </span>
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStep(-1)}
                      aria-label="Previous category"
                      className="w-8 h-8 rounded-md bg-neutral-900 hover:bg-neutral-800 border border-white/15 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(1)}
                      aria-label="Next category"
                      className="w-8 h-8 rounded-md bg-neutral-900 hover:bg-neutral-800 border border-white/15 text-white flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Smooth 60fps Direct-DOM Circular Fisheye Viewport */}
            <div
              onPointerDown={handlePointerDown}
              onWheel={handleWheel}
              style={{ perspective: '1100px', WebkitPerspective: '1100px', touchAction: 'pan-y' }}
              className={`relative w-full h-[180px] sm:h-[230px] select-none overflow-hidden rounded-lg border border-white/10 bg-neutral-900/40 ${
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
                    className="absolute left-1/2 top-1/2 w-[236px] sm:w-[310px] h-[144px] sm:h-[186px] rounded-md overflow-hidden bg-neutral-950 border border-white/15 flex flex-col justify-end p-4 will-change-transform"
                  >
                    {cat.imageUrl && (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                        loading={idx < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.src = '/bg-frames.jpg'
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15" />

                    <div className="relative z-10 text-white">
                      <span className="block text-[10px] uppercase tracking-[0.18em] text-amber-300/90 font-semibold">
                        {itemCount} {itemCount === 1 ? 'Design' : 'Designs'}
                      </span>
                      <h2 className="font-serif text-base sm:text-lg font-normal text-white mt-0.5 leading-snug truncate">
                        {cat.name}
                      </h2>
                    </div>
                  </Link>
                )
              })}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 bg-gradient-to-r from-neutral-950/90 to-transparent z-30" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 bg-gradient-to-l from-neutral-950/90 to-transparent z-30" />
            </div>

            {/* Subtle Progress Hairline Bar Segments */}
            {count > 1 && (
              <div className="flex items-center gap-1.5 mt-3">
                {categoriesList.map((cat, idx) => (
                  <button
                    key={cat.id}
                    type="button"
                    aria-label={`Show ${cat.name}`}
                    onClick={() => handleDotClick(idx)}
                    className={`h-0.5 flex-1 transition-colors duration-300 ${
                      idx === activeRealIndex
                        ? 'bg-amber-400'
                        : 'bg-white/15 hover:bg-white/35'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
