import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle2, Package, Printer, ArrowRight, ShieldCheck } from 'lucide-react'
import { useOrders } from '../context/OrderContext'
import { formatINR } from '../utils/formatters'
import { api } from '../services/api'

export const OrderConfirmationPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const { getOrderById } = useOrders()
  const localOrder = orderNumber ? getOrderById(orderNumber) : undefined
  const [order, setOrder] = useState<any>(localOrder)
  const [loading, setLoading] = useState(!localOrder)

  useEffect(() => {
    if (!order && orderNumber) {
      api.getOrder(orderNumber).then((res) => {
        if (res.success && res.data) {
          setOrder(res.data)
        }
        setLoading(false)
      }).catch(() => setLoading(false))
    }
  }, [order, orderNumber])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-neutral-400">Retrieving your order #{orderNumber}...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-serif text-white">Order Not Found</h1>
        <p className="text-xs text-neutral-400 mt-2">
          Could not locate order details for #{orderNumber}.
        </p>
        <Link
          to="/shop"
          className="mt-6 px-6 py-2.5 bg-white text-neutral-950 hover:bg-neutral-200 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors"
        >
          Return to Store
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-10 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white/5 backdrop-blur-md p-6 sm:p-12 rounded-2xl border border-white/10 shadow-2xl text-center text-white">
          {/* Success Checkmark */}
          <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
            Order Confirmed &amp; Received
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-white mt-1">
            Thank you, {order.shippingAddress.fullName}!
          </h1>
          <p className="text-xs text-neutral-400 mt-2 max-w-md mx-auto">
            Your handcrafted order <strong className="text-white">#{order.orderNumber}</strong> has been received by our workshop atelier.
          </p>

          {/* Quick Info Box */}
          <div className="mt-8 p-6 bg-white/5 rounded-xl border border-white/10 text-left grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div>
              <span className="text-neutral-400 uppercase text-[10px] font-bold">Order Number</span>
              <p className="font-bold text-white mt-0.5">{order.orderNumber}</p>
            </div>
            <div>
              <span className="text-neutral-400 uppercase text-[10px] font-bold">Payment Method</span>
              <p className="font-bold text-white mt-0.5">
                {order.paymentMethod === 'PREPAID_RAZORPAY' ? 'Prepaid (Razorpay)' : 'Cash on Delivery (COD)'}
              </p>
            </div>
            <div>
              <span className="text-neutral-400 uppercase text-[10px] font-bold">Courier &amp; AWB</span>
              <p className="font-bold text-white mt-0.5">
                {order.awbCode ? (
                  <a
                    href={`https://tracker.shadowfax.in/#/track/${encodeURIComponent(order.awbCode)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 underline font-mono"
                  >
                    Shadowfax {order.awbCode}
                  </a>
                ) : (
                  'Shadowfax 360 (3 - 5 Days)'
                )}
              </p>
            </div>
          </div>

          {/* Items Summary */}
          <div className="mt-8 text-left border-t border-white/10 pt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-4">
              Items In This Order
            </h3>
            <div className="divide-y divide-white/10">
              {order.items?.map((item: any) => (
                <div key={item.id} className="py-3 flex justify-between items-center text-xs gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.customization?.photoUrl && (
                      <img
                        src={item.customization.photoUrl}
                        alt={item.title}
                        className="w-12 h-14 object-cover rounded-lg border border-white/15 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{item.title}</p>
                      <p className="text-neutral-400 text-[11px]">
                        {item.customization?.frameSize ? `${item.customization.frameSize === 'A4' ? 'A4' : `${item.customization.frameSize}"`} • ` : ''}
                        {item.customization?.moulding || ''} (x{item.quantity})
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-white shrink-0">
                    {formatINR(item.priceINR * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 mt-4 pt-4 space-y-1.5 text-xs text-neutral-300">
              <div className="flex justify-between">
                <span>Total Amount Paid / Payable</span>
                <span className="text-sm font-bold text-white">{formatINR(order.totalINR)}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="mt-8 text-left border-t border-white/10 pt-6 text-xs text-neutral-300">
            <h3 className="font-semibold uppercase tracking-wider text-neutral-200 mb-2">
              Shipping Destination
            </h3>
            <p className="font-medium text-white">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.addressLine1}</p>
            {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
            </p>
            <p className="mt-1 text-neutral-400">Contact: {order.shippingAddress.phone}</p>
          </div>

          {/* Action CTAs */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/account"
              className="w-full sm:w-auto px-6 py-3 bg-white text-neutral-950 rounded-xl text-xs uppercase tracking-widest font-semibold hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2"
            >
              <Package className="w-4 h-4" />
              <span>View Your Orders</span>
            </Link>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto px-6 py-3 bg-white/10 border border-white/20 text-white rounded-xl text-xs uppercase tracking-widest font-semibold hover:bg-white/20 transition-colors flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Tax Invoice</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}