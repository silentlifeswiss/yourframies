import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { AdminAuthProvider } from '../context/AdminAuthContext'
import { LoginPage } from '../pages/LoginPage'
import { RegisterPage } from '../pages/RegisterPage'
import { api } from '../services/api'

function renderWithAuth(initialRoute: string) {
  localStorage.clear()
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <AdminAuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/account" element={<div>Account Portal</div>} />
          </Routes>
        </AdminAuthProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Email verification authentication flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('LoginPage removes mobile OTP option and signs in via email verification code', async () => {
    const sendSpy = vi.spyOn(api, 'sendEmailCode').mockResolvedValue({
      success: true,
      challengeToken: 'em-tok-1',
      message: '6-digit verification code sent to buyer@example.com.',
    })
    const verifySpy = vi.spyOn(api, 'verifyEmailCode').mockResolvedValue({
      success: true,
      token: 'jwt-em-1',
      user: {
        id: 'usr-em-1',
        name: 'Buyer Test',
        email: 'buyer@example.com',
        phone: '',
        role: 'CUSTOMER',
        isPhoneVerified: false,
        createdAt: new Date().toISOString(),
      },
    })

    renderWithAuth('/login')

    expect(screen.queryByText(/Mobile OTP/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Email Code \(Instant\)/i })).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'buyer@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send Verification Code/i }))

    await waitFor(() => {
      expect(sendSpy).toHaveBeenCalledWith('buyer@example.com', 'login')
      expect(screen.getByPlaceholderText('••••••')).toBeInTheDocument()
    })

    fireEvent.change(screen.getByPlaceholderText('••••••'), {
      target: { value: '654321' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Verify & Sign In/i }))

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'buyer@example.com',
          code: '654321',
          purpose: 'login',
          challengeToken: 'em-tok-1',
        })
      )
      expect(screen.getByText('Account Portal')).toBeInTheDocument()
    })
  })

  it('RegisterPage verifies email code before creating customer account', async () => {
    const sendSpy = vi.spyOn(api, 'sendEmailCode').mockResolvedValue({
      success: true,
      challengeToken: 'em-reg-1',
      message: 'Verification code sent.',
    })
    const verifySpy = vi.spyOn(api, 'verifyEmailCode').mockResolvedValue({
      success: true,
      token: 'jwt-reg-1',
      user: {
        id: 'usr-reg-1',
        name: 'Ananya Rao',
        email: 'ananya@example.com',
        phone: '',
        role: 'CUSTOMER',
        isPhoneVerified: false,
        createdAt: new Date().toISOString(),
      },
    })

    renderWithAuth('/register')

    fireEvent.change(screen.getByPlaceholderText('Shaurya Prakash'), {
      target: { value: 'Ananya Rao' },
    })
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'ananya@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send Email Code & Register/i }))

    await waitFor(() => {
      expect(sendSpy).toHaveBeenCalledWith('ananya@example.com', 'register')
      expect(screen.getByPlaceholderText('••••••')).toBeInTheDocument()
    })

    fireEvent.change(screen.getByPlaceholderText('••••••'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Verify Code & Register/i }))

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ananya Rao',
          email: 'ananya@example.com',
          code: '123456',
          purpose: 'register',
          challengeToken: 'em-reg-1',
        })
      )
      expect(screen.getByText('Account Portal')).toBeInTheDocument()
    })
  })
})
