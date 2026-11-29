import React from 'react'
import { useSiteContent } from '../../context/SiteContentContext'

export const AnnouncementBar: React.FC = () => {
  const { settings } = useSiteContent()

  const displayText =
    !settings.announcementText ||
    settings.announcementText.includes('A4 Frames') ||
    settings.announcementText.includes('Deep Black') ||
    settings.announcementText.includes('WELCOME10') ||
    settings.announcementText.includes('Pan-India')
      ? 'Free Shipping Above ₹999'
      : settings.announcementText

  if (!settings.announcementActive) {
    return null
  }

  // 10 items in twin continuous tracks: guaranteed zero overlap with flex layout
  const copies = Array.from({ length: 10 })

  return (
    <div
      className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 text-neutral-950 text-[11px] sm:text-xs font-bold py-1.5 overflow-hidden tracking-wide shadow-sm transition-all border-b border-amber-500/30 select-none"
      style={{
        maskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
      }}
    >
      <div className="animate-marquee-smooth flex items-center">
        {/* Track 1 */}
        <div className="flex items-center shrink-0">
          {copies.map((_, i) => (
            <span key={`t1-${i}`} className="inline-flex items-center gap-2 mx-6 shrink-0 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 animate-pulse" />
              <span>{displayText}</span>
              <span className="text-amber-800/50 font-black ml-4">•</span>
            </span>
          ))}
        </div>
        {/* Track 2 (seamless continuation) */}
        <div className="flex items-center shrink-0" aria-hidden="true">
          {copies.map((_, i) => (
            <span key={`t2-${i}`} className="inline-flex items-center gap-2 mx-6 shrink-0 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 animate-pulse" />
              <span>{displayText}</span>
              <span className="text-amber-800/50 font-black ml-4">•</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
