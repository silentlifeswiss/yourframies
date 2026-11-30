import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Package,
  MapPin,
  LogOut,
  Plus,
  Trash2,
  ChevronRight,
  Frame,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useOrders } from '../context/OrderContext'
import { getStoreProducts, syncProductsFromApi } from '../data/products'
import { formatINR } from '../utils/formatters'
import { checkIndianPincode, lookupPincode } from '../data/pincodes'
import { Product } from '../types'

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
}

export const AccountPage: React.FC = () => {
  const { user, addresses, addAddress, deleteAddress, logout } = useAuth()
  const { orders, refreshCustomerOrders } = useOrders()
  const [products, setProducts] = useState<Product[]>(() => getStoreProducts())
  const navigate = useNavigate()

  useEffect(() => {
    syncProductsFromApi().then(setProducts).catch(() => {})
  }, [])

  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'profile'>('orders')

  // Auto-refresh customer orders from live database
  useEffect(() => {
    if (user?.phone || user?.id) {
      refreshCustomerOrders(user.phone || user.id)
    }
  }, [user?.phone, user?.id])

  // New address state
  const [showAddAddr, setShowAddAddr] = useState(false)
  const [addrName, setAddrName] = useState('')
  const [addrPhone, setAddrPhone] = useState('')
  const [addrLine1, setAddrLine1] = useState('')
  const [addrCity, setAddrCity] = useState('')
  const [addrState, setAddrState] = useState('')
  const [addrPin, setAddrPin] = useState('')

  if (!user) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 sm:p-10 shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-amber-400/10 border border-amber-400/25 flex items-center justify-center mx-auto mb-4 text-amber-300">
            <Package className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-serif text-white font-bold">Your Orders &amp; Account</h2>
          <p className="text-xs sm:text-sm text-neutral-300 mt-2 leading-relaxed">
            Sign in with your mobile number to view your framed orders, live Shadowfax delivery updates, and saved addresses.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link
              to="/login"
              className="flex-1 py-3 px-5 bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 hover:brightness-105 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md"
            >
              Sign In
            </Link>
            <Link
              to="/shop"
              className="flex-1 py-3 px-5 bg-white/10 hover:bg-white/15 text-white border border-white/20 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center"
            >
              Explore Frames
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const resolveItemImage = (item: any): string | undefined => {
    if (item?.customization?.photoUrl) return item.customization.photoUrl
    const matched = products.find(
      (p: Product) => p.id === item?.productId || p.slug === item?.productId || p.title === item?.title
    )
    return matched?.images?.[0]
  }

  const handleAddrPinChange = async (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 6)
    setAddrPin(cleaned)

    if (cleaned.length === 6) {
      const check = checkIndianPincode(cleaned)
      if (check.isServiceable) {
        setAddrCity(check.city)
        setAddrState(check.state)
      }
      try {
        const refined = await lookupPincode(cleaned)
        if (refined.isServiceable) {
          setAddrCity(refined.city)
          setAddrState(refined.state)
        }
      } catch {
        // Keep directory values
      }
    }
  }

  const handleCreateAddress = (e: React.FormEvent) => {
    e.preventDefault()
    if (!addrName || !addrPhone || !addrLine1 || !addrPin) return

    addAddress({
      fullName: addrName,
      phone: addrPhone,
      addressLine1: addrLine1,
      city: addrCity || 'Bengaluru',
      state: addrState || 'Karnataka',
      pincode: addrPin,
    })

    setShowAddAddr(false)
    setAddrName('')
    setAddrPhone('')
    setAddrLine1('')
    setAddrPin('')
  }

  return (
    <div className="min-h-screen py-10 sm:py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-6 border-b border-white/10 mb-6 gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
              Customer Portal
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-white mt-1">Hello, {user.name}</h1>
            <p className="text-xs text-neutral-400">{user.email} • +91 {user.phone}</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/')
              }}
              className="px-4 py-2 bg-white/10 border border-white/20 text-white rounded-xl text-xs font-semibold uppercase tracking-wider hover:bg-white/20 transition-colors flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex gap-2 border-b border-white/10 mb-8 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`pb-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'orders'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Your Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('addresses')}
            className={`pb-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'addresses'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Saved Addresses ({addresses.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`pb-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-white text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Profile
          </button>
        </div>

        {/* Tab 1: Orders (Visual Product-First Clickable Cards) */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white/5 backdrop-blur-md p-12 text-center rounded-2xl border border-white/10">
                <Package className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-white">No orders yet</h3>
                <p className="text-xs text-neutral-400 mt-1">Explore our A4 collections and frame your first piece.</p>
                <Link
                  to="/shop"
                  className="mt-4 inline-block px-5 py-2.5 bg-white text-neutral-950 hover:bg-neutral-200 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  Start Shopping
                </Link>
              </div>
            ) : (
              orders.map((order) => {
                const firstItem = order.items[0]
                const primaryThumb = resolveItemImage(firstItem)
                const extraItemsCount = Math.max(0, order.items.length - 1)
                const totalQty = order.items.reduce((sum, i) => sum + (i.quantity || 1), 0)

                return (
                  <Link
                    key={order.id}
                    to={`/account/orders/${encodeURIComponent(order.orderNumber)}`}
                    className="block bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 hover:border-amber-400/50 hover:bg-white/[0.07] transition-all overflow-hidden text-white p-4 sm:p-5 group"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                        {/* Ordered Product Thumbnail */}
                        <div className="relative w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-neutral-900 border border-white/15 shrink-0 flex items-center justify-center">
                          {primaryThumb ? (
                            <img
                              src={primaryThumb}
                              alt={firstItem?.title || 'Ordered Frame'}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <Frame className="w-6 h-6 text-neutral-500" />
                          )}
                          {extraItemsCount > 0 && (
                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-bold text-amber-300 border border-white/15">
                              +{extraItemsCount}
                            </span>
                          )}
                        </div>

                        {/* Product Name & Clean Delivery Info */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <h3 className="text-sm sm:text-base font-semibold text-white truncate group-hover:text-amber-200 transition-colors">
                            {firstItem?.title || 'Custom Framed Print'}
                            {extraItemsCount > 0 ? ` + ${extraItemsCount} more` : ''}
                          </h3>
                          <p className="text-xs text-neutral-300 truncate">
                            {firstItem?.customization?.frameSize === 'A4'
                              ? 'A4 (21 × 29.7 cm)'
                              : firstItem?.customization?.frameSize || 'A4'}{' '}
                            • {firstItem?.customization?.moulding || 'Deep Black'} • {totalQty}{' '}
                            {totalQty === 1 ? 'frame' : 'frames'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                              {FRIENDLY_STATUS[order.status] || order.status}
                            </span>
                            <span className="text-[11px] text-neutral-400">
                              Ordered{' '}
                              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end justify-between shrink-0 gap-2">
                        <span className="text-sm sm:text-base font-bold text-white">
                          {formatINR(order.totalINR)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 group-hover:translate-x-0.5 transition-transform">
                          <span>View Journey</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        )}

        {/* Tab 2: Addresses */}
        {activeTab === 'addresses' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
                Delivery Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddAddr(!showAddAddr)}
                className="px-4 py-2 bg-white text-neutral-950 hover:bg-neutral-200 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Address
              </button>
            </div>

            {showAddAddr && (
              <form
                onSubmit={handleCreateAddress}
                className="bg-white/5 backdrop-blur-md p-6 rounded-2xl border border-white/10 space-y-4 text-white"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  New Shipping Destination
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Recipient Full Name"
                    value={addrName}
                    onChange={(e) => setAddrName(e.target.value)}
                    className="p-2.5 bg-black/40 border border-white/20 rounded-xl text-xs text-white placeholder:text-neutral-500 outline-none focus:ring-1 focus:ring-white"
                  />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="10-Digit Mobile"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    className="p-2.5 bg-black/40 border border-white/20 rounded-xl text-xs text-white placeholder:text-neutral-500 outline-none focus:ring-1 focus:ring-white font-mono"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="House No, Building & Street"
                  value={addrLine1}
                  onChange={(e) => setAddrLine1(e.target.value)}
                  className="w-full p-2.5 bg-black/40 border border-white/20 rounded-xl text-xs text-white placeholder:text-neutral-500 outline-none focus:ring-1 focus:ring-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="PIN Code"
                    value={addrPin}
                    onChange={(e) => handleAddrPinChange(e.target.value)}
                    className="p-2.5 bg-black/40 border border-white/20 rounded-xl text-xs text-white placeholder:text-neutral-500 outline-none focus:ring-1 focus:ring-white font-mono"
                  />
                  <input
                    type="text"
                    placeholder="City"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="p-2.5 bg-black/40 border border-white/20 rounded-xl text-xs text-white placeholder:text-neutral-500 outline-none focus:ring-1 focus:ring-white"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    className="p-2.5 bg-black/40 border border-white/20 rounded-xl text-xs text-white placeholder:text-neutral-500 outline-none focus:ring-1 focus:ring-white"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddAddr(false)}
                    className="px-4 py-2 text-xs text-neutral-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-white text-neutral-950 hover:bg-neutral-200 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {addresses.map((addr, idx) => (
                <div
                  key={addr.id || idx}
                  className="bg-white/5 backdrop-blur-md p-6 rounded-2xl border border-white/10 relative space-y-2 text-xs text-white shadow-xl"
                >
                  {addr.isDefault && (
                    <span className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white px-2 py-0.5 rounded-full">
                      Default
                    </span>
                  )}
                  <div className="flex items-center gap-1.5 font-bold text-white text-sm">
                    <MapPin className="w-4 h-4 text-neutral-400" />
                    <span>{addr.fullName}</span>
                  </div>
                  <p className="text-neutral-300 leading-relaxed">
                    {addr.addressLine1}
                    {addr.addressLine2 && `, ${addr.addressLine2}`}
                    <br />
                    {addr.city}, {addr.state} - <strong className="text-white">{addr.pincode}</strong>
                  </p>
                  <p className="text-neutral-400 font-medium">Mobile: +91 {addr.phone}</p>

                  <div className="pt-3 border-t border-white/10 flex justify-end">
                    <button
                      type="button"
                      onClick={() => addr.id && deleteAddress(addr.id)}
                      className="text-red-400 hover:text-red-300 flex items-center gap-1 text-[11px] font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Profile Settings */}
        {activeTab === 'profile' && (
          <div className="max-w-lg bg-white/5 backdrop-blur-md p-8 rounded-2xl border border-white/10 space-y-6 text-xs text-white shadow-xl">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white border-b border-white/10 pb-3">
              Account Details
            </h2>
            <div className="space-y-4">
              <div>
                <span className="text-neutral-400 block mb-1">Full Name</span>
                <p className="font-semibold text-white text-sm">{user.name}</p>
              </div>
              <div>
                <span className="text-neutral-400 block mb-1">Registered Email</span>
                <p className="font-semibold text-white text-sm">{user.email}</p>
              </div>
              <div>
                <span className="text-neutral-400 block mb-1">Mobile Number</span>
                <p className="font-semibold text-white text-sm">+91 {user.phone}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
