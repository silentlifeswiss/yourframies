import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, ShieldCheck, Tag } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { formatINR } from '../utils/formatters'

export const CartPage: React.FC = () => {
  const {
    items,
    removeFromCart,
    updateQuantity,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    subtotalINR,
    discountINR,
    shippingFeeINR,
    totalINR,
  } = useCart()

  const [couponInput, setCouponInput] = React.useState('')
  const [couponError, setCouponError] = React.useState('')
  const navigate = useNavigate()

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault()
    if (!couponInput.trim()) return
    const res = applyCoupon(couponInput)
    if (!res.success) {
      setCouponError(res.message)
    } else {
      setCouponError('')
      setCouponInput('')
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <ShoppingBag className="w-16 h-16 text-neutral-500 mb-4" />
        <h1 className="text-2xl font-serif text-white">Your Shopping Bag is Empty</h1>
        <p className="text-xs text-neutral-400 mt-2 max-w-sm">
          Explore our collection of automotive frames, aesthetic artwork, or build a custom frame.
        </p>
        <Link
          to="/shop"
          className="mt-6 px-8 py-3 bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 rounded-full text-xs uppercase tracking-widest font-bold hover:brightness-105 transition-colors shadow-md"
        >
          Explore Catalog
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-4 sm:py-12">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <h1 className="font-serif text-xl sm:text-4xl text-white mb-4 sm:mb-8">
          Shopping Bag ({items.reduce((acc, i) => acc + i.quantity, 0)} Items)
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-10 items-start">
          {/* Item List */}
          <div className="lg:col-span-8 bg-white/5 backdrop-blur-sm p-3.5 sm:p-8 rounded-xl border border-white/10 space-y-4 sm:space-y-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-row gap-3.5 sm:gap-6 pb-6 border-b border-white/10 last:border-none last:pb-0"
              >
                <img
                  src={item.customization.photoUrl || item.product.images[0]}
                  alt={item.product.title}
                  className="w-20 h-24 sm:w-24 sm:h-32 object-cover rounded border border-neutral-200 shrink-0"
                />

                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
                        {item.product.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="text-neutral-400 hover:text-red-500 p-1 shrink-0"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs text-neutral-400 mt-1 sm:mt-2 space-y-1">
                      <p className="truncate">
                        Frame: <strong className="text-neutral-200">{item.customization.frameSize === 'A4' ? 'A4' : `${item.customization.frameSize}"`}</strong> • <strong className="text-neutral-200">{item.customization.moulding}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 sm:mt-4">
                    <div className="flex items-center border border-white/20 rounded">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="px-2 py-1 sm:p-1.5 hover:bg-white/10 text-neutral-300 active:bg-white/20 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 sm:px-3 text-xs font-semibold text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="px-2 py-1 sm:p-1.5 hover:bg-white/10 text-neutral-300 active:bg-white/20 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-xs sm:text-sm font-bold text-white">
                        {formatINR(item.priceINR * item.quantity)}
                      </span>
                      {item.quantity > 1 && (
                        <p className="text-[10px] sm:text-[11px] text-neutral-400">
                          {formatINR(item.priceINR)} each
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary & Coupon */}
          <div className="lg:col-span-4 space-y-4 sm:space-y-6">
            <div className="bg-white/5 backdrop-blur-sm p-4 sm:p-8 rounded-xl border border-white/10 space-y-4 sm:space-y-6">
              <h2 className="text-base font-semibold uppercase tracking-wider text-white">
                Order Summary
              </h2>

              {/* Coupon Engine */}
              <div>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-xs text-emerald-300">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-emerald-400" />
                      <span>Code <strong>{appliedCoupon.code}</strong> applied</span>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-400 hover:text-emerald-200 font-semibold underline text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon Code (e.g. WELCOME10)"
                      className="flex-1 px-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-xs text-white placeholder:text-neutral-500 uppercase tracking-wider focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 text-xs font-bold uppercase tracking-wider rounded-xl hover:brightness-105 transition shadow-sm"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {couponError && <p className="mt-1 text-xs text-red-400">{couponError}</p>}
              </div>

              {/* Breakdown */}
              <div className="space-y-2 text-xs text-neutral-300 pt-4 border-t border-white/10">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-white">{formatINR(subtotalINR)}</span>
                </div>
                {discountINR > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Discount</span>
                    <span>-{formatINR(discountINR)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-white">
                    {shippingFeeINR === 0 ? <strong className="text-emerald-400">FREE</strong> : formatINR(shippingFeeINR)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-white pt-4 border-t border-white/10 items-baseline">
                  <span>Total Payable</span>
                  <span className="text-amber-300 font-mono text-lg">{formatINR(totalINR)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-4 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:brightness-105 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-xl shadow-[0_4px_20px_rgba(251,191,36,0.35)] transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <span>Proceed To Checkout</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-neutral-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>256-Bit SSL Encryption • Pan-India Doorstep Delivery</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
