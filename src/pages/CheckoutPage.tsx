import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  ShieldCheck,
  CreditCard,
  Banknote,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Lock,
  Truck,
  ArrowRight,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
  Tag,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useOrders } from '../context/OrderContext'
import { useAuth } from '../context/AuthContext'
import { checkIndianPincode, lookupPincode } from '../data/pincodes'
import { formatINR, isValidIndianPhone, normalizeIndianPhone } from '../utils/formatters'
import { isInstagramOrMetaBrowser } from '../utils/browserEnv'
import { PaymentMethod } from '../types'
import { api } from '../services/api'
import { CheckoutAuthModal } from '../components/checkout/CheckoutAuthModal'
import { readSavedCustomerProfile, saveCustomerProfile } from '../utils/customerProfile'

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

const CHECKOUT_DRAFT_KEY = 'yourframies_checkout_draft'

function readCheckoutDraft(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CHECKOUT_DRAFT_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate()
  const { items, subtotalINR, discountINR, shippingFeeINR, clearCart, appliedCoupon, applyCoupon, removeCoupon } = useCart()
  const { createOrder } = useOrders()
  const { user, isAuthenticated } = useAuth()

  const initialDraft = readCheckoutDraft()
  const savedProfile = readSavedCustomerProfile()
  const [authPopupDismissed, setAuthPopupDismissed] = useState(false)

  // Coupon State
  const [couponInput, setCouponInput] = useState('')
  const [couponMsg, setCouponMsg] = useState<{ text: string; isError: boolean } | null>(null)

  const handleApplyCoupon = (e?: React.SyntheticEvent) => {
    e?.preventDefault()
    if (!couponInput.trim()) return
    const res = applyCoupon(couponInput.trim())
    setCouponMsg({ text: res.message, isError: !res.success })
    if (res.success) setCouponInput('')
  }

  // Form Fields (persisted across page refresh & return visits)
  const [fullName, setFullName] = useState(
    () => initialDraft.fullName || savedProfile.fullName || user?.name || ''
  )
  const [email, setEmail] = useState(
    () => initialDraft.email || savedProfile.email || user?.email || ''
  )
  const [phone, setPhone] = useState(
    () => initialDraft.phone || savedProfile.phone || user?.phone || ''
  )
  const [addressLine1, setAddressLine1] = useState(
    () => initialDraft.addressLine1 || savedProfile.addressLine1 || ''
  )
  const [addressLine2, setAddressLine2] = useState(
    () => initialDraft.addressLine2 || savedProfile.addressLine2 || ''
  )
  const [city, setCity] = useState(() => initialDraft.city || savedProfile.city || '')
  const [state, setState] = useState(() => initialDraft.state || savedProfile.state || '')
  const [pincode, setPincode] = useState(
    () => initialDraft.pincode || savedProfile.pincode || ''
  )
  const [landmark, setLandmark] = useState(
    () => initialDraft.landmark || savedProfile.landmark || ''
  )
  const [orderNotes, setOrderNotes] = useState(() => initialDraft.orderNotes ?? '')
  const [verifiedEmail, setVerifiedEmail] = useState(() =>
    (initialDraft.verifiedEmail || savedProfile.verifiedEmail || user?.email || '')
      .trim()
      .toLowerCase()
  )
  const [emailCodeSent, setEmailCodeSent] = useState(false)
  const [emailCodeInput, setEmailCodeInput] = useState('')
  const [emailChallengeToken, setEmailChallengeToken] = useState('')
  const [isSendingEmailCode, setIsSendingEmailCode] = useState(false)
  const [isVerifyingEmailCode, setIsVerifyingEmailCode] = useState(false)
  const [emailCodeFeedback, setEmailCodeFeedback] = useState<{ text: string; isError: boolean } | null>(null)
  const [resendTimer, setResendTimer] = useState(0)
  const emailSectionRef = useRef<HTMLDivElement>(null)

  // Payment Selection
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() =>
    initialDraft.paymentMethod === 'COD' ? 'COD' : 'PREPAID_RAZORPAY'
  )
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStage, setProcessingStage] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [showMobileSummary, setShowMobileSummary] = useState(false)
  const isInAppBrowser = isInstagramOrMetaBrowser()

  // Pincode lookup trigger (restored immediately when 6-digit PIN is already saved)
  const [pincodeStatus, setPincodeStatus] = useState<{
    isServiceable: boolean
    isCodAvailable: boolean
    city: string
    state: string
    courierName: string
  } | null>(() => {
    const savedPin = (initialDraft.pincode || savedProfile.pincode || '').replace(/\D/g, '')
    return savedPin.length === 6 ? checkIndianPincode(savedPin) : null
  })

  // Preload Razorpay checkout script on mount so Pay button responds immediately
  useEffect(() => {
    loadRazorpayScript().catch(() => {})
  }, [])

  useEffect(() => {
    if (resendTimer <= 0) return
    const timer = window.setInterval(() => {
      setResendTimer((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendTimer])

  useEffect(() => {
    try {
      localStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          fullName,
          email,
          phone,
          addressLine1,
          addressLine2,
          city,
          state,
          pincode,
          landmark,
          orderNotes,
          paymentMethod,
          verifiedEmail,
        })
      )

      if (
        fullName ||
        email ||
        phone ||
        addressLine1 ||
        addressLine2 ||
        city ||
        state ||
        pincode ||
        landmark ||
        verifiedEmail
      ) {
        saveCustomerProfile({
          ...(fullName ? { fullName } : {}),
          ...(email ? { email: email.trim().toLowerCase() } : {}),
          ...(phone ? { phone } : {}),
          ...(addressLine1 ? { addressLine1 } : {}),
          ...(addressLine2 ? { addressLine2 } : {}),
          ...(city ? { city } : {}),
          ...(state ? { state } : {}),
          ...(pincode ? { pincode } : {}),
          ...(landmark ? { landmark } : {}),
          ...(verifiedEmail ? { verifiedEmail } : {}),
        })
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [fullName, email, phone, addressLine1, addressLine2, city, state, pincode, landmark, orderNotes, paymentMethod, verifiedEmail])

  const handlePincodeChange = async (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 6)
    setPincode(cleaned)

    if (cleaned.length === 6) {
      // Immediate synchronous postal check covering all prefixes (11-85 + 403 + 1-8)
      const check = checkIndianPincode(cleaned)
      setPincodeStatus(check)
      if (check.isServiceable) {
        setCity(check.city)
        setState(check.state)
      }

      // Asynchronous refinement with Postal Pincode Directory API
      try {
        const refined = await lookupPincode(cleaned)
        if (refined.isServiceable) {
          setPincodeStatus(refined)
          setCity(refined.city)
          setState(refined.state)
        }
      } catch {
        // Retain directory values
      }
    } else {
      setPincodeStatus(null)
    }
  }

  const cleanPhone = normalizeIndianPhone(phone)
  const isNumberFormatValid = isValidIndianPhone(cleanPhone)
  const cleanEmail = email.trim().toLowerCase()
  const isEmailFormatValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
  const isEmailVerified = Boolean(
    isEmailFormatValid &&
      (verifiedEmail === cleanEmail || user?.email?.trim().toLowerCase() === cleanEmail)
  )

  const handleSendCheckoutEmailCode = async (): Promise<{ ok: boolean; message?: string }> => {
    if (!isEmailFormatValid) {
      const msg = 'Enter a valid email address for order confirmation.'
      setEmailCodeFeedback({ text: msg, isError: true })
      return { ok: false, message: msg }
    }
    setIsSendingEmailCode(true)
    setEmailCodeFeedback(null)
    try {
      const res = await api.sendEmailCode(cleanEmail, 'checkout')
      if (res.success) {
        setEmailChallengeToken(res.challengeToken || '')
        setEmailCodeSent(true)
        setEmailCodeInput('')
        setResendTimer(30)
        setEmailCodeFeedback({
          text: res.message || `6-digit verification code sent to ${cleanEmail}.`,
          isError: false,
        })
        return { ok: true, message: res.message }
      }
      const errText = res.message || 'Unable to send verification code right now.'
      setEmailCodeFeedback({ text: errText, isError: true })
      return { ok: false, message: errText }
    } catch {
      const errText = 'Connection error while sending verification code.'
      setEmailCodeFeedback({ text: errText, isError: true })
      return { ok: false, message: errText }
    } finally {
      setIsSendingEmailCode(false)
    }
  }

  const handleVerifyCheckoutEmailCode = async () => {
    const cleanCode = emailCodeInput.replace(/\D/g, '').trim()
    if (cleanCode.length !== 6) {
      setEmailCodeFeedback({ text: 'Enter the 6-digit verification code.', isError: true })
      return
    }
    setIsVerifyingEmailCode(true)
    setEmailCodeFeedback(null)
    try {
      const res = await api.verifyEmailCode({
        email: cleanEmail,
        code: cleanCode,
        name: fullName.trim() || undefined,
        phone: isNumberFormatValid ? cleanPhone : undefined,
        purpose: 'checkout',
        challengeToken: emailChallengeToken || undefined,
      })
      if (res.success) {
        setVerifiedEmail(cleanEmail)
        setEmailCodeSent(false)
        setEmailCodeInput('')
        setEmailCodeFeedback({ text: 'Email address verified!', isError: false })
        setErrorMsg('')
      } else {
        setEmailCodeFeedback({
          text: res.message || 'Invalid verification code. Please check and retry.',
          isError: true,
        })
      }
    } catch {
      setEmailCodeFeedback({ text: 'Verification failed. Please retry.', isError: true })
    } finally {
      setIsVerifyingEmailCode(false)
    }
  }

  // Cost Computations (₹5 nominal COD handling fee)
  const codCharge = paymentMethod === 'COD' ? 5 : 0
  const totalPayable = subtotalINR - discountINR + shippingFeeINR + codCharge

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (items.length === 0) {
      navigate('/cart')
      return
    }

    const cleanedPincode = pincode.replace(/\D/g, '').slice(0, 6)
    const trimmedEmail = email.trim()

    if (!fullName.trim() || !trimmedEmail || !phone.trim() || !addressLine1.trim() || !cleanedPincode) {
      setErrorMsg('Please complete all required shipping fields.')
      return
    }

    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address for order updates.')
      return
    }

    if (!isNumberFormatValid) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.')
      return
    }

    if (!/^[1-9]\d{5}$/.test(cleanedPincode)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.')
      return
    }

    if (pincodeStatus && !pincodeStatus.isServiceable) {
      setErrorMsg('The entered PIN code is not serviceable by our courier partners.')
      return
    }

    if (!city.trim() || !state.trim()) {
      setErrorMsg('Please enter your delivery City and State.')
      return
    }

    if (paymentMethod === 'COD' && pincodeStatus && !pincodeStatus.isCodAvailable) {
      setErrorMsg('Cash on Delivery is not available for this PIN code. Please select Razorpay online payment.')
      return
    }

    if (!isEmailVerified) {
      emailSectionRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
      if (!emailCodeSent) {
        setIsProcessing(true)
        const codeRes = await handleSendCheckoutEmailCode()
        setIsProcessing(false)
        if (codeRes.ok) {
          setErrorMsg('Verification code sent to your email. Enter the 6-digit code to verify before placing your order.')
        } else {
          setErrorMsg(codeRes.message || 'Please verify your email address before placing your order.')
        }
      } else {
        setErrorMsg('Please enter and confirm the 6-digit verification code sent to your email first.')
      }
      return
    }

    setIsProcessing(true)
    setProcessingStage(
      paymentMethod === 'COD'
        ? 'Confirming address & placing your COD order...'
        : 'Connecting to Razorpay payment gateway...'
    )

    try {
      const cleanedPhone = phone.replace(/\D/g, '').slice(-10)
      const cleanedPincode = pincode.replace(/\D/g, '').slice(0, 6)
      const determinedCity = city.trim() || pincodeStatus?.city || 'Metro Area'
      const determinedState = state.trim() || pincodeStatus?.state || 'India'

      // 1. Prepare base order details
      const orderPayloadBase = {
        userId: user?.id,
        items: items.map((i) => ({
          productId: i.productId,
          title: i.product.title,
          priceINR: i.priceINR,
          quantity: i.quantity,
          customization: {
            ...(i.customization || {
              frameSize: 'A4',
              moulding: 'Deep Black',
              glassType: 'Acrylic Glaze',
            }),
            photoUrl: i.customization?.photoUrl || i.product.images?.[0],
          },
        })),
        shippingAddress: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: cleanedPhone,
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || undefined,
          landmark: landmark.trim() || undefined,
          city: determinedCity,
          state: determinedState,
          pincode: cleanedPincode,
        },
        notes: orderNotes.trim() || undefined,
        couponCode: appliedCoupon?.code || undefined,
        paymentMethod,
      }

      // 2. Handle Cash on Delivery (COD) - placed directly in DB with PENDING payment
      if (paymentMethod === 'COD') {
        const orderRes = await api.createOrder(orderPayloadBase)
        if (!orderRes.success || !orderRes.data) {
          setErrorMsg(orderRes.message || 'Unable to place order. Please review your shipping details.')
          setProcessingStage(null)
          setIsProcessing(false)
          return
        }

        const createdOrder = orderRes.data
        createOrder({
          id: createdOrder.id,
          orderNumber: createdOrder.orderNumber,
          userId: user?.id,
          status: createdOrder.status,
          paymentMethod: createdOrder.paymentMethod,
          paymentStatus: createdOrder.paymentStatus,
          currency: 'INR',
          subtotalINR: createdOrder.subtotalINR,
          discountINR: createdOrder.discountINR,
          shippingFeeINR: createdOrder.shippingFeeINR,
          codChargeINR: createdOrder.codChargeINR,
          totalINR: createdOrder.totalINR,
          shippingAddress: createdOrder.shippingAddress,
          items: createdOrder.items,
          notes: createdOrder.notes,
          awbCode: createdOrder.awbCode,
          courierPartner: createdOrder.courierPartner,
        } as any)

        try { localStorage.removeItem(CHECKOUT_DRAFT_KEY) } catch {}
        clearCart()
        setProcessingStage(null)
        setIsProcessing(false)
        navigate(`/order-confirmation/${createdOrder.orderNumber}`)
        return
      }

      // 3. Handle Prepaid Razorpay: payment MUST be completed and verified before placing order in DB
      if (paymentMethod === 'PREPAID_RAZORPAY') {
        const scriptReady = await loadRazorpayScript()
        if (!scriptReady || !(window as any).Razorpay) {
          setErrorMsg('Payment gateway could not be loaded. Please check your internet connection or ad-blocker settings.')
          setProcessingStage(null)
          setIsProcessing(false)
          return
        }

        const tempReceipt = `rcpt_${Date.now()}`
        const rzpOrderRes = await api.createRazorpayOrder(totalPayable, tempReceipt)

        if (!rzpOrderRes.success || !rzpOrderRes.data) {
          setErrorMsg(rzpOrderRes.message || 'Payment initiation failed. Please try again.')
          setProcessingStage(null)
          setIsProcessing(false)
          return
        }

        const razorpayOptions = {
          key: rzpOrderRes.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_live_U5OGherACJU1kQ',
          amount: rzpOrderRes.data.amount,
          currency: 'INR',
          name: 'Your Framies',
          description: 'Custom Art & Gallery Frames',
          image: '/favicon.ico',
          order_id: rzpOrderRes.data.id,
          handler: async (resp: any) => {
            setIsProcessing(true)
            setProcessingStage('Confirming payment & creating your order...')
            try {
              // Confirm payment from Razorpay and place order in database atomically
              const orderRes = await api.createOrder({
                ...orderPayloadBase,
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              })

              if (!orderRes.success || !orderRes.data) {
                setErrorMsg(orderRes.message || `Payment received (${resp.razorpay_payment_id}) but order recording failed. Please contact customer support.`)
                setProcessingStage(null)
                setIsProcessing(false)
                return
              }

              const createdOrder = orderRes.data
              createOrder({
                id: createdOrder.id,
                orderNumber: createdOrder.orderNumber,
                userId: user?.id,
                status: createdOrder.status,
                paymentMethod: createdOrder.paymentMethod,
                paymentStatus: createdOrder.paymentStatus,
                currency: 'INR',
                subtotalINR: createdOrder.subtotalINR,
                discountINR: createdOrder.discountINR,
                shippingFeeINR: createdOrder.shippingFeeINR,
                codChargeINR: createdOrder.codChargeINR,
                totalINR: createdOrder.totalINR,
                shippingAddress: createdOrder.shippingAddress,
                items: createdOrder.items,
                notes: createdOrder.notes,
                razorpayPaymentId: createdOrder.razorpayPaymentId,
                awbCode: createdOrder.awbCode,
                courierPartner: createdOrder.courierPartner,
              } as any)

              try { localStorage.removeItem(CHECKOUT_DRAFT_KEY) } catch {}
              clearCart()
              setProcessingStage(null)
              setIsProcessing(false)
              navigate(`/order-confirmation/${createdOrder.orderNumber}`)
            } catch (err: any) {
              setErrorMsg(err.message || 'Failed to place order after payment verification.')
              setProcessingStage(null)
              setIsProcessing(false)
            }
          },
          prefill: {
            name: fullName,
            email: email,
            contact: phone,
          },
          notes: {
            customerPincode: cleanedPincode,
          },
          theme: {
            color: '#171717',
            backdrop_color: 'rgba(0, 0, 0, 0.65)',
          },
          config: {
            display: {
              blocks: {
                upi: {
                  name: 'Pay via UPI (GPay, PhonePe, Paytm, QR)',
                  instruments: [
                    {
                      method: 'upi',
                      flows: ['qr', 'intent', 'collect'],
                    },
                  ],
                },
                other: {
                  name: 'Cards, Netbanking & Wallets',
                  instruments: [
                    { method: 'card' },
                    { method: 'netbanking' },
                    { method: 'wallet' },
                  ],
                },
              },
              sequence: ['block.upi', 'block.other'],
              preferences: {
                show_default_blocks: true,
              },
            },
          },
          modal: {
            ondismiss: () => {
              setProcessingStage(null)
              setIsProcessing(false)
              setErrorMsg('Payment was cancelled. No order was placed.')
            },
          },
        }

        const rzp = new (window as any).Razorpay(razorpayOptions)
        rzp.on('payment.failed', (err: any) => {
          setErrorMsg(err.error?.description || 'Payment failed. No order was placed. Please retry or choose Cash on Delivery.')
          setProcessingStage(null)
          setIsProcessing(false)
        })
        setProcessingStage(null)
        rzp.open()
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to place order. Please try again.')
      setProcessingStage(null)
      setIsProcessing(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 py-12 text-center">
        <div className="bg-neutral-900/80 p-8 sm:p-10 rounded-lg border border-white/10 max-w-md w-full space-y-4">
          <ShoppingBag className="w-10 h-10 text-neutral-400 mx-auto" />
          <h1 className="font-serif text-2xl sm:text-3xl text-white">Your Cart Is Empty</h1>
          <p className="text-xs text-neutral-400">
            Add a framed print or custom memory to your cart before proceeding to checkout.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-bold uppercase tracking-wider transition-colors"
          >
            <span>Browse Gallery</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-4 sm:py-10">
      <CheckoutAuthModal
        isOpen={!isAuthenticated && !authPopupDismissed}
        onClose={() => setAuthPopupDismissed(true)}
        onAuthenticated={(info) => {
          if (info.name) setFullName(info.name)
          if (info.email) {
            setEmail(info.email)
            if (info.emailVerified) {
              setVerifiedEmail(info.email.trim().toLowerCase())
            }
          }
          if (info.phone) setPhone(info.phone)
        }}
      />

      {/* Fullscreen Please Wait Overlay while order is being processed */}
      {isProcessing && processingStage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Processing order"
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-neutral-900 border border-white/15 rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full border-3 border-amber-400/25 border-t-amber-400 animate-spin mx-auto" />
            <div className="space-y-1.5">
              <h2 className="font-serif text-xl sm:text-2xl text-white">Please wait...</h2>
              <p className="text-xs sm:text-sm text-amber-300 font-medium">{processingStage}</p>
              <p className="text-[11px] text-neutral-400 pt-1">
                Do not refresh or close this window while we confirm your order.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-8">
          <h1 className="font-serif text-2xl sm:text-4xl text-white">
            Checkout & Shipping
          </h1>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => setAuthPopupDismissed(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-medium text-amber-300 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Sign Up / Log In to Save Details</span>
            </button>
          )}
        </div>

        {isInAppBrowser && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-950/60 border border-amber-400/35 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p>
              Browsing inside Instagram? Cards, UPI ID, and Cash on Delivery work smoothly here. If an external UPI app switch doesn&apos;t return cleanly, tap <strong>⋯ → Open in Browser</strong>.
            </p>
          </div>
        )}

        {/* Mobile Collapsible Order Summary Accordion */}
        <div className="lg:hidden mb-5 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setShowMobileSummary(!showMobileSummary)}
            className="w-full p-3.5 flex items-center justify-between text-left bg-black/20 hover:bg-black/30 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShoppingBag className="w-4 h-4 text-neutral-300" />
              <span>{showMobileSummary ? 'Hide Order Summary' : 'Show Order Summary'}</span>
              <span className="text-neutral-400 font-normal">({items.length} items)</span>
              {showMobileSummary ? (
                <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              )}
            </div>
            <span className="text-sm font-bold text-white">{formatINR(totalPayable)}</span>
          </button>

          {showMobileSummary && (
            <div className="p-3.5 border-t border-white/10 bg-black/20 space-y-3 text-xs">
              <div className="max-h-52 overflow-y-auto divide-y divide-white/10">
                {items.map((i) => (
                  <div key={i.id} className="py-2.5 flex items-center gap-3">
                    <img
                      src={i.customization.photoUrl || i.product.images[0]}
                      alt=""
                      className="w-10 h-12 object-cover rounded border border-white/20 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate">{i.product.title}</p>
                      <p className="text-[10px] text-neutral-400">
                        {i.customization.frameSize === 'A4' ? 'A4' : `${i.customization.frameSize}"`} • {i.customization.moulding} (x{i.quantity})
                      </p>
                      <p className="font-bold text-white mt-0.5">
                        {formatINR(i.priceINR * i.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mobile Coupon Input */}
              <div className="pt-3 border-t border-white/10">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2 bg-emerald-950/60 border border-emerald-500/40 rounded-lg text-xs text-emerald-300">
                    <div className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Code <strong>{appliedCoupon.code}</strong> applied</span>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-400 hover:text-emerald-200 text-[11px] underline font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleApplyCoupon()
                          }
                        }}
                        placeholder="Promo Code (e.g. WELCOME10)"
                        className="flex-1 px-2.5 py-1.5 bg-black/40 border border-white/20 rounded-lg text-xs text-white placeholder:text-neutral-500 uppercase tracking-wider outline-none focus:border-white"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-3 py-1.5 bg-gradient-to-r from-amber-400 to-yellow-300 text-neutral-950 text-xs font-bold uppercase rounded-lg hover:brightness-105 transition shadow-sm"
                      >
                        Apply
                      </button>
                    </div>
                    {couponMsg && (
                      <p className={`text-[10px] ${couponMsg.isError ? 'text-red-400' : 'text-emerald-400'}`}>
                        {couponMsg.text}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/10 space-y-1.5 text-neutral-300 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-white">{formatINR(subtotalINR)}</span>
                </div>
                {discountINR > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Discount</span>
                    <span>-{formatINR(discountINR)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-white">
                    {shippingFeeINR === 0 ? <strong className="text-emerald-400">FREE</strong> : formatINR(shippingFeeINR)}
                  </span>
                </div>
                {paymentMethod === 'COD' && (
                  <div className="flex justify-between text-amber-400 font-medium">
                    <span>COD Handling Fee</span>
                    <span>+{formatINR(codCharge)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs font-bold text-white pt-2 border-t border-white/10">
                  <span>Total Payable</span>
                  <span>{formatINR(totalPayable)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-10">
          {/* Left Column: Delivery Address & Payment Method */}
          <div className="lg:col-span-8 space-y-5 sm:space-y-8">
            {/* 1. Contact & Delivery Details */}
            <div className="bg-neutral-900/75 p-5 sm:p-8 rounded-lg border border-white/10 space-y-4 sm:space-y-5">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <MapPin className="w-5 h-5 text-white" />
                <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-white">
                  1. Shipping Address (India)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Recipient's Name"
                    className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1">
                    10-Digit Mobile Number *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => {
                      const cleaned = normalizeIndianPhone(e.target.value)
                      setPhone(cleaned)
                    }}
                    placeholder="9876543210 (For Courier & Updates)"
                    className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-base sm:text-xs focus:ring-1 focus:ring-white outline-none font-mono"
                  />
                </div>
              </div>

              <div ref={emailSectionRef}>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-neutral-200">
                    Email Address *
                  </label>
                  {isEmailVerified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      const nextEmail = e.target.value
                      setEmail(nextEmail)
                      if (nextEmail.trim().toLowerCase() !== verifiedEmail) {
                        setEmailCodeSent(false)
                        setEmailCodeInput('')
                        setEmailCodeFeedback(null)
                      }
                    }}
                    placeholder="For Order Receipt & Verification Code"
                    className="flex-1 min-w-0 px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-base sm:text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                  {!isEmailVerified && (
                    <button
                      type="button"
                      onClick={handleSendCheckoutEmailCode}
                      disabled={!isEmailFormatValid || isSendingEmailCode || (emailCodeSent && resendTimer > 0)}
                      className="px-3.5 py-2 rounded-md bg-amber-400 hover:bg-amber-300 text-neutral-950 text-[11px] font-bold uppercase tracking-wider disabled:opacity-45 shrink-0 transition-colors"
                    >
                      {isSendingEmailCode
                        ? 'Sending...'
                        : emailCodeSent
                          ? resendTimer > 0
                            ? `${resendTimer}s`
                            : 'Resend'
                          : 'Send Code'}
                    </button>
                  )}
                </div>

                {emailCodeSent && !isEmailVerified && (
                  <div className="mt-2.5 p-2.5 rounded-md bg-black/50 border border-white/15 flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={emailCodeInput}
                      onChange={(e) => setEmailCodeInput(e.target.value.replace(/\D/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleVerifyCheckoutEmailCode()
                        }
                      }}
                      placeholder="6-digit code"
                      className="flex-1 min-w-0 px-3 py-2 bg-black/60 border border-white/20 rounded-md text-white text-base sm:text-xs font-mono tracking-widest text-center focus:ring-1 focus:ring-amber-400 outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCheckoutEmailCode}
                      disabled={emailCodeInput.length !== 6 || isVerifyingEmailCode}
                      className="px-3.5 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-neutral-950 text-[11px] font-bold uppercase tracking-wider disabled:opacity-45 shrink-0 transition-colors"
                    >
                      {isVerifyingEmailCode ? 'Checking...' : 'Confirm'}
                    </button>
                  </div>
                )}

                {emailCodeFeedback && (
                  <p
                    className={`mt-1.5 text-[11px] ${
                      emailCodeFeedback.isError ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {emailCodeFeedback.text}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-200 mb-1">
                  House / Flat / Building No. & Street *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="address-line1"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="e.g. Flat 402, Prestige Towers, 8th Main"
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1">
                    Apartment / Area / Locality
                  </label>
                  <input
                    type="text"
                    autoComplete="address-line2"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="e.g. Indiranagar"
                    className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Near Metro Station"
                    className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1">
                    6-Digit Postal PIN *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="postal-code"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                    placeholder="560001"
                    className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Karnataka"
                    className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>
              </div>

              {pincodeStatus && (
                <div
                  className={`p-3 rounded text-xs flex items-center gap-2 ${pincodeStatus.isServiceable
                      ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
                      : 'bg-red-950/60 text-red-300 border border-red-500/40'
                    }`}
                >
                  {pincodeStatus.isServiceable ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>
                        Delivery via Shadowfax 360 available to <strong>{pincodeStatus.city}</strong>. Cash on Delivery (COD) is{' '}
                        <strong>{pincodeStatus.isCodAvailable ? 'Available' : 'Unavailable'}</strong>.
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                      <span>
                        PIN code <strong>{pincode}</strong> is currently unserviceable for courier delivery. Please check your 6-digit PIN.
                      </span>
                    </>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-200 mb-1">
                  Special Framing / Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="e.g. Call before delivery, gift wrap note..."
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded text-xs focus:ring-1 focus:ring-white outline-none"
                />
              </div>
            </div>

            {/* 2. Payment Method */}
            <div className="bg-neutral-900/75 p-5 sm:p-8 rounded-lg border border-white/10 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <CreditCard className="w-4 h-4 text-neutral-300" />
                <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-white">
                  2. Select Payment Method
                </h2>
              </div>

              {/* Option A: Razorpay */}
              <label
                className={`flex items-start gap-3 p-4 rounded-md border cursor-pointer transition-colors ${paymentMethod === 'PREPAID_RAZORPAY'
                    ? 'border-amber-400/70 bg-white/[0.06]'
                    : 'border-white/10 bg-black/25 hover:border-white/25'
                  }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'PREPAID_RAZORPAY'}
                  onChange={() => setPaymentMethod('PREPAID_RAZORPAY')}
                  className="mt-1 accent-amber-400"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-semibold text-white">
                      Razorpay Online (UPI, Cards, NetBanking, Wallets)
                    </p>
                    <span className="text-[10px] uppercase font-semibold text-emerald-300 bg-emerald-950/70 border border-emerald-500/35 px-2 py-0.5 rounded">
                      Recommended
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Instant confirmation via Razorpay.
                  </p>
                </div>
              </label>

              {/* Option B: COD */}
              <label
                className={`flex items-start gap-3 p-4 rounded-md border cursor-pointer transition-colors ${paymentMethod === 'COD'
                    ? 'border-amber-400/70 bg-white/[0.06]'
                    : 'border-white/10 bg-black/25 hover:border-white/25'
                  }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-amber-400"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-semibold text-white">Cash on Delivery (COD)</p>
                    <span className="text-[10px] text-amber-300 font-medium">+₹5 Handling Fee</span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Pay in cash upon doorstep delivery by courier agent. Courier will verify delivery PIN.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Right Column: Order Review & Submit */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-neutral-900/75 p-5 sm:p-8 rounded-lg border border-white/10 text-white space-y-5">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Order Items ({items.length})
              </h3>

              <div className="max-h-60 overflow-y-auto divide-y divide-white/10 pr-1">
                {items.map((i) => (
                  <div key={i.id} className="py-3 flex items-center gap-3">
                    <img
                      src={i.customization.photoUrl || i.product.images[0]}
                      alt=""
                      className="w-12 h-14 object-cover rounded border border-white/20 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{i.product.title}</p>
                      <p className="text-[10px] text-neutral-400">
                        {i.customization.frameSize === 'A4' ? 'A4' : `${i.customization.frameSize}"`} • {i.customization.moulding} (x{i.quantity})
                      </p>
                      <p className="text-xs font-bold text-white mt-0.5">
                        {formatINR(i.priceINR * i.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code Engine */}
              <div className="pt-3 border-t border-white/10">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-xs text-emerald-300">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-emerald-400" />
                      <span>Code <strong>{appliedCoupon.code}</strong> applied</span>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-400 hover:text-emerald-200 text-xs underline font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleApplyCoupon()
                          }
                        }}
                        placeholder="Discount Code (WELCOME10)"
                        className="flex-1 px-3 py-2 bg-black/40 border border-white/20 rounded-md text-xs text-white placeholder:text-neutral-500 uppercase tracking-wider outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-bold uppercase tracking-wider rounded-md transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                    {couponMsg && (
                      <p className={`text-[11px] ${couponMsg.isError ? 'text-red-400' : 'text-emerald-400'}`}>
                        {couponMsg.text}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 text-xs text-neutral-300 pt-4 border-t border-white/10">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-white">{formatINR(subtotalINR)}</span>
                </div>
                {discountINR > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Discount</span>
                    <span>-{formatINR(discountINR)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-white">
                    {shippingFeeINR === 0 ? <strong className="text-emerald-400">FREE</strong> : formatINR(shippingFeeINR)}
                  </span>
                </div>
                {paymentMethod === 'COD' && (
                  <div className="flex justify-between text-amber-400 font-medium">
                    <span>COD Verification Fee</span>
                    <span>+{formatINR(codCharge)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-white pt-4 border-t border-white/10 items-baseline">
                  <span>Total Amount</span>
                  <span className="text-amber-300 font-mono text-lg font-bold">{formatINR(totalPayable)}</span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-xs rounded-md">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-md transition-colors flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99]"
              >
                {isProcessing ? (
                  <span>Processing Order...</span>
                ) : (
                  <>
                    <Lock className="w-4 h-4 stroke-[2.25]" />
                    <span>Place Order ({formatINR(totalPayable)})</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center text-[10px] text-neutral-400 space-y-1">
                <p>256-Bit SSL Encrypted Checkout</p>
                <p>By placing your order, you agree to Your Framies Terms & Policies.</p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
