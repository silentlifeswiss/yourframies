import React, { useState, useEffect, useRef, useCallback } from 'react'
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
  // Ensure >= 4 items in circular buffer when sliding so wrapping happens far off-screen
  const loopItems =
    products.length > 2 && products.length < 4 ? [...products, ...products] : products
  const count = loopItems.length
  const canSlide = count > 2

  const [virtualPos, setVirtualPos] = useState(0)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const currentPosRef = useRef(0)
  const targetPosRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef(0)
  const isHoveredRef = useRef(false)
  const isDraggingRef = useRef(false)
  const hasDraggedRef = useRef(false)
  const dragStartXRef = useRef(0)
  const dragStartPosRef = useRef(0)
  const lastInteractionRef = useRef(0)
  const wheelSnapRef = useRef<number | null>(null)

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) return
    lastFrameRef.current = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000))
      lastFrameRef.current = now

      if (isDraggingRef.current) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      const diff = targetPosRef.current - currentPosRef.current
      if (Math.abs(diff) < 0.0015) {
        currentPosRef.current = targetPosRef.current
        setVirtualPos(targetPosRef.current)
        rafRef.current = null
        return
      }

      const factor = 1 - Math.exp(-9.5 * dt)
      const next = currentPosRef.current + diff * factor
      currentPosRef.current = next
      setVirtualPos(next)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (wheelSnapRef.current) window.clearTimeout(wheelSnapRef.current)
    }
  }, [])

  // Staggered idle auto-slide (respects hover, touch, and recent manual interaction)
  useEffect(() => {
    if (!canSlide) return

    let intervalId: number | undefined
    const delayId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        if (isHoveredRef.current || isDraggingRef.current) return
        if (Date.now() - lastInteractionRef.current < 3200) return

        targetPosRef.current = Math.round(targetPosRef.current) + 1
        startLoop()
      }, intervalMs)
    }, initialDelayMs)

    return () => {
      window.clearTimeout(delayId)
      if (intervalId) window.clearInterval(intervalId)
    }
  }, [canSlide, intervalMs, initialDelayMs, startLoop])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canSlide) return
    if (e.button !== 0 && e.pointerType === 'mouse') return

    lastInteractionRef.current = Date.now()
    isDraggingRef.current = false
    hasDraggedRef.current = false
    dragStartXRef.current = e.clientX
    dragStartPosRef.current = currentPosRef.current

    const handleMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - dragStartXRef.current
      if (!isDraggingRef.current) {
        if (Math.abs(dx) <= 12) return
        isDraggingRef.current = true
        hasDraggedRef.current = true
        startLoop()
      }
      lastInteractionRef.current = Date.now()
      const cardWidth = Math.max(120, (containerRef.current?.clientWidth || 320) / 2)
      const nextPos = dragStartPosRef.current - dx / cardWidth
      targetPosRef.current = nextPos
      currentPosRef.current = nextPos
      setVirtualPos(nextPos)
    }

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)

      lastInteractionRef.current = Date.now()
      if (isDraggingRef.current) {
        isDraggingRef.current = false
        targetPosRef.current = Math.round(currentPosRef.current)
        startLoop()
      }
      window.setTimeout(() => {
        hasDraggedRef.current = false
      }, 80)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!canSlide) return
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return

    lastInteractionRef.current = Date.now()
    const cardWidth = Math.max(120, (containerRef.current?.clientWidth || 320) / 2)
    const nextPos = targetPosRef.current + e.deltaX / cardWidth
    targetPosRef.current = nextPos
    currentPosRef.current = nextPos
    setVirtualPos(nextPos)

    if (wheelSnapRef.current) window.clearTimeout(wheelSnapRef.current)
    wheelSnapRef.current = window.setTimeout(() => {
      targetPosRef.current = Math.round(currentPosRef.current)
      startLoop()
    }, 110)
  }

  if (!canSlide) {
    return (
      <div className="flex">
        {loopItems.map((product) => (
          <div key={product.id} className="w-1/2 shrink-0 px-1.5 sm:px-3">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    )
  }

  const wrappedVirtual = ((virtualPos % count) + count) % count

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        isHoveredRef.current = true
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false
      }}
      onPointerDown={handlePointerDown}
      onWheel={handleWheel}
      onClickCapture={(e) => {
        if (hasDraggedRef.current) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
      style={{ touchAction: 'pan-y' }}
      className="relative overflow-hidden select-none"
    >
      {/* Invisible height sizer matching natural ProductCard height */}
      <div aria-hidden="true" className="w-1/2 px-1.5 sm:px-3 opacity-0 pointer-events-none">
        <ProductCard product={loopItems[0]} />
      </div>

      {/* Circular GPU-translated cards (wrapping strictly off-screen outside [-1.5, +2.5]) */}
      {loopItems.map((product, idx) => {
        let offset = (((idx - wrappedVirtual) % count) + count) % count
        if (offset > count - 1.5) {
          offset -= count
        }
        const isOffScreen = offset <= -1.2 || offset >= 2.2

        return (
          <div
            key={`${product.id}-${idx}`}
            style={{
              transform: `translate3d(${(offset * 100).toFixed(3)}%, 0, 0)`,
              visibility: isOffScreen ? 'hidden' : 'visible',
              pointerEvents: isOffScreen ? 'none' : 'auto',
            }}
            className="absolute top-0 left-0 w-1/2 px-1.5 sm:px-3 will-change-transform"
          >
            <ProductCard product={product} />
          </div>
        )
      })}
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

          {/* 2-Column x 2-Row Staggered Circular GPU Carousels */}
          <div className="mt-2 sm:mt-4">
            {activeProducts.length === 0 ? (
              <div className="py-14 px-6 bg-white/5 border border-dashed border-white/20 rounded-xl text-center">
                <p className="text-sm font-semibold text-neutral-200">Catalog coming soon</p>
              </div>
            ) : (
              <div className="-mx-1.5 sm:-mx-3 space-y-3 sm:space-y-6">
                <SlidingProductRow products={rowOneProducts} intervalMs={2600} initialDelayMs={0} />
                {activeProducts.length > 1 && (
                  <SlidingProductRow products={rowTwoProducts} intervalMs={3700} initialDelayMs={1100} />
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
