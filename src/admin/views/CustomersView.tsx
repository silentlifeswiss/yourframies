import React, { useState, useEffect } from 'react'
import { Search, ShieldCheck, RefreshCw, Eye } from 'lucide-react'
import { useOrders } from '../../context/OrderContext'
import { api } from '../../services/api'
import { formatINR } from '../../utils/formatters'
import { CustomerRecord as DBCustomerRecord, Order } from '../../types'

interface AggregatedCustomer {
  id: string
  name: string
  email: string
  phone: string
  city: string
  latestAddress?: string
  isPhoneVerified: boolean
  ordersCount: number
  totalSpentINR: number
  lastActiveIso: string
  orders: Order[]
}

export const CustomersView: React.FC = () => {
  const { orders, refreshAdminOrders } = useOrders()
  const [registeredCustomers, setRegisteredCustomers] = useState<DBCustomerRecord[]>([])
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<AggregatedCustomer | null>(null)

  const syncCustomers = async () => {
    setIsLoading(true)
    try {
      await refreshAdminOrders()
      const res = await api.adminGetCustomers()
      if (res.success && Array.isArray(res.data)) {
        setRegisteredCustomers(res.data)
      }
    } catch {
      // Fallback to existing orders
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    syncCustomers()
  }, [])

  // Merge registered/OTP-verified customers + order checkout details
  const customerMap: Record<string, AggregatedCustomer> = {}

  registeredCustomers.forEach((rc) => {
    const key = rc.phone || rc.id
    customerMap[key] = {
      id: rc.id,
      name: rc.name,
      email: rc.email,
      phone: rc.phone,
      city: 'Registered Profile',
      isPhoneVerified: rc.isPhoneVerified,
      ordersCount: 0,
      totalSpentINR: 0,
      lastActiveIso: rc.lastLoginAt || rc.createdAt,
      orders: [],
    }
  })

  orders.forEach((o) => {
    const cleanPhone = (o.shippingAddress.phone || '').replace(/\D/g, '').slice(-10)
    const key = cleanPhone || o.shippingAddress.fullName
    const fullAddr = [
      o.shippingAddress.addressLine1,
      o.shippingAddress.addressLine2,
      o.shippingAddress.landmark ? `Near ${o.shippingAddress.landmark}` : '',
      `${o.shippingAddress.city}, ${o.shippingAddress.state} - ${o.shippingAddress.pincode}`,
    ]
      .filter(Boolean)
      .join(', ')

    if (!customerMap[key]) {
      customerMap[key] = {
        id: o.userId || `cust-${key}`,
        name: o.shippingAddress.fullName,
        email: o.shippingAddress.email || 'Not provided',
        phone: cleanPhone || o.shippingAddress.phone,
        city: o.shippingAddress.city,
        latestAddress: fullAddr,
        isPhoneVerified: false,
        ordersCount: 1,
        totalSpentINR: o.totalINR,
        lastActiveIso: o.createdAt,
        orders: [o],
      }
    } else {
      const existing = customerMap[key]
      if (existing.name.startsWith('Customer (+91') && o.shippingAddress.fullName) {
        existing.name = o.shippingAddress.fullName
      }
      if (
        (!existing.email || existing.email === 'Not provided' || existing.email.endsWith('@customer.yourframies.com')) &&
        o.shippingAddress.email
      ) {
        existing.email = o.shippingAddress.email
      }
      if (existing.city === 'Registered Profile' || !existing.latestAddress) {
        existing.city = o.shippingAddress.city
        existing.latestAddress = fullAddr
      }
      existing.ordersCount += 1
      existing.totalSpentINR += o.totalINR
      existing.orders.push(o)
      if (new Date(o.createdAt).getTime() > new Date(existing.lastActiveIso).getTime()) {
        existing.lastActiveIso = o.createdAt
      }
    }
  })

  const customersList = Object.values(customerMap).sort(
    (a, b) => new Date(b.lastActiveIso).getTime() - new Date(a.lastActiveIso).getTime()
  )

  const filtered = customersList.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-6 border-b border-neutral-800 gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500">
            Customer Directory
          </span>
          <h2 className="text-xl font-bold text-white mt-1">
            Registered &amp; Ordering Patrons ({customersList.length})
          </h2>
          <p className="text-xs text-neutral-400">
            View all OTP-verified accounts, checkout contacts, saved delivery addresses, and order history.
          </p>
        </div>

        <button
          type="button"
          onClick={syncCustomers}
          disabled={isLoading}
          className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold uppercase tracking-wider rounded-lg flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Syncing...' : 'Sync Customers'}</span>
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, mobile, email, or city..."
          className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-white outline-none focus:border-amber-500"
        />
      </div>

      <div className="bg-neutral-950/80 rounded-xl border border-neutral-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-900/80 uppercase tracking-wider text-[10px] text-neutral-400 font-bold border-b border-neutral-800">
              <tr>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Email &amp; Phone</th>
                <th className="py-3 px-4">City / Status</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Total Spent</th>
                <th className="py-3 px-4">Last Active</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-neutral-500">
                    No customer records found yet.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-white">{cust.name}</p>
                      {cust.isPhoneVerified && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 mt-0.5">
                          <ShieldCheck className="w-3 h-3" /> OTP Verified
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-mono text-neutral-200">+91 {cust.phone}</p>
                      <p className="text-[11px] text-neutral-400">{cust.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400">{cust.city}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-800 text-neutral-300">
                        {cust.ordersCount} orders
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-amber-400">
                      {formatINR(cust.totalSpentINR)}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-500">
                      {new Date(cust.lastActiveIso).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(cust)}
                        className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-amber-400 rounded text-[11px] font-semibold flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-800">
              <div>
                <span className="text-[10px] text-amber-400 uppercase font-bold">Customer Profile</span>
                <h3 className="text-base font-bold text-white">{selectedCustomer.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-neutral-400 hover:text-white text-base"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 bg-neutral-950 rounded-xl border border-neutral-800 space-y-1.5">
              <p className="text-neutral-300">
                <strong className="text-neutral-500">Mobile:</strong> +91 {selectedCustomer.phone}
              </p>
              <p className="text-neutral-300">
                <strong className="text-neutral-500">Email:</strong> {selectedCustomer.email}
              </p>
              <p className="text-neutral-300">
                <strong className="text-neutral-500">Latest Address:</strong>{' '}
                {selectedCustomer.latestAddress || 'No shipping address entered yet.'}
              </p>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              <span className="text-[10px] uppercase font-bold text-neutral-400">
                Orders ({selectedCustomer.orders.length})
              </span>
              {selectedCustomer.orders.length === 0 ? (
                <p className="text-neutral-500 italic">Registered customer with no orders yet.</p>
              ) : (
                selectedCustomer.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 bg-neutral-950 rounded-lg border border-neutral-800 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-mono font-bold text-amber-400">{ord.orderNumber}</p>
                      <p className="text-[11px] text-neutral-400">
                        {ord.status} • {ord.items.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                      </p>
                    </div>
                    <span className="font-bold text-white">{formatINR(ord.totalINR)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
