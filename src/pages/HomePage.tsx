import React, { Suspense, lazy } from 'react'
import { Link } from 'react-router-dom'
import { HeroBanner } from '../components/home/HeroBanner'
import { CategoryGrid } from '../components/home/CategoryGrid'
import { ProductCarousel } from '../components/home/ProductCarousel'
import { useSiteContent, HomepageSection } from '../context/SiteContentContext'
import { ArrowRight } from 'lucide-react'

const FrameCustomizer = lazy(() =>
  import('../components/product/FrameCustomizer').then((m) => ({ default: m.FrameCustomizer }))
)
const WhyChooseUs = lazy(() =>
  import('../components/home/WhyChooseUs').then((m) => ({ default: m.WhyChooseUs }))
)
const InstagramSection = lazy(() =>
  import('../components/home/InstagramSection').then((m) => ({ default: m.InstagramSection }))
)
const Newsletter = lazy(() =>
  import('../components/home/Newsletter').then((m) => ({ default: m.Newsletter }))
)

export const HomePage: React.FC = () => {
  const { homepageSections } = useSiteContent()

  // Ensure categories always follows directly after hero section
  const activeSections = [...homepageSections]
    .filter((s) => s.isActive)
    .sort((a, b) => {
      if (a.type === 'hero') return -1
      if (b.type === 'hero') return 1
      if (a.type === 'categories') return -1
      if (b.type === 'categories') return 1
      return a.order - b.order
    })

  const renderSection = (section: HomepageSection) => {
    switch (section.type) {
      case 'hero':
        return (
          <HeroBanner
            key={section.id}
            title={section.title}
            subtitle={section.subtitle}
            imageUrl={section.imageUrl}
            ctaText={section.ctaText}
            ctaLink={section.ctaLink}
            badgeText={section.badgeText}
          />
        )

      case 'categories':
        return <CategoryGrid key={section.id} />

      case 'bestsellers':
        return <ProductCarousel key={section.id} />

      case 'customizer_banner':
        return (
          <section
            key={section.id}
            className={`py-20 border-b ${
              section.backgroundStyle === 'neutral-900'
                ? 'bg-white/5 text-white border-white/10'
                : section.backgroundStyle === 'neutral-50'
                ? 'bg-white/5 border-white/10'
                : 'border-white/10'
            }`}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
                <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                  Live Frame Preview
                </span>
                <h2 className="font-serif text-2xl sm:text-4xl text-white mt-1">
                  {section.title || 'Frame Your Own Photo Live'}
                </h2>
                <p className="mt-2 text-sm text-neutral-300">
                  {section.subtitle ||
                    'Upload your photo and preview how it looks in our A4 (21 × 29.7 cm) Deep Black or Minimalist White frame at flat ₹225 before ordering.'}
                </p>
              </div>

              <Suspense fallback={<div className="min-h-[360px]" />}>
                <FrameCustomizer />
              </Suspense>
            </div>
          </section>
        )

      case 'why_choose_us':
        return (
          <div key={section.id} className="cv-auto">
            <Suspense fallback={<div className="min-h-[240px]" />}>
              <WhyChooseUs />
            </Suspense>
          </div>
        )

      case 'instagram':
        return (
          <div key={section.id} className="cv-auto">
            <Suspense fallback={<div className="min-h-[260px]" />}>
              <InstagramSection />
            </Suspense>
          </div>
        )

      case 'newsletter':
        return (
          <div key={section.id} className="cv-auto">
            <Suspense fallback={<div className="min-h-[200px]" />}>
              <Newsletter />
            </Suspense>
          </div>
        )

      case 'custom_banner':
        return (
          <section
            key={section.id}
            className={`py-20 px-4 sm:px-6 lg:px-8 border-b ${
              section.backgroundStyle === 'neutral-900'
                ? 'bg-white/5 text-white border-white/10'
                : section.backgroundStyle === 'neutral-50'
                ? 'bg-white/5 border-white/10'
                : 'border-white/10'
            }`}
          >
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-10">
              <div className="max-w-xl space-y-4">
                {section.badgeText && (
                  <span className="text-xs font-semibold tracking-widest uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded">
                    {section.badgeText}
                  </span>
                )}
                <h2 className="text-3xl sm:text-4xl font-serif text-white">
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-sm text-neutral-300 leading-relaxed font-light">
                    {section.subtitle}
                  </p>
                )}
                {section.ctaLink && section.ctaText && (
                  <div className="pt-2">
                    <Link
                      to={section.ctaLink}
                      className="inline-flex items-center gap-2 bg-white hover:bg-neutral-200 text-neutral-900 text-xs uppercase tracking-widest font-semibold px-6 py-3.5 rounded transition"
                    >
                      <span>{section.ctaText}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>

              {section.imageUrl && (
                <div className="w-full md:w-1/2 aspect-video rounded-xl overflow-hidden shadow-xl border border-white/10">
                  <img
                    src={section.imageUrl}
                    alt={section.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </section>
        )

      default:
        return null
    }
  }

  return (
    <div>
      {activeSections.map((sec) => renderSection(sec))}
    </div>
  )
}
