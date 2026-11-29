import React from 'react'
import { useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'

export const WhatsAppButton: React.FC = () => {
  const location = useLocation()

  // Only hide on admin dashboard
  if (location.pathname.startsWith('/admin')) {
    return null
  }

  // Official Your Framies WhatsApp number
  const phone = '917900943025'
  const defaultMessage = encodeURIComponent(
    'Hi Your Framies, I am browsing your custom frames and need help with my order.'
  )
  const whatsappUrl = `https://wa.me/${phone}?text=${defaultMessage}`

  return (
    <aside
      aria-label="Direct customer support on WhatsApp"
      className="fixed bottom-24 sm:bottom-8 right-4 sm:right-6 z-50 flex items-center pointer-events-auto"
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 bg-[#25D366] hover:bg-[#20BA59] text-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full shadow-[0_8px_30px_rgba(37,211,102,0.6)] active:scale-90 transition-all duration-200 border-2 border-white/20"
        aria-label="Chat with us on WhatsApp"
      >
        <MessageCircle className="w-5 h-5 fill-white text-white stroke-[2.2]" />
        <span className="text-xs font-bold tracking-wide">WhatsApp</span>
      </a>
    </aside>
  )
}
