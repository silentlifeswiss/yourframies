import React from 'react'
import { useNavigate } from 'react-router-dom'
import { FrameCustomizer } from '../components/product/FrameCustomizer'

export const CustomizerPage: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Studio Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10 mb-8">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400">
              Custom Frame Builder · A4 (21 × 29.7 cm)
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl text-white mt-1.5">
              Frame Your Own Photo
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-md leading-relaxed">
            Upload any high-resolution photo and preview it inside our Deep Black or Minimalist White A4 frame at a flat ₹225 before ordering.
          </p>
        </div>

        {/* Interactive Customizer Studio */}
        <FrameCustomizer onAddedToCart={() => navigate('/cart')} />

        {/* Ruled Three-Step Studio Process */}
        <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10 border border-white/10 rounded-lg bg-neutral-900/45">
          <div className="p-6">
            <span className="text-xs font-mono text-amber-400">01</span>
            <h3 className="text-sm font-semibold text-white mt-2">Upload Your Photo</h3>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Pick any JPG or PNG from your phone or computer and preview it straight inside the frame.
            </p>
          </div>

          <div className="p-6">
            <span className="text-xs font-mono text-amber-400">02</span>
            <h3 className="text-sm font-semibold text-white mt-2">Choose Black or White</h3>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Standard A4 (21 × 29.7 cm) at flat ₹225, finished cleanly in Deep Black or Minimalist White.
            </p>
          </div>

          <div className="p-6">
            <span className="text-xs font-mono text-amber-400">03</span>
            <h3 className="text-sm font-semibold text-white mt-2">Safe Pan-India Delivery</h3>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Packed securely with corner guards and delivered with live order tracking.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
