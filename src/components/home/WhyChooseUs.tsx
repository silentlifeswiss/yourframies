import React from 'react'
import { Shield, Frame, Truck, Package } from 'lucide-react'

export const WhyChooseUs: React.FC = () => {
  const pillars = [
    {
      index: '01',
      icon: <Shield className="w-4 h-4 text-emerald-400 shrink-0" />,
      title: 'Standard A4 Size (21 × 29.7 cm) · Flat ₹225',
      desc: 'Every artwork and custom photo arrives in a clean 21 × 29.7 cm A4 frame at a flat ₹225, ready to hang on your wall or place on a desk.',
    },
    {
      index: '02',
      icon: <Frame className="w-4 h-4 text-amber-300 shrink-0" />,
      title: 'Deep Black & Minimalist White',
      desc: 'Focused on two clean finishes crafted to complement both bold automotive prints and quiet minimalist interiors.',
    },
    {
      index: '03',
      icon: <Truck className="w-4 h-4 text-emerald-400 shrink-0" />,
      title: 'Express Pan-India Delivery',
      desc: 'Dispatched with protective packaging and live order tracking across serviceable Indian PIN codes.',
    },
    {
      index: '04',
      icon: <Package className="w-4 h-4 text-amber-300 shrink-0" />,
      title: 'Protective Packaging',
      desc: 'Each 21 × 29.7 cm A4 frame is wrapped in shock-absorbent multi-layer protection and sealed in sturdy corrugated boxes.',
    },
  ]

  return (
    <section className="py-10 sm:py-14 bg-neutral-950 border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
              Why Your Framies
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1">
              Built Clean. Ready to Hang.
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-md leading-relaxed">
            Consistent A4 sizing (21 × 29.7 cm) at flat ₹225, crisp print clarity, and protective Pan-India shipping on every frame.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10 border border-white/10 rounded-lg bg-neutral-900/40">
          {pillars.map((p) => (
            <div key={p.index} className="p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[11px] font-mono text-neutral-500 tracking-wider">{p.index}</span>
                  {p.icon}
                </div>
                <h3 className="text-xs sm:text-sm font-semibold text-white mb-2 leading-snug">
                  {p.title}
                </h3>
                <p className="text-xs text-neutral-400 leading-relaxed">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
