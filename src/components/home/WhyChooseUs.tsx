import React from 'react'
import { Shield, Sparkles, Truck, Package } from 'lucide-react'

export const WhyChooseUs: React.FC = () => {
  const pillars = [
    {
      icon: <Shield className="w-5 h-5 text-emerald-400" />,
      iconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
      title: 'Standard A4 Size (21 × 29.7 cm) · Flat ₹225',
      desc: 'Every artwork and custom photo arrives in a clean 21 × 29.7 cm A4 frame at a flat ₹225, ready to hang on your wall or place on a desk.',
    },
    {
      icon: <Sparkles className="w-5 h-5 text-amber-300" />,
      iconBg: 'bg-amber-400/15 border-amber-400/30 text-amber-300',
      title: 'Deep Black & Minimalist White',
      desc: 'Focused on two clean finishes crafted to complement both bold automotive prints and quiet minimalist interiors.',
    },
    {
      icon: <Truck className="w-5 h-5 text-emerald-400" />,
      iconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
      title: 'Express Pan-India Delivery',
      desc: 'Dispatched with protective packaging and live order tracking across serviceable Indian PIN codes.',
    },
    {
      icon: <Package className="w-5 h-5 text-amber-300" />,
      iconBg: 'bg-amber-400/15 border-amber-400/30 text-amber-300',
      title: 'Protective Packaging',
      desc: 'Each 21 × 29.7 cm A4 frame is wrapped in shock-absorbent multi-layer protection and sealed in sturdy corrugated boxes.',
    },
  ]

  return (
    <section className="py-12 sm:py-16 bg-neutral-950 border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
            Why Your Framies
          </span>
          <h2 className="font-serif text-2xl sm:text-4xl text-white mt-1">
            Built Clean. Ready to Hang.
          </h2>
          <p className="mt-2 sm:mt-3 text-sm text-neutral-300 leading-relaxed">
            Consistent A4 sizing (21 × 29.7 cm) at flat ₹225, crisp print clarity, and protective Pan-India shipping on every frame.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {pillars.map((p, idx) => (
            <div
              key={idx}
              className="bg-neutral-900/80 p-5 sm:p-6 rounded-2xl border border-white/10 shadow-lg flex flex-col items-start backdrop-blur-sm"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 border ${p.iconBg}`}>
                {p.icon}
              </div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-2">
                {p.title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed font-light">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
