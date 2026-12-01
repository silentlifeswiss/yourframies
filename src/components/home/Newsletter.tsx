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
    <section className="py-10 sm:py-16 bg-neutral-950 border-b border-white/10 text-white">
      <div className="max-w-3xl mx-auto px-4 text-center">
        <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
          New Drops &amp; Offers
        </span>
        <h2 className="font-serif text-2xl sm:text-4xl text-white mt-1">
          Get 10% Off Your First Order
        </h2>
        <p className="mt-2 sm:mt-3 text-sm text-neutral-300 max-w-lg mx-auto leading-relaxed">
          Subscribe for updates on new automotive prints, aesthetic drops, and subscriber discounts.
        </p>

        {submitted ? (
          <div className="mt-6 sm:mt-8 p-4 bg-emerald-500/15 border border-emerald-500/35 rounded-xl inline-flex items-center gap-2 text-emerald-200 text-xs font-medium">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>Thank you! Use code <strong className="text-amber-300">WELCOME10</strong> at checkout for 10% off.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-3 bg-white/5 border border-white/20 text-base sm:text-xs text-white placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            <button
              type="submit"
              className="px-6 py-3 min-h-[46px] bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 text-xs uppercase tracking-widest font-extrabold rounded-xl hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(251,191,36,0.28)]"
            >
              <span>Subscribe</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
