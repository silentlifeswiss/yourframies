import React, { useState, useEffect } from 'react'
import { X, ShieldCheck, ArrowRight, RefreshCw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { isValidIndianPhone, normalizeIndianPhone } from '../../utils/formatters'
import { readSavedCustomerProfile } from '../../utils/customerProfile'

interface CheckoutAuthModalProps {
  isOpen: boolean
  onClose: () => void
  onAuthenticated?: (info: {
    name?: string
    email?: string
    phone?: string
    emailVerified?: boolean
  }) => void
}

export const CheckoutAuthModal: React.FC<CheckoutAuthModalProps> = ({
  isOpen,
  onClose,
  onAuthenticated,
}) => {
  const { login, register, sendEmailCode, verifyEmailCodeAndLogin } = useAuth()
  const saved = readSavedCustomerProfile()

  const [tab, setTab] = useState<'signup' | 'login'>(() => (saved.email ? 'login' : 'signup'))
  const [loginMethod, setLoginMethod] = useState<'password' | 'code'>('password')

  // Sign up fields
  const [signupName, setSignupName] = useState(() => saved.fullName || '')
  const [signupEmail, setSignupEmail] = useState(() => saved.email || '')
  const [signupPhone, setSignupPhone] = useState(() => saved.phone || '')
  const [signupPassword, setSignupPassword] = useState('')

  // Login fields
  const [loginEmail, setLoginEmail] = useState(() => saved.email || '')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginCode, setLoginCode] = useState('')
  const [challengeToken, setChallengeToken] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  useEffect(() => {
    if (resendTimer <= 0) return
    const timer = window.setInterval(() => {
      setResendTimer((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendTimer])

  if (!isOpen) return null

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    const cleanName = signupName.trim()
    const cleanEmail = signupEmail.trim().toLowerCase()
    const cleanPhone = normalizeIndianPhone(signupPhone)

    if (!cleanName) {
      setErrorMsg('Please enter your full name.')
      return
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.')
      return
    }
    if (!isValidIndianPhone(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6–9.')
      return
    }
    if (signupPassword && signupPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await register(cleanName, cleanEmail, cleanPhone, signupPassword || undefined)
      if (res.success) {
        onAuthenticated?.({
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          emailVerified: false,
        })
        onClose()
      } else {
        setErrorMsg(res.message || 'Could not create account. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSendLoginCode = async () => {
    setErrorMsg('')
    setInfoMsg('')
    const cleanEmail = loginEmail.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await sendEmailCode(cleanEmail, 'login')
      if (res.success) {
        setLoginEmail(cleanEmail)
        setChallengeToken(res.challengeToken || '')
        setCodeSent(true)
        setResendTimer(30)
        setLoginCode('')
        setInfoMsg(res.message || `6-digit code sent to ${cleanEmail}.`)
      } else {
        setErrorMsg(res.message || 'Unable to send login code right now.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    const cleanEmail = loginEmail.trim().toLowerCase()

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.')
      return
    }

    if (loginMethod === 'code') {
      if (!codeSent) {
        await handleSendLoginCode()
        return
      }
      const cleanCode = loginCode.replace(/\D/g, '').trim()
      if (cleanCode.length !== 6) {
        setErrorMsg('Enter the 6-digit verification code sent to your email.')
        return
      }
      setIsSubmitting(true)
      try {
        const res = await verifyEmailCodeAndLogin(cleanEmail, cleanCode, challengeToken || undefined)
        if (res.success) {
          onAuthenticated?.({
            name: res.user?.name,
            email: res.user?.email || cleanEmail,
            phone: res.user?.phone,
            emailVerified: true,
          })
          onClose()
        } else {
          setErrorMsg(res.message || 'Verification failed. Check your code.')
        }
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    if (!loginPassword || loginPassword.length < 4) {
      setErrorMsg('Please enter your password (at least 4 characters).')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await login(cleanEmail, loginPassword)
      if (res.success) {
        const latestSaved = readSavedCustomerProfile()
        onAuthenticated?.({
          name: latestSaved.fullName,
          email: cleanEmail,
          phone: latestSaved.phone,
          emailVerified: false,
        })
        onClose()
      } else {
        setErrorMsg(res.message || 'Sign in failed. Please check your details.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign up or log in before ordering"
      className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-neutral-900 border border-white/15 rounded-xl max-w-md w-full p-5 sm:p-6 shadow-2xl relative text-neutral-100">
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss sign in popup"
          className="absolute top-4 right-4 p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4 pr-7">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-400 mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Save Details Across Visits</span>
          </div>
          <h2 className="font-serif text-2xl text-white leading-tight">
            Sign Up or Log In Before Ordering
          </h2>
          <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
            Keep your name, mobile number, and shipping address saved on this device so you do not have to re-enter them next time you return.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-black/40 border border-white/10 mb-4">
          <button
            type="button"
            onClick={() => {
              setTab('signup')
              setErrorMsg('')
              setInfoMsg('')
            }}
            className={`py-2 text-xs font-semibold rounded transition-colors ${
              tab === 'signup'
                ? 'bg-amber-400 text-neutral-950'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('login')
              setErrorMsg('')
              setInfoMsg('')
            }}
            className={`py-2 text-xs font-semibold rounded transition-colors ${
              tab === 'login'
                ? 'bg-amber-400 text-neutral-950'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            Log In
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 p-2.5 rounded-md bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mb-3 p-2.5 rounded-md bg-emerald-950/50 border border-emerald-500/35 text-emerald-200 text-xs">
            {infoMsg}
          </div>
        )}

        {tab === 'signup' ? (
          <form onSubmit={handleSignupSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-2 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-xs focus:ring-1 focus:ring-amber-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-xs focus:ring-1 focus:ring-amber-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={signupPhone}
                onChange={(e) => setSignupPhone(normalizeIndianPhone(e.target.value))}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-xs font-mono focus:ring-1 focus:ring-amber-400 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                Password (optional)
              </label>
              <input
                type="password"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full px-3 py-2 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-xs focus:ring-1 focus:ring-amber-400 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-bold uppercase tracking-wider rounded-md flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Saving...' : 'Sign Up & Save Info'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-3">
            <div className="flex items-center justify-end gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod(loginMethod === 'password' ? 'code' : 'password')
                  setErrorMsg('')
                  setInfoMsg('')
                }}
                className="text-amber-400 hover:text-amber-300 underline"
              >
                {loginMethod === 'password' ? 'Use 6-digit email code instead' : 'Use password instead'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => {
                  setLoginEmail(e.target.value)
                  setCodeSent(false)
                  setLoginCode('')
                }}
                placeholder="you@example.com"
                className="w-full px-3 py-2 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-xs focus:ring-1 focus:ring-amber-400 outline-none"
              />
            </div>

            {loginMethod === 'password' ? (
              <div>
                <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3 py-2 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-xs focus:ring-1 focus:ring-amber-400 outline-none"
                />
              </div>
            ) : (
              codeSent && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-semibold text-neutral-300">
                      6-Digit Email Code *
                    </label>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={handleSendLoginCode}
                      className="inline-flex items-center gap-1 text-[11px] text-amber-400 disabled:text-neutral-500"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{resendTimer > 0 ? `Resend (${resendTimer}s)` : 'Resend'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={loginCode}
                    onChange={(e) => setLoginCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit login code"
                    className="w-full px-3 py-2 bg-black/40 border border-white/20 text-white placeholder:text-neutral-500 rounded-md text-xs font-mono tracking-widest text-center focus:ring-1 focus:ring-amber-400 outline-none"
                  />
                </div>
              )
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-neutral-950 text-xs font-bold uppercase tracking-wider rounded-md flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <span>
                {isSubmitting
                  ? 'Please wait...'
                  : loginMethod === 'code'
                    ? codeSent
                      ? 'Verify & Log In'
                      : 'Send Login Code'
                    : 'Log In & Save Info'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-3 py-2 text-[11px] font-medium text-neutral-400 hover:text-neutral-200 transition-colors"
        >
          Continue without signing in
        </button>
      </div>
    </div>
  )
}
