import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Mail, ArrowRight, ShieldCheck, KeyRound, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAdminAuth } from '../context/AdminAuthContext'

export const LoginPage: React.FC = () => {
  const [loginMode, setLoginMode] = useState<'email-code' | 'password'>('email-code')

  // Email Verification Code State
  const [emailForCode, setEmailForCode] = useState('')
  const [code, setCode] = useState('')
  const [challengeToken, setChallengeToken] = useState('')
  const [codeStep, setCodeStep] = useState<'email' | 'code'>('email')
  const [resendTimer, setResendTimer] = useState(0)
  const [isSendingCode, setIsSendingCode] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isPasswordSigningIn, setIsPasswordSigningIn] = useState(false)

  // Password Login State
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [error, setError] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  const { login, sendEmailCode, verifyEmailCodeAndLogin } = useAuth()
  const { login: adminLogin } = useAdminAuth()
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

  // Handle Email Verification Code Dispatch
  const handleSendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError('')
    setInfoMsg('')

    const cleanEmail = emailForCode.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    setEmailForCode(cleanEmail)
    setIsSendingCode(true)
    try {
      const res = await sendEmailCode(cleanEmail, 'login')
      if (res.success) {
        setChallengeToken(res.challengeToken || '')
        setCodeStep('code')
        setResendTimer(30)
        setCode('')
        setInfoMsg(res.message || `6-digit verification code sent to ${cleanEmail}.`)
      } else {
        setError(res.message || 'Unable to send verification code. Please try again.')
      }
    } catch {
      setError('Connection error while sending verification code. Please try again.')
    } finally {
      setIsSendingCode(false)
    }
  }

  // Handle Email Code Verification & Sign In
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const cleanCode = code.replace(/\D/g, '').trim()
    if (cleanCode.length !== 6) {
      setError('Please enter the 6-digit verification code.')
      return
    }

    setIsVerifying(true)
    try {
      const res = await verifyEmailCodeAndLogin(emailForCode, cleanCode, challengeToken || undefined)
      if (res.success) {
        navigate('/account')
      } else {
        setError(res.message || 'Verification failed. Please check the code.')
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
    <div className="min-h-screen py-12 sm:py-16 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-neutral-900/80 p-7 sm:p-10 rounded-lg border border-white/10 space-y-6 text-white">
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
                setLoginMode('email-code')
                setError('')
              }}
              className={`flex-1 py-2.5 text-center transition-colors border-b-2 flex items-center justify-center gap-1.5 ${
                loginMode === 'email-code'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email Code (Instant)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('password')
                setError('')
              }}
              className={`flex-1 py-2.5 text-center transition-colors border-b-2 flex items-center justify-center gap-1.5 ${
                loginMode === 'password'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Email &amp; Password</span>
            </button>
          </div>

          {error && <div className="p-3 bg-red-500/10 text-red-300 text-xs rounded-md border border-red-500/30">{error}</div>}
          {infoMsg && <div className="p-3 bg-emerald-500/10 text-emerald-300 text-xs rounded-md border border-emerald-500/30">{infoMsg}</div>}

          {/* 1. Email Verification Code Flow */}
          {loginMode === 'email-code' && (
            <div className="space-y-4">
              {codeStep === 'email' ? (
                <form onSubmit={handleSendCode} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
                      <input
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={emailForCode}
                        onChange={(e) => setEmailForCode(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-base sm:text-xs text-white placeholder:text-neutral-500 focus:border-amber-400 outline-none"
                      />
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      We&apos;ll send a 6-digit verification code directly to your inbox.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={!emailForCode.trim() || isSendingCode}
                    className="w-full py-3 bg-amber-400 hover:bg-amber-300 disabled:bg-white/10 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-md transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{isSendingCode ? 'Sending Code...' : 'Send Verification Code'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-1 gap-2">
                      <label className="text-xs font-semibold text-neutral-300">
                        Enter 6-Digit Email Verification Code
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setCodeStep('email')
                          setCode('')
                        }}
                        className="text-[11px] text-neutral-400 hover:text-white underline truncate max-w-[160px]"
                      >
                        Change ({emailForCode})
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
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-white placeholder:text-neutral-500 focus:border-amber-400 outline-none tracking-widest font-mono text-center text-base sm:text-sm font-bold"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    {resendTimer > 0 ? (
                      <span>Resend code in {resendTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendCode()}
                        className="text-amber-300 font-medium hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Resend Code
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={code.length !== 6 || isVerifying}
                    className="w-full py-3 bg-amber-400 hover:bg-amber-300 disabled:bg-white/10 disabled:text-neutral-500 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-md transition-colors flex items-center justify-center gap-2"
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
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-white placeholder:text-neutral-500 text-base sm:text-xs focus:border-amber-400 outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-neutral-300">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMode('email-code')
                      if (email.trim()) setEmailForCode(email.trim())
                    }}
                    className="text-[11px] text-amber-300 hover:text-amber-200 underline"
                  >
                    Use Email Code Instead
                  </button>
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
                    className="w-full pl-9 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-md text-white placeholder:text-neutral-500 text-base sm:text-xs focus:border-amber-400 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPasswordSigningIn}
                className="w-full py-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-neutral-950 text-xs uppercase tracking-widest font-bold rounded-md transition-colors flex items-center justify-center gap-2"
              >
                <span>{isPasswordSigningIn ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="text-center pt-2">
            <p className="text-xs text-neutral-400">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-white underline hover:text-neutral-200">
                Create one with Email Verification
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
