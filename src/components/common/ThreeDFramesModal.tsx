import React, { useState } from 'react'
import { X, Sparkles, Box, Layers, Eye, Check, Bell } from 'lucide-react'

interface ThreeDFramesModalProps {
  isOpen: boolean
  onClose: () => void
}

export const ThreeDFramesModal: React.FC<ThreeDFramesModalProps> = ({ isOpen, onClose }) => {
  const [rotation, setRotation] = useState({ x: -14, y: 22 })
  const [depth, setDepth] = useState<'1inch' | '2inch'>('1inch')
  const [activeFinish, setActiveFinish] = useState<'black' | 'white' | 'oak'>('black')
  const [subscribed, setSubscribed] = useState(false)
  const [emailInput, setEmailInput] = useState('')

  if (!isOpen) return null

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    setRotation({
      x: -y * 0.1,
      y: x * 0.1,
    })
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 0) return
    const touch = e.touches[0]
    const rect = e.currentTarget.getBoundingClientRect()
    const x = touch.clientX - rect.left - rect.width / 2
    const y = touch.clientY - rect.top - rect.height / 2
    setRotation({
      x: -y * 0.1,
      y: x * 0.1,
    })
  }

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailInput.trim()) return
    setSubscribed(true)
  }

  // Depth in CSS pixels for 3D extrusion effect
  const depthZ = depth === '1inch' ? 22 : 44
  const recessZ = depth === '1inch' ? -12 : -26

  const getFinishColors = () => {
    switch (activeFinish) {
      case 'white':
        return {
          front: 'border-neutral-200 bg-neutral-100',
          side: '#e5e5e5',
          darkSide: '#d4d4d4',
          shadow: 'rgba(255, 255, 255, 0.15)',
          text: 'text-neutral-900',
        }
      case 'oak':
        return {
          front: 'border-amber-800 bg-[#7a4826]',
          side: '#643719',
          darkSide: '#4c2912',
          shadow: 'rgba(122, 72, 38, 0.4)',
          text: 'text-amber-100',
        }
      case 'black':
      default:
        return {
          front: 'border-neutral-900 bg-neutral-950',
          side: '#171717',
          darkSide: '#0a0a0a',
          shadow: 'rgba(0, 0, 0, 0.9)',
          text: 'text-white',
        }
    }
  }

  const finishStyles = getFinishColors()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog Window */}
      <div className="relative w-full max-w-lg bg-neutral-950/95 border border-white/15 rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.9)] overflow-hidden text-white z-10">
        {/* Subtle background glow */}
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative px-5 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold tracking-wider uppercase text-white font-serif">
                  3D Deep Box Frames
                </h3>
                <span className="px-2 py-0.5 text-[9px] font-bold tracking-widest uppercase bg-amber-400/15 text-amber-300 border border-amber-400/30 rounded-full flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> Coming Soon
                </span>
              </div>
              <p className="text-[10px] text-neutral-400 mt-0.5">
                Handcrafted 1&quot; &amp; 2&quot; depth shadow box frames with wall elevation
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

        {/* 3D Depth Toggle Bar */}
        <div className="px-5 py-2.5 bg-white/[0.03] border-b border-white/10 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <span>Select Depth:</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDepth('1inch')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wider uppercase transition flex items-center gap-1.5 border ${
                depth === '1inch'
                  ? 'bg-amber-400 text-neutral-950 border-amber-400 shadow-md font-bold'
                  : 'bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <span>1&quot; Depth</span>
              <span className="text-[10px] opacity-75 font-mono">(25mm)</span>
            </button>
            <button
              type="button"
              onClick={() => setDepth('2inch')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold tracking-wider uppercase transition flex items-center gap-1.5 border ${
                depth === '2inch'
                  ? 'bg-amber-400 text-neutral-950 border-amber-400 shadow-md font-bold'
                  : 'bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <span>2&quot; Depth</span>
              <span className="text-[10px] opacity-75 font-mono">(50mm)</span>
            </button>
          </div>
        </div>

        {/* 3D Canvas / Interactive Stage */}
        <div
          className="relative h-64 sm:h-72 w-full flex items-center justify-center cursor-grab active:cursor-grabbing select-none overflow-hidden bg-gradient-to-b from-neutral-900/60 to-black/90"
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          onMouseLeave={() => setRotation({ x: -14, y: 22 })}
        >
          {/* Subtle grid on wall */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff15_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

          {/* Depth Indicator Floating Tag */}
          <div className="absolute top-3 left-3 z-20 pointer-events-none">
            <div className="px-2.5 py-1 rounded-md bg-black/70 border border-white/15 backdrop-blur-md text-[10px] font-mono text-amber-300">
              Depth: {depth === '1inch' ? '1.0 Inch / 25 mm Profile' : '2.0 Inch / 50 mm Deep Box'}
            </div>
          </div>

          {/* 3D Frame element rendered using CSS 3D transforms */}
          <div
            className="relative transition-transform duration-100 ease-out"
            style={{
              perspective: '1200px',
              perspectiveOrigin: '50% 50%',
            }}
          >
            {/* The 3D Box Container */}
            <div
              className="relative w-44 h-60 sm:w-48 sm:h-64 transition-all duration-300"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
              }}
            >
              {/* Back Wall (Recessed Artwork) */}
              <div
                className="absolute inset-0 bg-neutral-900 rounded-sm overflow-hidden flex flex-col items-center justify-center p-3 text-center border border-white/10"
                style={{
                  transform: `translateZ(${recessZ}px)`,
                  boxShadow: `inset 0 0 40px rgba(0,0,0,0.85)`,
                }}
              >
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-amber-300 mb-2 border border-white/10">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <p className="text-[10px] font-serif uppercase tracking-widest text-neutral-200 font-bold">
                  Recessed Art Plane
                </p>
                <p className="text-[8px] tracking-wider text-neutral-400 uppercase mt-0.5">
                  {depth === '1inch' ? '1" (25mm) Depth Shadow' : '2" (50mm) Ultra Deep Shadow'}
                </p>
                <div className="mt-3 px-2 py-0.5 rounded-full bg-black/60 border border-white/15 text-[8px] uppercase tracking-widest text-amber-300 font-semibold font-mono">
                  {depth === '1inch' ? 'Elevation: 1.00"' : 'Elevation: 2.00"'}
                </div>
              </div>

              {/* Front Bezel Moulding */}
              <div
                className={`absolute inset-0 rounded-sm border-[14px] ${finishStyles.front} shadow-2xl transition-all pointer-events-none`}
                style={{
                  transform: `translateZ(${depthZ}px)`,
                  boxShadow: `0 35px 60px -15px ${finishStyles.shadow}`,
                }}
              >
                {/* Clear Acrylic Simulation */}
                <div className="w-full h-full bg-gradient-to-tr from-transparent via-white/5 to-white/10 backdrop-blur-[0.5px] border border-white/20" />
              </div>

              {/* 3D Box Sides (Top, Bottom, Left, Right) to give true 1" or 2" depth */}
              {/* Right Side Wall */}
              <div
                className="absolute right-0 top-0 h-full origin-right"
                style={{
                  width: `${depthZ - recessZ}px`,
                  backgroundColor: finishStyles.darkSide,
                  transform: `rotateY(90deg) translateZ(0px)`,
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)',
                }}
              />

              {/* Left Side Wall */}
              <div
                className="absolute left-0 top-0 h-full origin-left"
                style={{
                  width: `${depthZ - recessZ}px`,
                  backgroundColor: finishStyles.side,
                  transform: `rotateY(-90deg) translateZ(0px)`,
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.3)',
                }}
              />

              {/* Top Side Wall */}
              <div
                className="absolute top-0 left-0 w-full origin-top"
                style={{
                  height: `${depthZ - recessZ}px`,
                  backgroundColor: finishStyles.side,
                  transform: `rotateX(90deg) translateZ(0px)`,
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.2)',
                }}
              />

              {/* Bottom Side Wall */}
              <div
                className="absolute bottom-0 left-0 w-full origin-bottom"
                style={{
                  height: `${depthZ - recessZ}px`,
                  backgroundColor: finishStyles.darkSide,
                  transform: `rotateX(-90deg) translateZ(0px)`,
                  boxShadow: 'inset 0 0 15px rgba(0,0,0,0.7)',
                }}
              />
            </div>
          </div>

          {/* Interactive touch hint overlay */}
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center pointer-events-none">
            <span className="text-[10px] text-neutral-300 bg-neutral-950/80 border border-white/15 px-3 py-1 rounded-full backdrop-blur-md flex items-center gap-1.5 shadow-md">
              <Eye className="w-3 h-3 text-amber-400" />
              <span>Drag or rotate to see 1&quot; &amp; 2&quot; physical side depth</span>
            </span>
          </div>
        </div>

        {/* Finish Controls & Information */}
        <div className="p-5 border-t border-white/10 space-y-4 bg-white/[0.01]">
          {/* Finish selector */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>Moulding Finish:</span>
            </span>
            <div className="inline-flex p-1 bg-white/5 border border-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveFinish('black')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition ${
                  activeFinish === 'black'
                    ? 'bg-white text-neutral-950 shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Deep Black
              </button>
              <button
                type="button"
                onClick={() => setActiveFinish('white')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition ${
                  activeFinish === 'white'
                    ? 'bg-white text-neutral-950 shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Studio White
              </button>
              <button
                type="button"
                onClick={() => setActiveFinish('oak')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition ${
                  activeFinish === 'oak'
                    ? 'bg-amber-400 text-neutral-950 shadow-sm font-bold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Natural Oak
              </button>
            </div>
          </div>

          {/* 1" vs 2" Depth Specification Cards */}
          <div className="grid grid-cols-2 gap-2.5 pt-1 text-[11px]">
            <div
              onClick={() => setDepth('1inch')}
              className={`p-3 rounded-xl border cursor-pointer transition ${
                depth === '1inch'
                  ? 'bg-white/10 border-amber-400/50 text-white'
                  : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300">1 Inch Depth (25mm)</span>
                {depth === '1inch' && <Check className="w-3.5 h-3.5 text-amber-400" />}
              </div>
              <p className="text-[10px] text-neutral-400 mt-1">
                Classic deep box profile. Ideal for recessed photo prints, modern fine art, and contemporary wall elevation.
              </p>
            </div>

            <div
              onClick={() => setDepth('2inch')}
              className={`p-3 rounded-xl border cursor-pointer transition ${
                depth === '2inch'
                  ? 'bg-white/10 border-amber-400/50 text-white'
                  : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300">2 Inch Depth (50mm)</span>
                {depth === '2inch' && <Check className="w-3.5 h-3.5 text-amber-400" />}
              </div>
              <p className="text-[10px] text-neutral-400 mt-1">
                Extra-deep shadow box. Perfect for canvas elevation, 3D memorabilia, collages, and statement gallery walls.
              </p>
            </div>
          </div>

          {/* Coming Soon Callout & Notification Bar */}
          <div className="p-3.5 rounded-xl bg-amber-400/10 border border-amber-400/30 text-xs text-amber-200">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  <strong>Coming Soon</strong> to Your Framies catalog.
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1 bg-white text-neutral-950 rounded-lg text-[10px] font-semibold uppercase tracking-wider hover:bg-neutral-200 transition"
              >
                Close
              </button>
            </div>

            {!subscribed ? (
              <form onSubmit={handleSubscribe} className="mt-3 pt-2.5 border-t border-amber-400/20 flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Enter email to get notified when 3D launches"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-black/50 border border-white/20 rounded-lg text-[11px] text-white placeholder:text-neutral-500 outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold text-[10px] uppercase tracking-wider rounded-lg transition shrink-0 flex items-center gap-1"
                >
                  <Bell className="w-3 h-3" />
                  <span>Notify Me</span>
                </button>
              </form>
            ) : (
              <div className="mt-2 text-[11px] text-emerald-400 flex items-center gap-1.5 font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>You will be notified as soon as 1&quot; &amp; 2&quot; deep frames go live!</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}