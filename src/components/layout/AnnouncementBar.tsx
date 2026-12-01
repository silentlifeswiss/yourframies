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
    <div className="bg-amber-400 text-neutral-950 text-[11px] sm:text-xs font-semibold py-1.5 overflow-hidden tracking-wider uppercase border-b border-amber-500/40 select-none">
      <div className="animate-marquee-smooth flex items-center">
        {/* Track 1 */}
        <div className="flex items-center shrink-0">
          {copies.map((_, i) => (
            <span key={`t1-${i}`} className="inline-flex items-center gap-4 mx-5 shrink-0 whitespace-nowrap">
              <span>{displayText}</span>
              <span className="text-neutral-950/35 font-normal">/</span>
            </span>
          ))}
        </div>
        {/* Track 2 (seamless continuation) */}
        <div className="flex items-center shrink-0" aria-hidden="true">
          {copies.map((_, i) => (
            <span key={`t2-${i}`} className="inline-flex items-center gap-4 mx-5 shrink-0 whitespace-nowrap">
              <span>{displayText}</span>
              <span className="text-neutral-950/35 font-normal">/</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
