import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useSiteContent } from '../../context/SiteContentContext'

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

export const HeroBanner: React.FC<HeroBannerProps> = ({
  title,
  subtitle,
  imageUrl,
  ctaText,
  ctaLink,
  badgeText,
}) => {
  const { homepageSections } = useSiteContent()
  const heroConfig = homepageSections.find((s) => s.type === 'hero')

  const [activeImageIndex, setActiveImageIndex] = useState(0)

  // Automatic crossfade mix transition every 4.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % HERO_IMAGES.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [])

  const finalTitle = title || heroConfig?.title || 'A4 Wall Art & Custom Photo Frames.'
  const finalSubtitle =
    subtitle ||
    heroConfig?.subtitle ||
    'Ready-to-hang A4 frames featuring iconic supercar photography, clean botanical prints, and your own personal memories — in Deep Black or Minimalist White.'
  const finalCtaText = ctaText || heroConfig?.ctaText || 'Explore Collections'
  const finalCtaLink = ctaLink || heroConfig?.ctaLink || '/shop'
  const finalBadge = badgeText || heroConfig?.badgeText || 'Standard A4 Frames • Black & White'

  return (
    <section className="relative bg-neutral-900 text-white overflow-hidden min-h-[440px] sm:min-h-[580px] flex items-center">
      {/* Background Photography with smooth mix/crossfade transitions */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {HERO_IMAGES.map((imgUrl, idx) => (
          <img
            key={imgUrl}
            src={imgUrl}
            alt={`${finalTitle} showcase ${idx + 1}`}
            fetchPriority={idx === 0 ? 'high' : 'low'}
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-in-out ${
              idx === activeImageIndex
                ? 'opacity-40 scale-100'
                : 'opacity-0 scale-105 pointer-events-none'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/65 to-transparent pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 flex flex-col items-start justify-center">
        {/* Subtle pill tag */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/15 backdrop-blur-md border border-amber-400/40 text-amber-300 text-[11px] sm:text-xs tracking-wider uppercase font-semibold mb-4 sm:mb-6 shadow-[0_2px_12px_rgba(251,191,36,0.15)]">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{finalBadge}</span>
        </div>

        {/* Editorial Headline */}
        <h1 className="font-serif text-3xl sm:text-6xl lg:text-7xl font-normal tracking-tight max-w-3xl leading-[1.15] sm:leading-[1.08] text-white">
          {finalTitle}
        </h1>

        <p className="mt-4 sm:mt-6 text-sm sm:text-base text-neutral-200 max-w-xl leading-relaxed">
          {finalSubtitle}
        </p>

        {/* CTAs */}
        <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <Link
            to={finalCtaLink}
            className="px-6 sm:px-8 py-3.5 min-h-[48px] bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 text-neutral-950 text-xs uppercase tracking-widest font-bold hover:brightness-105 transition-all text-center shadow-[0_4px_20px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2 rounded-xs active:scale-[0.98]"
          >
            <span>{finalCtaText}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </Link>
          <Link
            to="/customize"
            className="px-6 sm:px-8 py-3.5 min-h-[48px] bg-transparent border border-white/40 text-white text-xs uppercase tracking-widest font-semibold hover:bg-white/10 transition-colors text-center rounded-xs backdrop-blur-sm flex items-center justify-center active:scale-[0.98]"
          >
            Frame Your Photo
          </Link>
        </div>

        {/* Mobile-Friendly Highlights */}
        <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-2.5 sm:gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5 bg-neutral-900/90 px-3 py-1.5 rounded-full border border-emerald-500/40 text-emerald-300 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Fast Pan-India Delivery via Shadowfax</span>
          </div>
          <div className="flex items-center gap-1.5 bg-neutral-900/90 px-3 py-1.5 rounded-full border border-amber-400/40 text-amber-300 shadow-sm">
            <span className="text-amber-300 font-bold">✓</span>
            <span>100% Solid Pine Wood Frame</span>
          </div>
        </div>

        {/* Slide Indicators */}
        <div className="mt-6 flex items-center gap-2">
          {HERO_IMAGES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveImageIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                idx === activeImageIndex
                  ? 'w-6 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                  : 'w-2 bg-white/25 hover:bg-white/50'
              }`}
              aria-label={`Switch to hero photo ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
