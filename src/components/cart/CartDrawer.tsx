import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { X, Trash2, Plus, Minus, ArrowRight, ShoppingBag, ShieldCheck, Tag } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { formatINR } from '../../utils/formatters'

export const CartDrawer: React.FC = () => {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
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

  const [couponCode, setCouponCode] = useState('')
  const [couponMsg, setCouponMsg] = useState<{ success: boolean; text: string } | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  // Close drawer automatically whenever the user navigates to another route
  useEffect(() => {
    setIsCartOpen(false)
  }, [location.pathname, setIsCartOpen])

  if (!isCartOpen) return null

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault()
    if (!couponCode.trim()) return
    const res = applyCoupon(couponCode)
    setCouponMsg({ success: res.success, text: res.message })
    if (res.success) setCouponCode('')
  }

  const freeShippingThreshold = 999
  const amountNeededForFreeShip = Math.max(0, freeShippingThreshold - subtotalINR)
  const freeShippingPercent = Math.min(100, (subtotalINR / freeShippingThreshold) * 100)

  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] z-40 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] bg-neutral-950/60 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed top-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen max-w-md shadow-2xl flex flex-col justify-between h-full relative overflow-hidden border-l border-white/10 text-white">
          {/* Cart background image and dark gradient overlay */}
          <div
            className="absolute inset-0 -z-10 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/bg-frames.jpg')" }}
            aria-hidden="true"
          />
          <div className="absolute inset-0 -z-10 bg-neutral-950/85 backdrop-blur-md" aria-hidden="true" />

          {/* Header */}
          <div className="px-5 py-4 sm:p-6 border-b border-white/10 flex items-center justify-between bg-black/20">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-white" />
              <h2 className="text-base font-semibold tracking-wider uppercase text-white">
                Your Bag ({items.reduce((acc, i) => acc + i.quantity, 0)})
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="text-[11px] font-semibold uppercase tracking-wider text-neutral-300 hover:text-white underline underline-offset-2"
              >
                Full Bag
              </Link>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 text-neutral-400 hover:text-white rounded-md"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Free Shipping Meter */}
          <div className="bg-black/30 px-6 py-3 border-b border-white/10">
            <div className="text-[11px] text-neutral-300 font-medium mb-1.5 flex justify-between">
              {amountNeededForFreeShip > 0 ? (
                <span>
                  Add <strong className="text-white">{formatINR(amountNeededForFreeShip)}</strong> more for <strong>Free Express Shipping</strong>!
                </span>
              ) : (
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  🎉 Congratulations! You have unlocked Free Delivery!
                </span>
              )}
            </div>
            <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-300"
                style={{ width: `${freeShippingPercent}%` }}
              />
            </div>
          </div>

          {/* Item List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <ShoppingBag className="w-12 h-12 text-neutral-500 mb-3" />
                <p className="text-sm font-semibold text-neutral-200">Your bag is currently empty</p>
                <p className="text-xs text-neutral-400 max-w-xs mt-1">
                  Discover our bestselling car frames, aesthetic wall art, and bespoke customizer.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false)
                    navigate('/shop')
                  }}
                  className="mt-6 px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 text-xs uppercase tracking-widest font-bold hover:brightness-105 transition-colors shadow-md"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex gap-4 pb-6 border-b border-white/10 last:border-none">
                  {/* Thumbnail */}
                  <img
                    src={item.customization.photoUrl || item.product.images[0]}
                    alt={item.product.title}
                    className="w-20 h-24 object-cover rounded border border-white/20 shrink-0"
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-semibold text-white line-clamp-1">
                          {item.product.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-neutral-400 hover:text-red-400 p-0.5"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-[11px] text-neutral-300 mt-1 space-y-0.5">
                        <p>
                          Size: <strong className="text-white">{item.customization.frameSize === 'A4' ? 'A4' : `${item.customization.frameSize}"`}</strong> • Color: <strong className="text-white">{item.customization.moulding}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-white/20 rounded-sm bg-black/20">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="px-2.5 py-1.5 hover:bg-white/10 text-neutral-300 active:bg-white/20 transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs font-semibold text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="px-2.5 py-1.5 hover:bg-white/10 text-neutral-300 active:bg-white/20 transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-bold text-white">
                        {formatINR(item.priceINR * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Area */}
          {items.length > 0 && (
            <div className="p-4 sm:p-6 border-t border-white/10 bg-black/40 space-y-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
              {/* Coupon Engine */}
              <div>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 bg-emerald-950/60 border border-emerald-500/40 rounded-md text-xs text-emerald-300">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-emerald-400" />
                      <span>Code <strong>{appliedCoupon.code}</strong> applied</span>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-400 hover:text-emerald-200 font-semibold underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Discount Code (WELCOME10)"
                      className="flex-1 px-3 py-2 border border-white/20 bg-black/30 text-white placeholder:text-neutral-500 rounded-sm text-xs focus:outline-none focus:ring-1 focus:ring-amber-400 uppercase tracking-wider"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 text-xs font-bold uppercase tracking-wider rounded-sm hover:brightness-105 transition-colors shadow-sm"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {couponMsg && !appliedCoupon && (
                  <p className="mt-1 text-[11px] text-red-400">{couponMsg.text}</p>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-neutral-300 pt-2 border-t border-white/10">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium text-white">{formatINR(subtotalINR)}</span>
                </div>
                {discountINR > 0 && (
                  <div className="flex justify-between text-emerald-400 font-medium">
                    <span>Discount</span>
                    <span>-{formatINR(discountINR)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-medium text-white">
                    {shippingFeeINR === 0 ? <strong className="text-emerald-400">FREE</strong> : formatINR(shippingFeeINR)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-white/10 items-baseline">
                  <span>Total Payable</span>
                  <span className="text-amber-300 font-mono text-base">{formatINR(totalINR)}</span>
                </div>
              </div>

              {/* Checkout Action */}
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false)
                  navigate('/checkout')
                }}
                className="w-full py-3.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:brightness-105 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-xl shadow-[0_4px_20px_rgba(251,191,36,0.35)] transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <span>Proceed To Secure Checkout</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-neutral-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>SSL Encrypted Checkout • Razorpay & COD Available</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
