import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Frame,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react'
import { useOrders } from '../context/OrderContext'
import { getStoreProducts, syncProductsFromApi } from '../data/products'
import { formatINR } from '../utils/formatters'
import { api } from '../services/api'
import { Order, Product } from '../types'

const FRIENDLY_STATUS: Record<string, string> = {
  PENDING: 'Order Placed',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Preparing Print',
  PRINTING: 'Printing Art',
  FRAMING: 'Framing in Studio',
  PACKAGED: 'Packed & Ready',
  SHIPPED: 'Shipped via Shadowfax',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RTO_INITIATED: 'Return Initiated',
  RTO_DELIVERED: 'Returned to Studio',
}

export const OrderDetailPage: React.FC = () => {
  const { orderNumber = '' } = useParams<{ orderNumber: string }>()
  const decodedOrderNumber = decodeURIComponent(orderNumber)
  const { orders, getOrderById } = useOrders()

  const [order, setOrder] = useState<Order | null>(() => {
    return (
      getOrderById(decodedOrderNumber) ||
      orders.find((o) => o.orderNumber === decodedOrderNumber || o.id === decodedOrderNumber) ||
      null
    )
  })
  const [liveTracking, setLiveTracking] = useState<any>(null)
  const [products, setProducts] = useState<Product[]>(() => getStoreProducts())
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    syncProductsFromApi().then(setProducts).catch(() => {})
  }, [])

  const fetchOrderDetails = async (silent = false) => {
    if (!decodedOrderNumber) {
      setIsLoading(false)
      return
    }
    if (silent) setIsRefreshing(true)
    else setIsLoading(true)
    setError('')

    try {
      const res = await api.trackOrder(decodedOrderNumber)
      if (res.success && res.data?.order) {
        setOrder(res.data.order)
        setLiveTracking(res.data.tracking || null)
        return
      }
      const localMatch =
        getOrderById(decodedOrderNumber) ||
        orders.find((o) => o.orderNumber === decodedOrderNumber || o.id === decodedOrderNumber)
      if (localMatch) {
        setOrder(localMatch)
      } else {
        setError(res.message || 'Order not found.')
      }
    } catch {
      const localMatch =
        getOrderById(decodedOrderNumber) ||
        orders.find((o) => o.orderNumber === decodedOrderNumber || o.id === decodedOrderNumber)
      if (localMatch) {
        setOrder(localMatch)
      } else {
        setError('Unable to load order details right now. Please retry.')
      }
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    fetchOrderDetails(false)
  }, [decodedOrderNumber])

  const resolveItemProduct = (item: any): Product | undefined => {
    return products.find(
      (p: Product) => p.id === item?.productId || p.slug === item?.productId || p.title === item?.title
    )
  }

  const resolveItemImage = (item: any): string | undefined => {
    if (item?.customization?.photoUrl) return item.customization.photoUrl
    return resolveItemProduct(item)?.images?.[0]
  }

  const isCancelled = order?.status === 'CANCELLED'
  const isDelivered = order?.status === 'DELIVERED'
  const isOutForDelivery = ['OUT_FOR_DELIVERY', 'DELIVERED'].includes(order?.status || '')
  const isShipped = ['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order?.status || '')
  const isFraming = [
    'PROCESSING',
    'PRINTING',
    'FRAMING',
    'PACKAGED',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
  ].includes(order?.status || '')
  const isPrinting = [
    'PRINTING',
    'FRAMING',
    'PACKAGED',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
  ].includes(order?.status || '')

  const flowSteps = [
    {
      label: 'Order Confirmed',
      desc: 'Your order is confirmed and queued in our studio.',
      done: Boolean(order && !isCancelled),
    },
    {
      label: 'Print Preparation',
      desc: 'High-resolution artwork & photo print prepared for crisp A4 framing.',
      done: Boolean(order && isPrinting && !isCancelled),
    },
    {
      label: 'Framing & Quality Check',
      desc: 'Hand-fitted in your chosen moulding with protective corner guards.',
      done: Boolean(order && isFraming && !isCancelled),
    },
    {
      label: 'Shipped via Shadowfax 360',
      desc: order?.awbCode
        ? `Dispatched from our studio with live courier tracking (AWB: ${order.awbCode}).`
        : 'Handed over to Shadowfax 360 express courier.',
      done: Boolean(order && isShipped && !isCancelled),
    },
    {
      label: 'Out for Delivery',
      desc: 'Courier executive is on the way to your delivery address.',
      done: Boolean(order && isOutForDelivery && !isCancelled),
    },
    {
      label: 'Delivered',
      desc: 'Safely handed over to recipient.',
      done: Boolean(order && isDelivered && !isCancelled),
    },
  ]

  const activeStepIndex = isCancelled
    ? -1
    : flowSteps.reduce((acc, step, idx) => (step.done ? idx : acc), 0)

  if (isLoading && !order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-neutral-300">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400 mb-3" />
        <p className="text-xs uppercase tracking-widest">Loading your order journey...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 space-y-4">
          <Package className="w-10 h-10 text-neutral-400 mx-auto" />
          <h1 className="text-xl font-serif text-white">Order Details Unavailable</h1>
          <p className="text-xs text-neutral-400">{error || 'We could not locate this order.'}</p>
          <Link
            to="/account"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-neutral-950 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-neutral-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Your Orders
          </Link>
        </div>
      </div>
    )
  }

  const firstItem = order.items[0]
  const primaryThumb = resolveItemImage(firstItem)
  const extraItemsCount = Math.max(0, order.items.length - 1)

  return (
    <div className="min-h-screen py-8 sm:py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Back Link */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/account"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Your Orders
          </Link>

          <button
            type="button"
            onClick={() => fetchOrderDetails(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/15 text-xs text-neutral-200 hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Status'}</span>
          </button>
        </div>

        {/* Main Order Detail Container */}
        <div className="bg-white/5 backdrop-blur-md p-5 sm:p-8 rounded-2xl border border-white/10 shadow-2xl space-y-8 text-neutral-100">
          {/* Product-First Header */}
          <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-6 border-b border-white/10 gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-neutral-900 border border-white/15 shrink-0 flex items-center justify-center">
                {primaryThumb ? (
                  <img
                    src={primaryThumb}
                    alt={firstItem?.title || 'Ordered Frame'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Frame className="w-6 h-6 text-neutral-500" />
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 block">
                  {FRIENDLY_STATUS[order.status] || order.status}
                </span>
                <h1 className="font-serif text-xl sm:text-2xl text-white font-semibold leading-snug">
                  {firstItem?.title || 'Custom Framed Print'}
                  {extraItemsCount > 0 ? ` + ${extraItemsCount} more` : ''}
                </h1>
                <p className="text-xs text-neutral-400">
                  Ordered on{' '}
                  {new Date(order.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  • {order.paymentMethod === 'PREPAID_RAZORPAY' ? 'Prepaid (Razorpay)' : 'Cash on Delivery'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end shrink-0 gap-1.5">
              <span className="text-xl font-bold text-white">{formatINR(order.totalINR)}</span>
              <span className="text-[11px] text-neutral-300 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-amber-400" />
                {order.courierPartner || 'Shadowfax 360'}
                {order.awbCode && (
                  <a
                    href={`https://tracker.shadowfax.in/#/track/${encodeURIComponent(order.awbCode)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-300 hover:underline inline-flex items-center gap-0.5 font-medium"
                  >
                    Live Tracker <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </span>
              <span className="text-[11px] font-mono text-neutral-500">Ref: {order.orderNumber}</span>
            </div>
          </div>

          {/* Cancelled Banner */}
          {isCancelled && (
            <div className="p-4 bg-red-950/40 border border-red-500/30 rounded-xl flex items-center gap-3 text-red-200 text-xs">
              <XCircle className="w-5 h-5 text-red-400 shrink-0" />
              <div>
                <p className="font-bold text-red-300 uppercase tracking-wider">Order Cancelled</p>
                <p className="text-neutral-300 mt-0.5">
                  This order has been cancelled. If prepaid, refunds are processed back to your original payment method.
                </p>
              </div>
            </div>
          )}

          {/* Live Shadowfax 360 Scans */}
          {liveTracking && (
            <div className="p-4 bg-emerald-950/35 border border-emerald-500/30 rounded-xl space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Live Shadowfax 360 Transit Updates
                </span>
                <span className="text-xs font-semibold text-emerald-200">
                  {liveTracking.currentStatus || liveTracking.status || 'Active In-Transit'}
                </span>
              </div>
              {(liveTracking.events || liveTracking.scans)?.length > 0 && (
                <div className="pt-2 border-t border-emerald-500/20 text-xs text-emerald-200/90 space-y-1.5">
                  {(liveTracking.events || liveTracking.scans).slice(0, 5).map((scan: any, sIdx: number) => (
                    <p key={sIdx} className="text-[11px]">
                      • <span className="font-semibold">{scan.timestamp || scan.scanDateTime || scan.date}:</span>{' '}
                      {scan.status || scan.instructions || scan.activity}
                      {scan.location ? ` (${scan.location})` : ''}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Detailed Vertical Flow Graph */}
          <div className="py-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-300 mb-7">
              Order Fulfillment &amp; Delivery Flow
            </h2>

            <div className="relative pl-8 space-y-8 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-0.5 before:bg-white/15">
              {flowSteps.map((step, idx) => {
                const isCurrent = idx === activeStepIndex
                return (
                  <div key={step.label} className="relative flex items-start gap-4">
                    <div
                      className={`absolute -left-8 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        step.done
                          ? isCurrent
                            ? 'bg-emerald-500 text-white ring-4 ring-emerald-500/30 shadow-lg shadow-emerald-500/20'
                            : 'bg-emerald-500 text-white ring-4 ring-emerald-500/15'
                          : 'bg-neutral-900 text-neutral-500 border border-white/15'
                      }`}
                    >
                      {step.done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>

                    <div className="pt-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className={`text-xs sm:text-sm font-bold uppercase tracking-wider ${
                            step.done ? 'text-emerald-300' : 'text-neutral-400'
                          }`}
                        >
                          {step.label}
                        </h3>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 uppercase">
                            Current Stage
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-400 mt-1 font-light leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Ordered Products With Images */}
          <div className="pt-6 border-t border-white/10 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
              Your Framed Products ({order.items.length})
            </h2>
            <div className="space-y-2.5">
              {order.items.map((item: any, idx: number) => {
                const thumb = resolveItemImage(item)
                const catalogProduct = resolveItemProduct(item)
                const itemInner = (
                  <div className="flex items-center justify-between gap-4 p-3.5 bg-black/35 rounded-xl border border-white/10 hover:border-white/25 transition-colors">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-20 rounded-lg overflow-hidden bg-neutral-900 border border-white/15 shrink-0 flex items-center justify-center">
                        {thumb ? (
                          <img src={thumb} alt={item.title} className="w-full h-full object-cover" />
                        ) : (
                          <Frame className="w-5 h-5 text-neutral-500" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                        <p className="text-xs text-neutral-400">
                          {item.customization?.frameSize === 'A4'
                            ? 'A4 (21 × 29.7 cm)'
                            : item.customization?.frameSize || 'A4'}{' '}
                          • {item.customization?.moulding || 'Deep Black'} • Qty: {item.quantity}
                        </p>
                        {item.customization?.customText && (
                          <p className="text-[11px] text-amber-300/90 italic truncate">
                            Note: &ldquo;{item.customization.customText}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-white shrink-0">
                      {formatINR((item.priceINR || 0) * (item.quantity || 1))}
                    </span>
                  </div>
                )

                return catalogProduct?.slug ? (
                  <Link key={item.id || idx} to={`/product/${catalogProduct.slug}`} className="block">
                    {itemInner}
                  </Link>
                ) : (
                  <div key={item.id || idx}>{itemInner}</div>
                )
              })}
            </div>
          </div>

          {/* Delivery & Price Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 border-t border-white/10 text-xs">
            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> Delivery Address
              </span>
              <p className="font-semibold text-white text-sm pt-1">{order.shippingAddress?.fullName}</p>
              <p className="text-neutral-300 leading-relaxed">
                {order.shippingAddress?.addressLine1}
                {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ''}
                {order.shippingAddress?.landmark ? ` (Near ${order.shippingAddress.landmark})` : ''}
              </p>
              <p className="text-neutral-300">
                {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.pincode}
              </p>
              <p className="text-neutral-400">+91 {order.shippingAddress?.phone}</p>
            </div>

            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                Payment Summary
              </span>
              <div className="flex justify-between text-neutral-300 pt-1">
                <span>Frames Subtotal</span>
                <span>{formatINR(order.subtotalINR)}</span>
              </div>
              <div className="flex justify-between text-neutral-300">
                <span>Shipping</span>
                <span>{order.shippingFeeINR > 0 ? formatINR(order.shippingFeeINR) : 'FREE'}</span>
              </div>
              {order.codChargeINR > 0 && (
                <div className="flex justify-between text-neutral-300">
                  <span>COD Handling Fee</span>
                  <span>{formatINR(order.codChargeINR)}</span>
                </div>
              )}
              {order.discountINR > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>-{formatINR(order.discountINR)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-white/10">
                <span>Total Paid / Payable</span>
                <span>{formatINR(order.totalINR)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
