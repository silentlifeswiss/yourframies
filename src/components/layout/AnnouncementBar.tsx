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

  return (
    <div className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 text-neutral-950 text-[11px] sm:text-xs font-bold py-1.5 px-3 text-center tracking-wide shadow-sm transition-all border-b border-amber-500/30">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>{displayText}</span>
        </span>
      </div>
    </div>
  )
}
