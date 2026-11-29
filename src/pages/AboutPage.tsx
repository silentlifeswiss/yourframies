import React from 'react'
import { Award, ShieldCheck, Heart, Sparkles, MapPin } from 'lucide-react'

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen py-8 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
            About Your Framies
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-white mt-2">
            Clean A4 (21 × 29.7 cm) Frames at Flat ₹225 for Every Wall
          </h1>
          <p className="mt-4 text-neutral-300 max-w-xl mx-auto leading-relaxed text-sm sm:text-base font-light">
            We build ready-to-hang A4 (21 × 29.7 cm) photo frames and wall art at a flat ₹225 — combining iconic automotive photography, minimalist botanical prints, and your own personal memories.
          </p>
        </div>

        <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl">
          <img
            src="https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=1200&q=80"
            alt="Your Framies A4 Wall Frames"
            className="w-full h-full object-cover"
            decoding="async"
          />
        </div>

        <div className="bg-white/5 backdrop-blur-md p-6 sm:p-10 rounded-2xl border border-white/10 shadow-xl space-y-5 text-sm sm:text-base text-neutral-200 leading-relaxed font-light">
          <p>
            Great photos belong on your desk, shelf, or bedroom wall — not buried in a phone gallery. At <strong className="text-white">Your Framies</strong>, we keep things simple so every frame feels sharp, consistent, and effortless to style.
          </p>

          <h3 className="font-serif text-2xl text-white font-normal pt-2">
            Why One Size &amp; Two Finishes?
          </h3>
          <p>
            Rather than overwhelming you with dozens of confusing sizes and trim options, we focus exclusively on the classic <strong className="text-white">A4 format (21 × 29.7 cm) at a flat price of ₹225</strong> in two timeless colors: <strong className="text-white">Deep Black</strong> and <strong className="text-white">Minimalist White</strong>. Whether you are pairing a Porsche 911 GT3 RS night print with an E30 M3 frame or building a photo collage gift, every piece lines up cleanly.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-8 border-t border-white/10 text-center">
          <div className="p-6 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
            <Award className="w-7 h-7 text-amber-300 mx-auto mb-2.5" />
            <h4 className="font-bold text-xs uppercase tracking-wider text-white">Standard A4 (21 × 29.7 cm) · Flat ₹225</h4>
            <p className="text-xs text-neutral-400 mt-1">All A4 prints at flat ₹225 in Deep Black &amp; Minimalist White.</p>
          </div>
          <div className="p-6 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
            <ShieldCheck className="w-7 h-7 text-emerald-400 mx-auto mb-2.5" />
            <h4 className="font-bold text-xs uppercase tracking-wider text-white">Transit Protection</h4>
            <p className="text-xs text-neutral-400 mt-1">Multi-layer shock-absorbent protective packaging.</p>
          </div>
          <div className="p-6 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
            <Sparkles className="w-7 h-7 text-amber-300 mx-auto mb-2.5" />
            <h4 className="font-bold text-xs uppercase tracking-wider text-white">Pan-India Delivery</h4>
            <p className="text-xs text-neutral-400 mt-1">Prepaid &amp; Cash on Delivery across India.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
