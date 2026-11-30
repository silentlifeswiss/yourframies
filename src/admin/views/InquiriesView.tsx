import React, { useEffect, useState } from 'react'
import { Mail, MessageSquare, Phone, RefreshCw, CheckCircle2, Clock } from 'lucide-react'
import { api } from '../../services/api'
import { ContactInquiry } from '../../types'

export const InquiriesView: React.FC = () => {
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([])
  const [filterType, setFilterType] = useState<'ALL' | 'CONTACT' | 'NEWSLETTER'>('ALL')
  const [isLoading, setIsLoading] = useState(false)

  const loadInquiries = async () => {
    setIsLoading(true)
    try {
      const res = await api.adminGetInquiries()
      if (res.success && Array.isArray(res.data)) {
        setInquiries(res.data)
      }
    } catch {
      // Ignore
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadInquiries()
  }, [])

  const handleStatusChange = async (id: string, status: ContactInquiry['status']) => {
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)))
    try {
      await api.adminUpdateInquiryStatus(id, status)
    } catch {
      // Ignore
    }
  }

  const filtered = inquiries.filter((i) => (filterType === 'ALL' ? true : i.type === filterType))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-6 border-b border-neutral-800 gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500">
            Client Messages &amp; Leads
          </span>
          <h2 className="text-xl font-bold text-white mt-1">
            Contact Inquiries &amp; Newsletter ({inquiries.length})
          </h2>
          <p className="text-xs text-neutral-400">
            Every contact form message and newsletter signup submitted by visitors on your storefront.
          </p>
        </div>

        <button
          type="button"
          onClick={loadInquiries}
          disabled={isLoading}
          className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold uppercase tracking-wider rounded-lg flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Syncing...' : 'Sync Inquiries'}</span>
        </button>
      </div>

      <div className="flex gap-2">
        {(['ALL', 'CONTACT', 'NEWSLETTER'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterType === t
                ? 'bg-amber-500 text-neutral-950'
                : 'bg-neutral-950 text-neutral-400 border border-neutral-800 hover:text-white'
            }`}
          >
            {t === 'ALL' ? 'All Entries' : t === 'CONTACT' ? 'Contact Messages' : 'Newsletter Subscribers'}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-10 text-center bg-neutral-950/80 border border-neutral-800 rounded-xl text-xs text-neutral-500">
            No inquiries or newsletter signups recorded yet.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="p-4 bg-neutral-950/80 border border-neutral-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.type === 'CONTACT'
                        ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                        : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                    }`}
                  >
                    {item.type === 'CONTACT' ? 'Contact Form' : 'Newsletter'}
                  </span>
                  {item.name && <span className="font-bold text-white">{item.name}</span>}
                  <span className="text-amber-300 flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {item.email}
                  </span>
                  {item.phone && (
                    <span className="text-neutral-300 font-mono flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {item.phone}
                    </span>
                  )}
                </div>

                {item.message && (
                  <p className="text-neutral-300 flex items-start gap-1.5 pt-1">
                    <MessageSquare className="w-3.5 h-3.5 text-neutral-500 shrink-0 mt-0.5" />
                    <span>{item.message}</span>
                  </p>
                )}

                <p className="text-[11px] text-neutral-500">
                  Submitted:{' '}
                  {new Date(item.createdAt).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold ${
                    item.status === 'RESOLVED'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {item.status === 'RESOLVED' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  {item.status}
                </span>
                <select
                  value={item.status}
                  onChange={(e) =>
                    handleStatusChange(item.id, e.target.value as ContactInquiry['status'])
                  }
                  className="p-1.5 bg-neutral-900 border border-neutral-700 rounded text-xs text-white outline-none"
                >
                  <option value="NEW">NEW</option>
                  <option value="READ">READ</option>
                  <option value="RESOLVED">RESOLVED</option>
                </select>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
