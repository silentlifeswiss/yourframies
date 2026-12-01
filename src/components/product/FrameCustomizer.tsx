import React, { useState } from 'react'
import { Upload, Check, RefreshCw } from 'lucide-react'
import { FrameCustomization, Product } from '../../types'
import { useCart } from '../../context/CartContext'
import { formatINR } from '../../utils/formatters'

interface FrameCustomizerProps {
  baseProduct?: Product
  onAddedToCart?: () => void
}

const DEFAULT_SAMPLE_PHOTO = ''

export const FrameCustomizer: React.FC<FrameCustomizerProps> = ({
  baseProduct,
  onAddedToCart,
}) => {
  const { addToCart } = useCart()

  const [uploadedImage, setUploadedImage] = useState<string>(baseProduct?.images[0] || DEFAULT_SAMPLE_PHOTO)
  const [isCustomPhoto, setIsCustomPhoto] = useState(false)
  const [photoName, setPhotoName] = useState<string>('custom-photo.jpg')

  // Customization State (A4 Exclusive & Deep Black / Minimalist White)
  const [frameSize] = useState<FrameCustomization['frameSize']>('A4')
  const [moulding, setMoulding] = useState<FrameCustomization['moulding']>('Deep Black')

  // Flat ₹225 A4 pricing across custom studio & catalog
  const basePrice = baseProduct ? baseProduct.basePriceINR : 225
  const finalPrice = basePrice

  // Handle Photo Upload (automatically optimizes large photos so order payload fits cleanly)
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 15 * 1024 * 1024) {
      alert('File size exceeds 15MB limit. Please upload a smaller high-res photo.')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string | undefined
      if (!dataUrl) return

      if (file.size <= 900 * 1024) {
        setUploadedImage(dataUrl)
        setIsCustomPhoto(true)
        setPhotoName(file.name)
        return
      }

      const img = new Image()
      img.onload = () => {
        const maxDim = 1600
        let width = img.width
        let height = img.height
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height)
          const compressed = canvas.toDataURL('image/jpeg', 0.85)
          setUploadedImage(compressed)
        } else {
          setUploadedImage(dataUrl)
        }
        setIsCustomPhoto(true)
        setPhotoName(file.name)
      }
      img.onerror = () => {
        setUploadedImage(dataUrl)
        setIsCustomPhoto(true)
        setPhotoName(file.name)
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  const getMouldingStyle = () => {
    if (moulding === 'Minimalist White' || moulding === 'White Minimalist') {
      return 'bg-neutral-100 border-[16px] sm:border-[22px] border-neutral-100 ring-1 ring-neutral-300'
    }
    return 'bg-neutral-900 border-[16px] sm:border-[22px] border-neutral-900 ring-1 ring-white/20'
  }

  const handleAddToCart = () => {
    const targetProduct: Product = baseProduct || {
      id: 'custom-bespoke-frame',
      title: isCustomPhoto ? `Custom A4 Frame (${photoName})` : 'Custom A4 Photo Frame',
      slug: 'custom-studio-frame',
      description: `A4 frame in ${moulding}.`,
      basePriceINR: basePrice,
      images: [uploadedImage],
      availableSizes: ['A4'],
      availableMouldings: ['Deep Black', 'Minimalist White'],
      isCustomizable: true,
      isActive: true,
      stockQuantity: 999,
    }

    addToCart(
      targetProduct,
      {
        frameSize,
        moulding,
        photoUrl: uploadedImage,
        photoName: isCustomPhoto ? photoName : undefined,
      },
      1,
      finalPrice
    )

    if (onAddedToCart) onAddedToCart()
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-start">
      {/* Left: Dark Studio Wall Stage */}
      <div className="lg:col-span-7 flex flex-col">
        <div className="w-full bg-neutral-900/70 rounded-lg p-6 sm:p-12 flex flex-col items-center justify-center min-h-[340px] sm:min-h-[480px] relative border border-white/10">
          <div
            className={`transition-all duration-300 relative max-w-[82%] sm:max-w-[340px] w-full flex items-center justify-center ${getMouldingStyle()}`}
            style={{
              boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.75)',
            }}
          >
            <div className="w-full relative overflow-hidden aspect-[3/4] bg-neutral-950">
              {uploadedImage ? (
                <img
                  src={uploadedImage}
                  alt="Customized Artwork Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <label className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-neutral-400 gap-2.5 cursor-pointer hover:bg-neutral-900/80 transition-colors">
                  <Upload className="w-7 h-7 text-amber-400" />
                  <p className="text-xs font-semibold text-white">Tap to Upload Photo</p>
                  <p className="text-[11px] text-neutral-400">JPG or PNG · Live A4 preview</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-400">
            <span>A4 · 21 × 29.7 cm</span>
            <span className="text-white/25">/</span>
            <span className="text-neutral-200">{moulding}</span>
          </div>
        </div>

        {/* Upload Actions */}
        <div className="mt-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-400">
          <label className="w-full sm:w-auto cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-neutral-900 border border-white/20 text-white font-medium hover:border-amber-400 transition-colors">
            <Upload className="w-4 h-4 text-amber-400" />
            <span>{uploadedImage ? 'Replace Photo (JPG/PNG)' : 'Upload Your Photo (JPG/PNG)'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>

          {isCustomPhoto && (
            <button
              type="button"
              onClick={() => {
                setUploadedImage(DEFAULT_SAMPLE_PHOTO)
                setIsCustomPhoto(false)
                setPhotoName('custom-photo.jpg')
              }}
              className="flex items-center gap-1.5 text-neutral-400 hover:text-white underline"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Clear photo
            </button>
          )}
        </div>
      </div>

      {/* Right: Studio Specification Controls */}
      <div className="lg:col-span-5 space-y-6 bg-neutral-900/75 p-5 sm:p-8 rounded-lg border border-white/10 text-white">
        <div>
          <span className="text-[11px] font-mono tracking-[0.18em] text-amber-400 uppercase">
            Specification
          </span>
          <h2 className="text-2xl font-serif text-white mt-1">Frame Configuration</h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            Print &amp; frame your photo in standard A4 at a flat ₹225.
          </p>
        </div>

        {/* 1. Frame Size */}
        <div className="pt-4 border-t border-white/10">
          <div className="flex justify-between items-center text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-2">
            <span>1. Format</span>
            <span className="text-emerald-400 font-mono text-[11px]">Ready to Hang</span>
          </div>
          <div className="p-3.5 bg-black/35 border border-white/15 rounded-md flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-amber-400 text-neutral-950 flex items-center justify-center font-bold text-xs shrink-0">
                A4
              </div>
              <div>
                <p className="font-semibold text-sm text-white">Standard A4 Frame</p>
                <p className="text-[11px] text-neutral-400 font-mono">21.0 × 29.7 cm (8.3 × 11.7 in)</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-amber-300">₹{finalPrice}</span>
          </div>
        </div>

        {/* 2. Frame Finish */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-2.5">
            2. Frame Finish: <span className="text-white">{moulding}</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { name: 'Deep Black', color: '#171717', desc: 'Matte black profile' },
              { name: 'Minimalist White', color: '#f5f5f5', desc: 'Clean white profile' },
            ].map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => setMoulding(item.name as FrameCustomization['moulding'])}
                className={`flex items-center gap-3 p-3 rounded-md border text-xs text-left transition-colors min-h-[56px] ${
                  moulding === item.name
                    ? 'border-amber-400 bg-white/10 text-white'
                    : 'border-white/15 bg-black/30 text-neutral-300 hover:border-white/30'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-sm border border-white/25 shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <div>
                  <span className="block font-semibold text-white">{item.name}</span>
                  <span className="block text-[11px] text-neutral-400">{item.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Price & CTA */}
        <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-neutral-400 block">Total</span>
            <div className="text-2xl font-bold text-amber-300 font-mono">{formatINR(finalPrice)}</div>
            <p className="text-[11px] text-emerald-400 mt-0.5">
              Free shipping above ₹999
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="w-full sm:w-auto sm:flex-1 sm:max-w-xs py-3.5 px-6 rounded-md bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs uppercase tracking-widest font-bold active:scale-[0.98] transition-colors flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 stroke-[2.25]" />
            <span>Add To Bag</span>
          </button>
        </div>
      </div>
    </div>
  )
}
