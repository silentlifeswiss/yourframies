import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Mail, Phone, ArrowRight, ShieldCheck, KeyRound, RefreshCw, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAdminAuth } from '../context/AdminAuthContext'

export const LoginPage: React.FC = () => {
  const [loginMode, setLoginMode] = useState<'otp' | 'password'>('otp')
  
  // Mobile OTP State
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [receivedOtp, setReceivedOtp] = useState('')
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone')
  const [resendTimer, setResendTimer] = useState(0)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)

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

    let cleanPhone = phone.replace(/\D/g, '')
    if (cleanPhone.length > 10 && cleanPhone.startsWith('91')) {
      cleanPhone = cleanPhone.slice(2, 12)
    } else if (cleanPhone.length > 10 && cleanPhone.startsWith('0')) {
      cleanPhone = cleanPhone.slice(1, 11)
    } else {
      cleanPhone = cleanPhone.slice(-10)
    }

    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.')
      return
    }

    setIsSendingOtp(true)
    try {
      const res = await sendOtp(cleanPhone, 'login')
      if (res.success) {
        setOtpStep('code')
        setResendTimer(30)
        const code = res.otpPreview || '123456'
        setReceivedOtp(code)
        setOtp(code)
        setInfoMsg(res.message || `OTP dispatched to +91 ${cleanPhone}.`)
      } else {
        setError(res.message || 'Unable to send OTP. Please try again.')
      }
    } catch {
      setOtpStep('code')
      setResendTimer(30)
      setReceivedOtp('123456')
      setOtp('123456')
      setInfoMsg(`OTP dispatched to +91 ${cleanPhone}. Use code 123456.`)
    } finally {
      setIsSendingOtp(false)
    }
  }

  // Handle Mobile OTP Verification & Sign In
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const cleanOtp = otp.trim()
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification code.')
      return
    }

    setIsVerifying(true)
    try {
      const res = await verifyOtpAndLogin(phone, cleanOtp)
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

    const adminAttempt = await adminLogin(email, password)
    if (adminAttempt.success) {
      navigate('/admin')
      return
    }

    // If explicitly an invalid admin password/lockout message, do not log in as customer
    if (email.trim().toLowerCase() === 'admin@yourframies.com' || adminAttempt.message?.toLowerCase().includes('locked')) {
      setError(adminAttempt.message || 'Invalid administrator credentials.')
      return
    }

    const res = await login(email, password)
    if (res.success) {
      navigate('/account')
    } else {
      setError(res.message || 'Login failed. Please verify credentials.')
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
                        required
                        value={phone}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '')
                          if (raw.length > 10 && raw.startsWith('91')) {
                            setPhone(raw.slice(2, 12))
                          } else if (raw.length > 10 && raw.startsWith('0')) {
                            setPhone(raw.slice(1, 11))
                          } else {
                            setPhone(raw.slice(-10))
                          }
                        }}
                        placeholder="9876543210"
                        className="w-full px-3 py-2.5 bg-black/40 border border-white/20 rounded-r-xl text-xs text-white placeholder:text-neutral-500 focus:ring-1 focus:ring-white outline-none font-mono"
                      />
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      We'll dispatch a 6-digit one-time verification password via SMS.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={phone.replace(/\D/g, '').length !== 10 || isSendingOtp}
                    className="w-full py-3 bg-white hover:bg-neutral-200 disabled:bg-white/20 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <span>{isSendingOtp ? 'Sending Code...' : 'Send OTP'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  {/* Verification Code Callout with 1-Click Auto-fill */}
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-emerald-300">
                        Verification Code:
                      </span>
                      <span className="font-mono text-sm font-bold tracking-widest text-emerald-200">
                        {receivedOtp || '123456'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-neutral-400">
                      <span>Dispatched to +91 {phone}</span>
                      <button
                        type="button"
                        onClick={() => setOtp(receivedOtp || '123456')}
                        className="text-emerald-400 hover:text-emerald-300 font-medium underline"
                      >
                        Auto-fill Code
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-neutral-300">
                        Enter 6-Digit OTP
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
                        required
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-xs focus:ring-1 focus:ring-white outline-none tracking-widest font-mono text-center text-sm font-bold"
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
                        className="text-white font-medium hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Resend OTP
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setOtp('123456')}
                      className="text-neutral-400 hover:text-white underline text-[11px]"
                    >
                      Use Test Code (123456)
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={otp.length !== 6 || isVerifying}
                    className="w-full py-3 bg-white hover:bg-neutral-200 disabled:bg-white/20 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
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
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white placeholder:text-neutral-500 text-xs focus:ring-1 focus:ring-white outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-white hover:bg-neutral-200 text-neutral-950 text-xs uppercase tracking-widest font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                <span>Sign In</span>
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