import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'

export const FaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  const faqs = [
    {
      q: 'What frame sizes, prices, and colors do you offer?',
      a: 'All our A4 prints and custom frames are priced at a flat ₹225 in standard A4 size (21.0 × 29.7 cm / 8.3 × 11.7 in), with two clean finishes: Deep Black and Minimalist White.',
    },
    {
      q: 'How does the Custom Photo Upload work?',
      a: 'Upload a high-resolution photo (JPG, PNG, or WebP) directly from your phone or computer on any customizable product or on the Custom Frame Builder page. You can preview how it looks in Deep Black or Minimalist White right away before ordering.',
    },
    {
      q: 'How are the frames packaged for shipping?',
      a: 'Every frame is packed with corner edge guards, shock-absorbent multi-layer cushioning, and heavy corrugated boxes to ensure safe arrival at your doorstep across India.',
    },
    {
      q: 'Do you offer Cash on Delivery (COD)?',
      a: 'Yes, Cash on Delivery is available across serviceable Indian PIN codes with a nominal ₹5 handling fee. Orders of ₹999 or above qualify for free shipping.',
    },
    {
      q: 'How long does delivery take across India?',
      a: 'Orders dispatch within 24 to 48 hours. Delivery usually takes 2 to 3 business days in major metro cities and 3 to 5 business days across the rest of India.',
    },
  ]

  return (
    <div className="min-h-screen py-10 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Sticky Header */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400 block">
              Help Center
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-white">
              Frequently Asked Questions
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Everything you need to know about our framing craftsmanship, ordering, and delivery.
            </p>
            <div className="pt-2">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300 hover:text-amber-200 transition-colors"
              >
                <span>Need more help? Contact us</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Ruled Accordion */}
          <div className="lg:col-span-8 border-t border-b border-white/10 divide-y divide-white/10">
            {faqs.map((faq, idx) => (
              <div key={idx} className="bg-neutral-950/60">
                <button
                  type="button"
                  onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                  className="w-full py-5 px-2 sm:px-4 text-left flex items-center justify-between gap-4 text-xs sm:text-sm font-semibold text-white hover:text-amber-300 transition-colors"
                >
                  <span>{faq.q}</span>
                  {openIdx === idx ? (
                    <ChevronUp className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0" />
                  )}
                </button>

                {openIdx === idx && (
                  <div className="px-2 sm:px-4 pb-5 text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-2xl">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
