import React, { useState, useEffect } from 'react'
import {
  ShoppingBag,
  Search,
  Filter,
  Download,
  Eye,
  Truck,
  Printer,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  RefreshCw,
} from 'lucide-react'
import { useOrders } from '../../context/OrderContext'
import { useAdminAuth } from '../../context/AdminAuthContext'
import { api } from '../../services/api'
import { formatINR } from '../../utils/formatters'
import { Order, OrderStatus } from '../../types'

export const OrdersView: React.FC = () => {
  const { orders, updateOrderStatus, refreshAdminOrders } = useOrders()
  const { logAuditAction } = useAdminAuth()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [paymentFilter, setPaymentFilter] = useState('ALL')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [courierSelect, setCourierSelect] = useState('Shadowfax 360')
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    refreshAdminOrders()
  }, [])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await refreshAdminOrders()
    setIsRefreshing(false)
  }

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false
    if (paymentFilter !== 'ALL' && o.paymentMethod !== paymentFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      if (
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.shippingAddress.fullName.toLowerCase().includes(q) &&
        !o.shippingAddress.phone.includes(q) &&
        !(o.shippingAddress.email || '').toLowerCase().includes(q)
      ) {
        return false
      }
    }
    return true
  })

  const handleUpdateStatus = (orderNumber: string, newStatus: OrderStatus) => {
    updateOrderStatus(orderNumber, newStatus)
    logAuditAction('ORDER_STATUS_CHANGED', 'ORDER', orderNumber, `Status updated to ${newStatus}`)
    if (selectedOrder && selectedOrder.orderNumber === orderNumber) {
      setSelectedOrder({ ...selectedOrder, status: newStatus })
    }
  }

  const handleBookShipment = async (order: Order) => {
    try {
      const data = await api.adminBookShipment(order.orderNumber)
      if (data.success && data.data?.awbCode) {
        updateOrderStatus(
          order.orderNumber,
          'SHIPPED',
          data.data.awbCode,
          data.data.courierPartner || 'SHADOWFAX'
        )
        logAuditAction(
          'SHIPMENT_BOOKED',
          'SHIPMENT',
          order.orderNumber,
          `Booked on ${data.data.courierPartner || 'Shadowfax 360'} with AWB: ${data.data.awbCode}`
        )
        alert(`Shipment booked with Shadowfax 360!\nAssigned AWB Tracking: ${data.data.awbCode}`)
        if (selectedOrder) {
          setSelectedOrder({
            ...selectedOrder,
            status: 'SHIPPED',
            awbCode: data.data.awbCode,
            courierPartner: data.data.courierPartner || 'SHADOWFAX',
          })
        }
        return
      }
      alert(data.message || 'Unable to book shipment on Shadowfax 360.')
    } catch (e: any) {
      alert(e?.message || 'Error connecting to Shadowfax 360 booking endpoint.')
    }
  }

  const exportCSV = () => {
    const headers = 'Order Number,Date,Customer,Phone,Email,Address Line 1,Address Line 2,Landmark,City,State,PIN,Payment Method,Payment Status,Total,Status,AWB\n'
    const rows = orders
      .map(
        (o) =>
          `"${o.orderNumber}","${o.createdAt}","${o.shippingAddress.fullName}","${o.shippingAddress.phone}","${o.shippingAddress.email || ''}","${o.shippingAddress.addressLine1}","${o.shippingAddress.addressLine2 || ''}","${o.shippingAddress.landmark || ''}","${o.shippingAddress.city}","${o.shippingAddress.state}","${o.shippingAddress.pincode}","${o.paymentMethod}","${o.paymentStatus}",${o.totalINR},"${o.status}","${o.awbCode || ''}"`
      )
      .join('\n')

    const blob = new Blob([headers + rows], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `orders-export-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-6 border-b border-neutral-800 gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500">
            Fulfillment & Consignments
          </span>
          <h2 className="text-xl font-bold text-white mt-1">Orders Management ({orders.length})</h2>
          <p className="text-xs text-neutral-400">
            Update lifecycle statuses, generate courier AWBs, print packing slips, and monitor customer deliveries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold uppercase tracking-wider rounded-lg flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Sync'}</span>
          </button>
          <button
            type="button"
            onClick={exportCSV}
            className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold uppercase tracking-wider rounded-lg flex items-center gap-1.5 shadow-md"
          >
            <Download className="w-4 h-4" />
            <span>Export Orders (CSV)</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-neutral-950/80 p-4 rounded-xl border border-neutral-800">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, customer, or phone..."
            className="w-full pl-9 pr-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PRINTING">Printing</option>
            <option value="FRAMING">Framing</option>
            <option value="SHIPPED">Shipped</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="p-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white outline-none"
          >
            <option value="ALL">All Payments</option>
            <option value="PREPAID_RAZORPAY">Razorpay Prepaid</option>
            <option value="COD">Cash on Delivery</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-neutral-950/80 rounded-xl border border-neutral-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-900/80 uppercase tracking-wider text-[10px] text-neutral-400 font-bold border-b border-neutral-800">
              <tr>
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 text-neutral-300">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-neutral-900/40">
                  <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 px-4 text-neutral-400">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-white">{order.shippingAddress.fullName}</p>
                    <p className="text-[11px] text-neutral-500">{order.shippingAddress.phone}</p>
                  </td>
                  <td className="py-3.5 px-4 text-neutral-400">
                    {order.shippingAddress.city}, {order.shippingAddress.pincode}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-white">
                      {order.paymentMethod === 'PREPAID_RAZORPAY' ? 'Prepaid' : 'COD'}
                    </span>
                    <span className="block text-[10px] text-neutral-500 font-mono">
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-white">{formatINR(order.totalINR)}</td>
                  <td className="py-3.5 px-4">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        handleUpdateStatus(order.orderNumber, e.target.value as OrderStatus)
                      }
                      className="p-1.5 bg-neutral-900 border border-neutral-700 rounded text-xs font-semibold text-white outline-none"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="PRINTING">PRINTING</option>
                      <option value="FRAMING">FRAMING</option>
                      <option value="PACKAGED">PACKAGED</option>
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="DELIVERED">DELIVERED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-amber-400 rounded text-xs font-semibold flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect & Fulfillment Drawer Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-2xl w-full p-6 space-y-6 text-xs shadow-2xl my-8">
            <div className="flex justify-between items-center pb-4 border-b border-neutral-800">
              <div>
                <span className="text-[10px] text-amber-400 uppercase font-bold font-mono">
                  Consignment Inspector
                </span>
                <h3 className="text-lg font-bold text-white">Order #{selectedOrder.orderNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-neutral-400 hover:text-white text-base"
              >
                ✕
              </button>
            </div>

            {/* Recipient info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-neutral-950 rounded-xl border border-neutral-800">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-neutral-500">
                  Recipient & Contact
                </span>
                <p className="font-bold text-white mt-1">{selectedOrder.shippingAddress.fullName}</p>
                <p className="text-neutral-300 font-mono">+91 {selectedOrder.shippingAddress.phone}</p>
                {selectedOrder.shippingAddress.alternatePhone && (
                  <p className="text-neutral-400 font-mono text-[11px]">
                    Alt: +91 {selectedOrder.shippingAddress.alternatePhone}
                  </p>
                )}
                {selectedOrder.shippingAddress.email && (
                  <p className="text-amber-300 text-[11px]">{selectedOrder.shippingAddress.email}</p>
                )}
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-neutral-500">
                  Delivery Destination
                </span>
                <p className="text-neutral-200 mt-1">{selectedOrder.shippingAddress.addressLine1}</p>
                {selectedOrder.shippingAddress.addressLine2 && (
                  <p className="text-neutral-300">{selectedOrder.shippingAddress.addressLine2}</p>
                )}
                {selectedOrder.shippingAddress.landmark && (
                  <p className="text-neutral-400 text-[11px]">
                    Landmark: {selectedOrder.shippingAddress.landmark}
                  </p>
                )}
                <p className="text-neutral-300">
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} -{' '}
                  <strong className="text-white font-mono">{selectedOrder.shippingAddress.pincode}</strong>
                </p>
              </div>
            </div>

            {/* Payment, Tracking & Customer Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-neutral-950 rounded-xl border border-neutral-800">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-neutral-500">
                  Payment Breakdown
                </span>
                <p className="text-white font-semibold mt-1">
                  {selectedOrder.paymentMethod === 'PREPAID_RAZORPAY' ? 'Razorpay Prepaid' : 'Cash on Delivery (COD)'} •{' '}
                  <span className="text-amber-400">{selectedOrder.paymentStatus}</span>
                </p>
                <p className="text-[11px] text-neutral-400">
                  Subtotal: {formatINR(selectedOrder.subtotalINR)} • Shipping: {formatINR(selectedOrder.shippingFeeINR)} • COD Fee: {formatINR(selectedOrder.codChargeINR)}
                  {selectedOrder.discountINR > 0 ? ` • Discount: -${formatINR(selectedOrder.discountINR)}` : ''}
                </p>
                <p className="text-xs font-bold text-white">Total: {formatINR(selectedOrder.totalINR)}</p>
                {(selectedOrder as any).razorpayPaymentId && (
                  <p className="text-[11px] font-mono text-emerald-400">
                    RZP Pay ID: {(selectedOrder as any).razorpayPaymentId}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-neutral-500">
                  Notes & Courier Tracking
                </span>
                <p className="text-neutral-300 mt-1">
                  {selectedOrder.notes ? `Note: "${selectedOrder.notes}"` : 'No special delivery instructions.'}
                </p>
                {selectedOrder.awbCode && (
                  <p className="text-[11px] font-mono text-amber-400 mt-1">
                    {selectedOrder.courierPartner || 'SHADOWFAX'} AWB: {selectedOrder.awbCode}
                  </p>
                )}
              </div>
            </div>

            {/* Items & Custom Photos */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-neutral-400">
                Order Items & Uploaded Client Photos
              </span>
              <div className="divide-y divide-neutral-800 bg-neutral-950 rounded-xl p-3 border border-neutral-800">
                {selectedOrder.items.map((i) => (
                  <div key={i.id} className="py-3 flex justify-between items-start gap-3">
                    <div className="flex items-start gap-3">
                      {i.customization?.photoUrl && (
                        <div className="shrink-0 space-y-1">
                          <img
                            src={i.customization.photoUrl}
                            alt={i.title}
                            className="w-14 h-16 object-cover rounded border border-neutral-700 bg-neutral-900"
                          />
                          <a
                            href={i.customization.photoUrl}
                            download={i.customization.photoName || `${selectedOrder.orderNumber}-${i.id}.jpg`}
                            target="_blank"
                            rel="noreferrer"
                            className="block text-center text-[10px] text-amber-400 hover:text-amber-300 underline"
                          >
                            View / Save
                          </a>
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-white">
                          {i.title} <span className="text-amber-400 font-mono">× {i.quantity}</span>
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5">
                          Size: {i.customization?.frameSize === 'A4' ? 'A4 (21 × 29.7 cm)' : `${i.customization?.frameSize || 'A4'}`} • Moulding: {i.customization?.moulding || 'Deep Black'}
                        </p>
                        {(i.customization?.glassType || i.customization?.matColor || i.customization?.paperType || i.customization?.customText) && (
                          <p className="text-[11px] text-neutral-500 mt-0.5">
                            {[
                              i.customization?.glassType && `Glass: ${i.customization.glassType}`,
                              i.customization?.matColor && i.customization.matColor !== 'None' && `Mat: ${i.customization.matColor}`,
                              i.customization?.paperType && `Paper: ${i.customization.paperType}`,
                              i.customization?.customText && `Text: "${i.customization.customText}"`,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="font-bold text-white shrink-0">{formatINR(i.priceINR * i.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Courier Dispatch Actions */}
            <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-3">
              <span className="text-[10px] uppercase font-bold text-amber-500">
                Logistics & Carrier Booking (Shadowfax 360 Exclusive)
              </span>
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  value={courierSelect}
                  onChange={(e) => setCourierSelect(e.target.value)}
                  className="flex-1 p-2.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white outline-none"
                >
                  <option value="Shadowfax 360">Shadowfax 360 (Exclusive Express Courier)</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleBookShipment(selectedOrder)}
                  className="px-5 py-2.5 bg-amber-500 text-neutral-950 font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 hover:bg-amber-400"
                >
                  <Truck className="w-4 h-4" />
                  <span>Generate AWB & Label</span>
                </button>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-neutral-800">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Packing Slip</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2 bg-neutral-800 text-neutral-300 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
