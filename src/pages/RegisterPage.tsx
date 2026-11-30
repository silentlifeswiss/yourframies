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
  const [otp, setOtp] = useState('')
  const [challengeToken, setChallengeToken] = useState('')
  const [isOtpSent, setIsOtpSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [error, setError] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  const { sendOtp, verifyOtpAndRegister } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let interval: any
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [resendTimer])

  const handleSendOtp = async () => {
    setError('')
    setInfoMsg('')

    if (!name.trim()) {
      setError('Please provide your full name.')
      return
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid email address.')
      return
    }

    const cleanPhone = normalizeIndianPhone(phone)

    if (!isValidIndianPhone(cleanPhone)) {
      setError('Please provide a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.')
      return
    }

    setPhone(cleanPhone)
    setIsSendingOtp(true)
    try {
      const res = await sendOtp(cleanPhone, 'register')
      if (res.success) {
        setChallengeToken(res.challengeToken || '')
        setIsOtpSent(true)
        setResendTimer(30)
        setOtp('')
        setInfoMsg(res.message || `Verification code sent via SMS to +91 ${cleanPhone}.`)
      } else {
        setError(res.message || 'Unable to send OTP. Please check mobile number.')
      }
    } catch {
      setError('Connection error while sending OTP. Please try again.')
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const cleanPhone = normalizeIndianPhone(phone)

    if (!isValidIndianPhone(cleanPhone)) {
      setError('Please provide a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.')
      return
    }

    if (!isOtpSent) {
      await handleSendOtp()
      return
    }

    const cleanOtp = otp.replace(/\D/g, '').trim()
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit OTP sent to your phone.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await verifyOtpAndRegister({
        name: name.trim(),
        email: email.trim(),
        phone: cleanPhone,
        otp: cleanOtp,
        challengeToken: challengeToken || undefined,
      })

      if (res.success) {
        navigate('/account')
      } else {
        setError(res.message || 'Registration failed. Please verify the OTP.')
      }
    } catch {
      setError('Registration service currently unavailable. Please retry.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen py-16 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white/5 backdrop-blur-md p-8 sm:p-10 rounded-2xl border border-white/10 shadow-2xl space-y-6 text-white">
          <div className="text-center">
            <span className="font-serif text-2xl tracking-widest uppercase text-white">
              Your Framies
            </span>
            <h1 className="text-lg font-semibold text-white mt-2">Create an Account</h1>
            <p className="text-xs text-neutral-400 mt-1">
              Every customer profile is verified via Indian Mobile OTP for secure order tracking.
            </p>
          </div>

          {error && <div className="p-3 bg-red-500/10 text-red-300 text-xs rounded-xl border border-red-500/30">{error}</div>}
          {infoMsg && <div className="p-3 bg-emerald-500/10 text-emerald-300 text-xs rounded-xl border border-emerald-500/30">{infoMsg}</div>}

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
                  className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-xs focus:ring-1 focus:ring-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="shaurya@example.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-xs focus:ring-1 focus:ring-white outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-neutral-300">
                  10-Digit Mobile Number (Mandatory OTP Verification)
                </label>
                {isOtpSent && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOtpSent(false)
                      setOtp('')
                    }}
                    className="text-[11px] text-neutral-400 hover:text-white underline"
                  >
                    Change
                  </button>
                )}
              </div>
              <div className="relative flex">
                <span className="inline-flex items-center px-3 text-xs font-medium text-neutral-300 bg-white/10 border border-r-0 border-white/20 rounded-l-xl">
                  +91 🇮🇳
                </span>
                <input
                  type="tel"
                  required
                  disabled={isOtpSent}
                  value={phone}
                  onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                  placeholder="9876543210"
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/20 rounded-r-xl text-white placeholder:text-neutral-500 text-xs focus:ring-1 focus:ring-white outline-none font-mono disabled:opacity-50"
                />
              </div>
            </div>

            {/* OTP Input Field */}
            {isOtpSent ? (
              <div className="p-3 bg-white/5 border border-white/10 rounded-xl space-y-3">
                <label className="block text-xs font-semibold text-neutral-200">
                  Enter 6-Digit SMS Verification Code Received on Mobile
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-xs focus:ring-1 focus:ring-white outline-none font-mono tracking-widest text-center text-sm font-bold"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-neutral-400">
                  {resendTimer > 0 ? (
                    <span>Resend OTP in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="text-white font-medium hover:underline flex items-center gap-1"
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
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSendingOtp || isSubmitting}
              className="w-full py-3 bg-white hover:bg-neutral-200 disabled:bg-white/20 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
            >
              {isSendingOtp ? (
                <span>Sending Verification OTP...</span>
              ) : isSubmitting ? (
                <span>Verifying &amp; Creating Account...</span>
              ) : isOtpSent ? (
                <>
                  <span>Verify OTP &amp; Register</span>
                  <ShieldCheck className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Verify Mobile &amp; Register</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-2">
            <p className="text-xs text-neutral-400">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-white underline hover:text-neutral-200">
                Sign in with OTP
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}