import React, { useState } from 'react'
import { X, Sparkles, Box, Layers, Eye } from 'lucide-react'

interface ThreeDFramesModalProps {
  isOpen: boolean
  onClose: () => void
}

export const ThreeDFramesModal: React.FC<ThreeDFramesModalProps> = ({ isOpen, onClose }) => {
  const [rotation, setRotation] = useState({ x: -12, y: 18 })
  const [activeFinish, setActiveFinish] = useState<'black' | 'white'>('black')

  if (!isOpen) return null

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    setRotation({
      x: -y * 0.08,
      y: x * 0.08,
    })
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 0) return
    const touch = e.touches[0]
    const rect = e.currentTarget.getBoundingClientRect()
    const x = touch.clientX - rect.left - rect.width / 2
    const y = touch.clientY - rect.top - rect.height / 2
    setRotation({
      x: -y * 0.08,
      y: x * 0.08,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog Window */}
      <div className="relative w-full max-w-lg bg-neutral-950/95 border border-white/15 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden text-white z-10">
        {/* Subtle background glow */}
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative px-5 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Box className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold tracking-wider uppercase text-white font-serif">
                  3D Frames Experience
                </h3>
                <span className="px-2 py-0.5 text-[9px] font-bold tracking-widest uppercase bg-amber-400/15 text-amber-300 border border-amber-400/30 rounded-full">
                  Coming Soon
                </span>
              </div>
              <p className="text-[10px] text-neutral-400 mt-0.5">
                Real-time 3D interactive frame visualizer & AR wall preview
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-white/10 transition"
            aria-label="Close 3D frames window"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3D Canvas / Interactive Stage */}
        <div
          className="relative h-64 sm:h-72 w-full flex items-center justify-center cursor-grab active:cursor-grabbing select-none overflow-hidden bg-gradient-to-b from-neutral-900/60 to-black/80"
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          onMouseLeave={() => setRotation({ x: -12, y: 18 })}
        >
          {/* Subtle grid on wall */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff15_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

          {/* 3D Frame element rendered using CSS 3D transforms */}
          <div
            className="relative transition-transform duration-100 ease-out"
            style={{
              perspective: '1000px',
              perspectiveOrigin: '50% 50%',
            }}
          >
            <div
              className="relative w-44 h-60 sm:w-48 sm:h-64 rounded-sm flex items-center justify-center transition-all duration-300 shadow-2xl"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
                boxShadow:
                  activeFinish === 'black'
                    ? '0 30px 60px -12px rgba(0,0,0,0.9), 0 18px 36px -18px rgba(0,0,0,0.9)'
                    : '0 30px 60px -12px rgba(255,255,255,0.15), 0 18px 36px -18px rgba(0,0,0,0.9)',
              }}
            >
              {/* Outer Frame Moulding */}
              <div
                className={`absolute inset-0 rounded-sm transition-colors duration-300 ${
                  activeFinish === 'black'
                    ? 'border-[14px] border-neutral-900 bg-neutral-950 shadow-[inset_0_2px_4px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.8)]'
                    : 'border-[14px] border-neutral-100 bg-neutral-200 shadow-[inset_0_2px_4px_rgba(255,255,255,0.8),inset_0_-2px_4px_rgba(0,0,0,0.2)]'
                }`}
              >
                {/* 3D Extrusion Side simulation */}
                <div
                  className="absolute inset-0 border border-white/20 pointer-events-none"
                  style={{ transform: 'translateZ(10px)' }}
                />

                {/* Inner Poster Art */}
                <div className="w-full h-full relative overflow-hidden bg-gradient-to-tr from-neutral-900 via-neutral-800 to-neutral-700 flex flex-col items-center justify-center p-3 text-center">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-amber-300 mb-2 border border-white/10">
                    <Sparkles className="w-5 h-5 animate-pulse" />
                  </div>
                  <p className="text-[10px] font-serif uppercase tracking-widest text-neutral-200 font-bold">
                    A4 Precision
                  </p>
                  <p className="text-[8px] tracking-wider text-neutral-400 uppercase mt-0.5">
                    21.0 × 29.7 cm
                  </p>
                  <div className="mt-3 px-2.5 py-1 rounded-full bg-black/60 border border-white/15 text-[8px] uppercase tracking-widest text-amber-300 font-semibold">
                    Interactive 3D
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive touch hint overlay */}
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center pointer-events-none">
            <span className="text-[10px] text-neutral-400 bg-neutral-950/70 border border-white/10 px-3 py-1 rounded-full backdrop-blur-md flex items-center gap-1.5">
              <Eye className="w-3 h-3 text-amber-400" />
              <span>Drag or move cursor to rotate in 3D</span>
            </span>
          </div>
        </div>

        {/* Finish Controls & Teaser info */}
        <div className="p-5 border-t border-white/10 space-y-4 bg-white/[0.01]">
          {/* Finish selector */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-neutral-400" />
              <span>Switch Frame Moulding</span>
            </span>
            <div className="inline-flex p-1 bg-white/5 border border-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveFinish('black')}
                className={`px-3 py-1 rounded text-[11px] font-semibold transition ${
                  activeFinish === 'black'
                    ? 'bg-white text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Deep Black
              </button>
              <button
                type="button"
                onClick={() => setActiveFinish('white')}
                className={`px-3 py-1 rounded text-[11px] font-semibold transition ${
                  activeFinish === 'white'
                    ? 'bg-white text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Minimalist White
              </button>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-2 gap-2.5 pt-1 text-[11px] text-neutral-300">
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
              <p className="font-semibold text-white">Augmented Reality (AR)</p>
              <p className="text-[10px] text-neutral-400 mt-0.5">
                Preview frames on your actual room wall using your phone camera.
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
              <p className="font-semibold text-white">Custom Lighting Studio</p>
              <p className="text-[10px] text-neutral-400 mt-0.5">
                Test morning sunlight, warm evening ambiance & gallery spots.
              </p>
            </div>
          </div>

          {/* Coming Soon Callout */}
          <div className="p-3 rounded-lg bg-amber-400/10 border border-amber-400/30 flex items-center justify-between text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                <strong>Coming Soon</strong> in the next release for Your Framies.
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 bg-white text-neutral-950 rounded text-[10px] font-semibold uppercase tracking-wider hover:bg-neutral-200 transition"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
