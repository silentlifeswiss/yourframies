import React from 'react'
import { isInstagramOrMetaBrowser } from '../../utils/browserEnv'

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
)

export const InstagramSection: React.FC = () => {
  const inAppBrowser = isInstagramOrMetaBrowser()
  const posts = [
    {
      img: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=600&q=80',
      caption: 'Minimalist Botanical A4 print in Minimalist White frame.',
    },
    {
      img: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=600&q=80',
      caption: 'Porsche GT3 RS in Deep Black A4 frame.',
    },
    {
      img: 'https://images.unsplash.com/photo-1544717302-de2939b7ef71?auto=format&fit=crop&w=600&q=80',
      caption: 'Personalised A4 photo keepsake.',
    },
    {
      img: 'https://images.unsplash.com/photo-1582561424760-0321d75e81fa?auto=format&fit=crop&w=600&q=80',
      caption: 'Gallery wall set in Deep Black & Minimalist White.',
    },
  ]

  return (
    <section className="py-10 sm:py-14 bg-neutral-950 border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6 sm:mb-8">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">
              #YourFramies
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1">
              Framed Spaces
            </h2>
          </div>
          <a
            href="https://instagram.com"
            target={inAppBrowser ? '_self' : '_blank'}
            rel={inAppBrowser ? undefined : 'noreferrer'}
            className="inline-flex items-center gap-2 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>@yourframies</span>
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
          {posts.map((p, idx) => (
            <div
              key={idx}
              className="group relative aspect-[4/5] overflow-hidden rounded-lg border border-white/10 bg-neutral-900"
            >
              <img
                src={p.img}
                alt={p.caption}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                loading="eager"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = '/bg-frames.jpg'
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent flex items-end p-3 sm:p-3.5 text-left">
                <p className="text-[11px] sm:text-xs text-neutral-200 leading-snug line-clamp-2">{p.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
