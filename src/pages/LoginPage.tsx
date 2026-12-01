import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Mail, Phone, ArrowRight, ShieldCheck, KeyRound, RefreshCw, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAdminAuth } from '../context/AdminAuthContext'
import { isValidIndianPhone, normalizeIndianPhone } from '../utils/formatters'

export const LoginPage: React.FC = () => {
  const [loginMode, setLoginMode] = useState<'otp' | 'password'>('otp')
  
  // Mobile OTP State
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [challengeToken, setChallengeToken] = useState('')
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone')
  const [resendTimer, setResendTimer] = useState(0)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isPasswordSigningIn, setIsPasswordSigningIn] = useState(false)

  // Password Login State
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [error, setError] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  const { login, sendOtp, verifyOtpAndLogin } = useAuth()
  const { login: adminLogin } = useAdminAuth()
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

  // Handle Mobile OTP Dispatch
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError('')
    setInfoMsg('')

    const cleanPhone = normalizeIndianPhone(phone)

    if (!isValidIndianPhone(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.')
      return
    }

    setPhone(cleanPhone)
    setIsSendingOtp(true)
    try {
      const res = await sendOtp(cleanPhone, 'login')
      if (res.success) {
        setChallengeToken(res.challengeToken || '')
        setOtpStep('code')
        setResendTimer(30)
        setOtp('')
        setInfoMsg(res.message || `OTP sent via SMS to +91 ${cleanPhone}.`)
      } else {
        setError(res.message || 'Unable to send OTP. Please try again.')
      }
    } catch {
      setError('Connection error while sending OTP. Please try again.')
    } finally {
      setIsSendingOtp(false)
    }
  }

  // Handle Mobile OTP Verification & Sign In
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const cleanOtp = otp.replace(/\D/g, '').trim()
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification code.')
      return
    }

    setIsVerifying(true)
    try {
      const res = await verifyOtpAndLogin(phone, cleanOtp, challengeToken || undefined)
      if (res.success) {
        navigate('/account')
      } else {
        setError(res.message || 'Verification failed. Please check the OTP.')
      }
    } catch {
      setError('Verification service unavailable. Please try again.')
    } finally {
      setIsVerifying(false)
    }
  }

  // Handle Classic Password Login (verified admin credentials route cleanly to /admin)
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsPasswordSigningIn(true)
    try {
      const cleanEmail = email.trim().toLowerCase()
      if (cleanEmail.endsWith('@yourframies.com')) {
        const adminAttempt = await adminLogin(email, password)
        if (adminAttempt.success) {
          navigate('/admin')
          return
        }
        setError(adminAttempt.message || 'Invalid administrator credentials.')
        return
      }

      const res = await login(email, password)
      if (res.success) {
        navigate('/account')
      } else {
        setError(res.message || 'Login failed. Please verify credentials.')
      }
    } finally {
      setIsPasswordSigningIn(false)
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
            <h1 className="text-lg font-semibold text-white mt-2">Sign In</h1>
            <p className="text-xs text-neutral-400 mt-1">
              Access your saved addresses, custom photo frames, and active shipments.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex border-b border-white/10 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setLoginMode('otp')
                setError('')
              }}
              className={`flex-1 py-2.5 text-center transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                loginMode === 'otp'
                  ? 'border-white text-white'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Mobile OTP (Instant)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('password')
                setError('')
              }}
              className={`flex-1 py-2.5 text-center transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                loginMode === 'password'
                  ? 'border-white text-white'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Email &amp; Password</span>
            </button>
          </div>

          {error && <div className="p-3 bg-red-500/10 text-red-300 text-xs rounded-xl border border-red-500/30">{error}</div>}
          {infoMsg && <div className="p-3 bg-emerald-500/10 text-emerald-300 text-xs rounded-xl border border-emerald-500/30">{infoMsg}</div>}

          {/* 1. Mobile OTP Authentication Flow */}
          {loginMode === 'otp' && (
            <div className="space-y-4">
              {otpStep === 'phone' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      10-Digit Mobile Number
                    </label>
                    <div className="relative flex">
                      <span className="inline-flex items-center px-3 text-xs font-medium text-neutral-300 bg-white/10 border border-r-0 border-white/20 rounded-l-xl">
                        +91 🇮🇳
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                        placeholder="9876543210"
                        className="w-full px-3 py-2.5 bg-black/40 border border-white/20 rounded-r-xl text-base sm:text-xs text-white placeholder:text-neutral-500 focus:ring-1 focus:ring-amber-400 outline-none font-mono"
                      />
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      We'll dispatch a 6-digit one-time verification password via SMS.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={phone.replace(/\D/g, '').length !== 10 || isSendingOtp}
                    className="w-full py-3 bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 disabled:from-white/15 disabled:to-white/15 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-extrabold rounded-xl shadow-[0_4px_16px_rgba(251,191,36,0.28)] transition-all flex items-center justify-center gap-2"
                  >
                    <span>{isSendingOtp ? 'Sending Code...' : 'Send OTP'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-neutral-300">
                        Enter 6-Digit OTP Received via SMS
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep('phone')
                          setOtp('')
                        }}
                        className="text-[11px] text-neutral-400 hover:text-white underline"
                      >
                        Change (+91 {phone})
                      </button>
                    </div>

                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        required
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 focus:ring-1 focus:ring-amber-400 outline-none tracking-widest font-mono text-center text-base sm:text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    {resendTimer > 0 ? (
                      <span>Resend OTP in {resendTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendOtp()}
                        className="text-amber-300 font-medium hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Resend OTP
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={otp.length !== 6 || isVerifying}
                    className="w-full py-3 bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 disabled:from-white/15 disabled:to-white/15 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-extrabold rounded-xl shadow-[0_4px_16px_rgba(251,191,36,0.28)] transition-all flex items-center justify-center gap-2"
                  >
                    <span>{isVerifying ? 'Verifying...' : 'Verify & Sign In'}</span>
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          )}

          {/* 2. Password Authentication Flow */}
          {loginMode === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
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
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-base sm:text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-neutral-300">Password</label>
                  <a href="#forgot" className="text-[11px] text-neutral-400 hover:text-white">
                    Forgot?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-base sm:text-xs focus:ring-1 focus:ring-amber-400 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPasswordSigningIn}
                className="w-full py-3 bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 disabled:opacity-60 text-neutral-950 text-xs uppercase tracking-widest font-extrabold rounded-xl shadow-[0_4px_16px_rgba(251,191,36,0.28)] transition-all flex items-center justify-center gap-2"
              >
                <span>{isPasswordSigningIn ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="text-center pt-2">
            <p className="text-xs text-neutral-400">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-white underline hover:text-neutral-200">
                Create one with Mobile OTP
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}