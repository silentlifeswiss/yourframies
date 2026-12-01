import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Phone, Lock, ArrowRight, ShieldCheck, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { isValidIndianPhone, normalizeIndianPhone } from '../utils/formatters'

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [challengeToken, setChallengeToken] = useState('')
  const [isCodeSent, setIsCodeSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [isSendingCode, setIsSendingCode] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  const { sendEmailCode, verifyEmailCodeAndRegister } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1)
      }, 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [resendTimer])

  const handleSendCode = async () => {
    setError('')
    setInfoMsg('')

    if (!name.trim()) {
      setError('Please provide your full name.')
      return
    }

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please provide a valid email address.')
      return
    }

    const cleanPhone = normalizeIndianPhone(phone)
    if (phone.trim() && !isValidIndianPhone(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.')
      return
    }

    setEmail(cleanEmail)
    if (cleanPhone) setPhone(cleanPhone)
    setIsSendingCode(true)
    try {
      const res = await sendEmailCode(cleanEmail, 'register')
      if (res.success) {
        setChallengeToken(res.challengeToken || '')
        setIsCodeSent(true)
        setResendTimer(30)
        setCode('')
        setInfoMsg(res.message || `6-digit verification code sent to ${cleanEmail}.`)
      } else {
        setError(res.message || 'Unable to send verification code. Please check your email address.')
      }
    } catch {
      setError('Connection error while sending verification code. Please try again.')
    } finally {
      setIsSendingCode(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please provide a valid email address.')
      return
    }

    if (!isCodeSent) {
      await handleSendCode()
      return
    }

    const cleanCode = code.replace(/\D/g, '').trim()
    if (cleanCode.length !== 6) {
      setError('Please enter the 6-digit verification code sent to your email.')
      return
    }

    const cleanPhone = normalizeIndianPhone(phone)
    setIsSubmitting(true)
    try {
      const res = await verifyEmailCodeAndRegister({
        name: name.trim(),
        email: cleanEmail,
        phone: isValidIndianPhone(cleanPhone) ? cleanPhone : undefined,
        code: cleanCode,
        challengeToken: challengeToken || undefined,
      })

      if (res.success) {
        navigate('/account')
      } else {
        setError(res.message || 'Registration failed. Please verify your email code.')
      }
    } catch {
      setError('Registration service currently unavailable. Please retry.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen py-12 sm:py-16 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-neutral-900/80 p-7 sm:p-10 rounded-lg border border-white/10 space-y-6 text-white">
          <div className="text-center">
            <span className="font-serif text-2xl tracking-widest uppercase text-white">
              Your Framies
            </span>
            <h1 className="text-lg font-semibold text-white mt-2">Create an Account</h1>
            <p className="text-xs text-neutral-400 mt-1">
              Verify your email address with a 6-digit code to track orders and manage addresses.
            </p>
          </div>

          {error && <div className="p-3 bg-red-500/10 text-red-300 text-xs rounded-md border border-red-500/30">{error}</div>}
          {infoMsg && <div className="p-3 bg-emerald-500/10 text-emerald-300 text-xs rounded-md border border-emerald-500/30">{infoMsg}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Shaurya Prakash"
                  className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-white placeholder:text-neutral-500 text-base sm:text-xs focus:border-amber-400 outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-neutral-300">
                  Email Address (Verification Required)
                </label>
                {isCodeSent && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCodeSent(false)
                      setCode('')
                    }}
                    className="text-[11px] text-neutral-400 hover:text-white underline"
                  >
                    Change
                  </button>
                )}
              </div>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  disabled={isCodeSent}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-white placeholder:text-neutral-500 text-base sm:text-xs focus:border-amber-400 outline-none disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">
                10-Digit Mobile Number (Optional for Delivery Updates)
              </label>
              <div className="relative flex">
                <span className="inline-flex items-center px-3 text-xs font-medium text-neutral-300 bg-white/10 border border-r-0 border-white/20 rounded-l-md">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                  placeholder="9876543210"
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/20 rounded-r-md text-white placeholder:text-neutral-500 text-base sm:text-xs focus:border-amber-400 outline-none font-mono"
                />
              </div>
            </div>

            {/* Email Code Input Field */}
            {isCodeSent ? (
              <div className="p-3 bg-white/5 border border-white/10 rounded-md space-y-3">
                <label className="block text-xs font-semibold text-neutral-200">
                  Enter 6-Digit Verification Code Sent to Your Email
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-white placeholder:text-neutral-500 focus:border-amber-400 outline-none font-mono tracking-widest text-center text-sm font-bold"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-neutral-400">
                  {resendTimer > 0 ? (
                    <span>Resend code in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendCode}
                      className="text-amber-300 font-medium hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Resend Code
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">
                  Create Password (Optional)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-white placeholder:text-neutral-500 text-base sm:text-xs focus:border-amber-400 outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSendingCode || isSubmitting}
              className="w-full py-3 bg-amber-400 hover:bg-amber-300 disabled:bg-white/10 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-md transition-colors flex items-center justify-center gap-2"
            >
              {isSendingCode ? (
                <span>Sending Verification Code...</span>
              ) : isSubmitting ? (
                <span>Verifying &amp; Creating Account...</span>
              ) : isCodeSent ? (
                <>
                  <span>Verify Code &amp; Register</span>
                  <ShieldCheck className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Send Email Code &amp; Register</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-2">
            <p className="text-xs text-neutral-400">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-white underline hover:text-neutral-200">
                Sign in with Email Code
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
