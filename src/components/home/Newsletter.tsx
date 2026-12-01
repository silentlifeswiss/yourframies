import React, { useState } from 'react'
import { Send, CheckCircle } from 'lucide-react'
import { api } from '../../services/api'

export const Newsletter: React.FC = () => {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (email.trim()) {
      const cleanEmail = email.trim()
      try {
        await api.subscribeNewsletter(cleanEmail)
      } catch {
        // Proceed cleanly
      }
      setSubmitted(true)
      setEmail('')
    }
  }

  return (
    <section className="py-10 sm:py-14 bg-neutral-950 border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6 sm:gap-10">
        <div className="max-w-lg">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">
            New Drops &amp; Offers
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1">
            Get 10% Off Your First Order
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-neutral-400 leading-relaxed">
            Subscribe for updates on new automotive prints, aesthetic drops, and subscriber discounts.
          </p>
        </div>

        <div className="w-full md:max-w-md shrink-0">
          {submitted ? (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/35 rounded-md inline-flex items-center gap-2 text-emerald-200 text-xs font-medium">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Thank you! Use code <strong className="text-amber-300">WELCOME10</strong> at checkout for 10% off.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 px-3.5 py-2.5 bg-neutral-900 border border-white/20 text-base sm:text-xs text-white placeholder:text-neutral-500 rounded-md focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[42px] bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-md active:scale-[0.98] transition-colors flex items-center justify-center gap-2 shrink-0"
              >
                <span>Subscribe</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
