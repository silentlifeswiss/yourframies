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

  // 5 staggered copies continuously gliding across with non-linear physics:
  // rapid sweep near edges, slow & legible cruise approaching the center
  const copies = [0, 1, 2, 3, 4]
  const totalDuration = 7.5
  const step = totalDuration / copies.length

  return (
    <div
      className="relative h-7 sm:h-8 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 text-neutral-950 text-[11px] sm:text-xs font-bold overflow-hidden tracking-wide shadow-sm transition-all border-b border-amber-500/30 select-none"
      style={{
        maskImage: 'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)',
      }}
    >
      {copies.map((i) => (
        <div
          key={`ticker-${i}`}
          className="ticker-item-motion"
          style={{
            animationDelay: `-${(i * step).toFixed(2)}s`,
          }}
        >
          <span className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 animate-pulse" />
            <span>{displayText}</span>
          </span>
        </div>
      ))}
    </div>
  )
}
