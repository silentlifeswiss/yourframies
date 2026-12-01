import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { CartProvider } from '../context/CartContext'
import { OrderProvider } from '../context/OrderContext'
import { CheckoutPage } from '../pages/CheckoutPage'
import { api } from '../services/api'
import { applyInAppBrowserClass, isInstagramOrMetaBrowser } from '../utils/browserEnv'

const sampleCartItem = {
  id: 'cart-item-1',
  productId: 'porsche-911-gt3-rs-neon-night-frame',
  product: {
    id: 'prod-1',
    title: 'Porsche 911 GT3 RS A4 Frame',
    slug: 'porsche-911-gt3-rs-neon-night-frame',
    basePriceINR: 225,
    images: ['https://example.com/frame.jpg'],
    availableSizes: ['A4'],
    availableMouldings: ['Deep Black'],
    isCustomizable: false,
    isActive: true,
    stockQuantity: 10,
    categoryId: 'cat-cars',
    description: 'A4 frame',
  },
  customization: {
    photoUrl: 'https://example.com/frame.jpg',
    frameSize: 'A4',
    moulding: 'Deep Black',
    glassType: 'Acrylic Glaze',
  },
  quantity: 1,
  priceINR: 225,
}

function renderCheckout(seedCart = true) {
  localStorage.clear()
  if (seedCart) {
    localStorage.setItem('yourframies_cart', JSON.stringify([sampleCartItem]))
  }
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <AuthProvider>
        <CartProvider>
          <OrderProvider>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation/:orderNumber" element={<div>Order Confirmed Page</div>} />
            </Routes>
          </OrderProvider>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

function fillRequiredShippingFields(pincode = '560001') {
  fireEvent.change(screen.getByPlaceholderText("Recipient's Name"), { target: { value: 'Aarav Test' } })
  fireEvent.change(screen.getByPlaceholderText('9876543210 (For Courier & Updates)'), { target: { value: '9876543210' } })
  fireEvent.change(screen.getByPlaceholderText('For Order Receipt & Verification Code'), { target: { value: 'aarav@example.com' } })
  fireEvent.change(screen.getByPlaceholderText('e.g. Flat 402, Prestige Towers, 8th Main'), { target: { value: '123 MG Road' } })
  fireEvent.change(screen.getByPlaceholderText('560001'), { target: { value: pincode } })
}

describe('CheckoutPage end-to-end UI & verification', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    delete (window as any).Razorpay
  })

  it('shows empty cart screen when cart has no items', () => {
    renderCheckout(false)
    expect(screen.getByText(/Your Cart Is Empty/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Browse Gallery/i })).toBeInTheDocument()
  })

  it('computes ₹10 flat delivery fee, +₹5 COD fee, and FREESHIP without double discount', () => {
    renderCheckout(true)

    expect(screen.getByRole('button', { name: /Place Order \(₹235\)/i })).toBeInTheDocument()

    // Apply FREESHIP -> saves ₹10 delivery fee only (total ₹225, NOT ₹215)
    const promoInput = screen.getByPlaceholderText(/Discount Code/i)
    fireEvent.change(promoInput, { target: { value: 'FREESHIP' } })
    fireEvent.click(screen.getAllByRole('button', { name: /^Apply$/i })[0])

    expect(screen.getByRole('button', { name: /Place Order \(₹225\)/i })).toBeInTheDocument()

    // Select Cash on Delivery -> adds ₹5 handling fee
    fireEvent.click(screen.getByText('Cash on Delivery (COD)'))
    expect(screen.getByRole('button', { name: /Place Order \(₹230\)/i })).toBeInTheDocument()
  })

  it('displays accurate unserviceable PIN message and blocks checkout before calling payment or order APIs', async () => {
    const rzpSpy = vi.spyOn(api, 'createRazorpayOrder')
    const orderSpy = vi.spyOn(api, 'createOrder')
    const emailCodeSpy = vi.spyOn(api, 'sendEmailCode')

    renderCheckout(true)
    expect(screen.queryByRole('button', { name: /Send OTP/i })).not.toBeInTheDocument()
    fillRequiredShippingFields('999999')
    fireEvent.change(screen.getByPlaceholderText('Bengaluru'), { target: { value: 'Nowhere' } })
    fireEvent.change(screen.getByPlaceholderText('Karnataka'), { target: { value: 'Nowhere' } })

    expect(screen.getByText(/currently unserviceable for courier delivery/i)).toBeInTheDocument()
    expect(screen.queryByText(/Delivery via Shadowfax 360 available/i)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Place Order/i }))

    expect(screen.getByText(/not serviceable by our courier partners/i)).toBeInTheDocument()
    expect(rzpSpy).not.toHaveBeenCalled()
    expect(orderSpy).not.toHaveBeenCalled()
    expect(emailCodeSpy).not.toHaveBeenCalled()
  })

  it('surfaces real email verification error instead of claiming code was sent when gateway fails', async () => {
    vi.spyOn(api, 'sendEmailCode').mockResolvedValue({
      success: false,
      message: 'Unable to dispatch verification code to aarav@example.com (SMTP timeout). Please check your email address and retry.',
    })

    renderCheckout(true)
    fillRequiredShippingFields('560001')

    fireEvent.click(screen.getByRole('button', { name: /Place Order/i }))

    await waitFor(() => {
      expect(screen.getAllByText(/SMTP timeout/i).length).toBeGreaterThan(0)
    })
    expect(screen.queryByText(/Verification code sent to your email/i)).not.toBeInTheDocument()
  })

  it('blocks COD on restricted COD PIN before creating order even after email verification', async () => {
    vi.spyOn(api, 'sendEmailCode').mockResolvedValue({ success: true, challengeToken: 'tok-123', message: 'Code sent' })
    vi.spyOn(api, 'verifyEmailCode').mockResolvedValue({ success: true })
    const orderSpy = vi.spyOn(api, 'createOrder')

    renderCheckout(true)
    fillRequiredShippingFields('110006')

    // Verify email inline via Send Code -> Confirm
    fireEvent.click(screen.getByRole('button', { name: /Send Code/i }))
    await waitFor(() => expect(screen.getByPlaceholderText('6-digit code')).toBeInTheDocument())
    fireEvent.change(screen.getByPlaceholderText('6-digit code'), { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: /Confirm/i }))
    await waitFor(() => expect(screen.getByText('Verified')).toBeInTheDocument())

    // Select COD on PIN 110006 (COD restricted)
    fireEvent.click(screen.getByText('Cash on Delivery (COD)'))
    fireEvent.click(screen.getByRole('button', { name: /Place Order/i }))

    expect(screen.getByText(/Cash on Delivery is not available for this PIN code/i)).toBeInTheDocument()
    expect(orderSpy).not.toHaveBeenCalled()
  })

  it('completes inline email verification + COD checkout and navigates to confirmation', async () => {
    vi.spyOn(api, 'sendEmailCode').mockResolvedValue({ success: true, challengeToken: 'tok-abc', message: 'Code sent' })
    vi.spyOn(api, 'verifyEmailCode').mockResolvedValue({ success: true })
    const orderSpy = vi.spyOn(api, 'createOrder').mockResolvedValue({
      success: true,
      data: {
        id: 'ord-1',
        orderNumber: 'YF-2026-8888',
        status: 'CONFIRMED',
        paymentMethod: 'COD',
        paymentStatus: 'PENDING',
        subtotalINR: 225,
        discountINR: 0,
        shippingFeeINR: 10,
        codChargeINR: 5,
        totalINR: 240,
        shippingAddress: { fullName: 'Aarav Test', phone: '9876543210', pincode: '560001' },
        items: [],
      },
    })

    renderCheckout(true)
    fillRequiredShippingFields('560001')

    fireEvent.click(screen.getByRole('button', { name: /Send Code/i }))
    await waitFor(() => expect(screen.getByPlaceholderText('6-digit code')).toBeInTheDocument())

    fireEvent.change(screen.getByPlaceholderText('6-digit code'), { target: { value: '654321' } })
    fireEvent.click(screen.getByRole('button', { name: /Confirm/i }))
    await waitFor(() => expect(screen.getByText('Verified')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Cash on Delivery (COD)'))
    fireEvent.click(screen.getByRole('button', { name: /Place Order \(₹240\)/i }))

    await waitFor(() => {
      expect(orderSpy).toHaveBeenCalledTimes(1)
      expect(screen.getByText('Order Confirmed Page')).toBeInTheDocument()
    })
  })

  it('completes verified Prepaid Razorpay checkout and records verified payment order', async () => {
    vi.spyOn(api, 'sendEmailCode').mockResolvedValue({ success: true, challengeToken: 'tok-rzp', message: 'Code sent' })
    vi.spyOn(api, 'verifyEmailCode').mockResolvedValue({ success: true })
    vi.spyOn(api, 'createRazorpayOrder').mockResolvedValue({
      success: true,
      keyId: 'rzp_test_key',
      data: { id: 'order_rzp_123', amount: 23500, currency: 'INR' },
    })
    const orderSpy = vi.spyOn(api, 'createOrder').mockResolvedValue({
      success: true,
      data: {
        id: 'ord-2',
        orderNumber: 'YF-2026-9999',
        status: 'CONFIRMED',
        paymentMethod: 'PREPAID_RAZORPAY',
        paymentStatus: 'CAPTURED',
        subtotalINR: 225,
        discountINR: 0,
        shippingFeeINR: 10,
        codChargeINR: 0,
        totalINR: 235,
        shippingAddress: { fullName: 'Aarav Test', phone: '9876543210', pincode: '560001' },
        items: [],
      },
    })

    ;(window as any).Razorpay = function (opts: any) {
      return {
        on: () => {},
        open: () => {
          opts.handler({
            razorpay_order_id: 'order_rzp_123',
            razorpay_payment_id: 'pay_rzp_456',
            razorpay_signature: 'test_signature_valid',
          })
        },
      }
    }

    renderCheckout(true)
    fillRequiredShippingFields('560001')

    fireEvent.click(screen.getByRole('button', { name: /Send Code/i }))
    await waitFor(() => expect(screen.getByPlaceholderText('6-digit code')).toBeInTheDocument())
    fireEvent.change(screen.getByPlaceholderText('6-digit code'), { target: { value: '654321' } })
    fireEvent.click(screen.getByRole('button', { name: /Confirm/i }))
    await waitFor(() => expect(screen.getByText('Verified')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /Place Order \(₹235\)/i }))

    await waitFor(() => {
      expect(orderSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentMethod: 'PREPAID_RAZORPAY',
          razorpayOrderId: 'order_rzp_123',
          razorpayPaymentId: 'pay_rzp_456',
          razorpaySignature: 'test_signature_valid',
        })
      )
      expect(screen.getByText('Order Confirmed Page')).toBeInTheDocument()
    })
  })

  it('displays Please wait loading screen popup while order request is in flight', async () => {
    vi.spyOn(api, 'sendEmailCode').mockResolvedValue({ success: true, challengeToken: 'tok-wait', message: 'Code sent' })
    vi.spyOn(api, 'verifyEmailCode').mockResolvedValue({ success: true })

    let resolveOrder!: (val: any) => void
    vi.spyOn(api, 'createOrder').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveOrder = resolve
        })
    )

    renderCheckout(true)
    fillRequiredShippingFields('560001')

    fireEvent.click(screen.getByRole('button', { name: /Send Code/i }))
    await waitFor(() => expect(screen.getByPlaceholderText('6-digit code')).toBeInTheDocument())
    fireEvent.change(screen.getByPlaceholderText('6-digit code'), { target: { value: '654321' } })
    fireEvent.click(screen.getByRole('button', { name: /Confirm/i }))
    await waitFor(() => expect(screen.getByText('Verified')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Cash on Delivery (COD)'))
    fireEvent.click(screen.getByRole('button', { name: /Place Order \(₹240\)/i }))

    expect(screen.getByRole('dialog', { name: /Processing order/i })).toBeInTheDocument()
    expect(screen.getByText(/Please wait\.\.\./i)).toBeInTheDocument()

    resolveOrder({
      success: true,
      data: {
        id: 'ord-wait',
        orderNumber: 'YF-2026-7777',
        status: 'CONFIRMED',
        paymentMethod: 'COD',
        paymentStatus: 'PENDING',
        subtotalINR: 225,
        discountINR: 0,
        shippingFeeINR: 10,
        codChargeINR: 5,
        totalINR: 240,
        shippingAddress: { fullName: 'Aarav Test', phone: '9876543210', pincode: '560001' },
        items: [],
      },
    })

    await waitFor(() => expect(screen.getByText('Order Confirmed Page')).toBeInTheDocument())
  })

  it('detects Instagram in-app browser and renders guidance notice on CheckoutPage', () => {
    const origUa = navigator.userAgent
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Instagram 310.0.0.0',
      configurable: true,
    })

    try {
      expect(isInstagramOrMetaBrowser()).toBe(true)
      applyInAppBrowserClass()
      expect(document.documentElement.classList.contains('is-inapp-browser')).toBe(true)

      renderCheckout(true)
      expect(screen.getByText(/Browsing inside Instagram\?/i)).toBeInTheDocument()
    } finally {
      document.documentElement.classList.remove('is-inapp-browser')
      Object.defineProperty(navigator, 'userAgent', {
        value: origUa,
        configurable: true,
      })
    }
  })

  it('shows Sign Up / Log In popup before ordering and retains customer info on client across second visit', async () => {
    const firstRender = renderCheckout(true)

    // Popup appears before placing an order when unauthenticated
    expect(screen.getByRole('dialog', { name: /Sign up or log in before ordering/i })).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Your full name'), { target: { value: 'Riya Kapoor' } })
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'riya@example.com' } })
    fireEvent.change(screen.getByPlaceholderText('10-digit mobile number'), { target: { value: '9811122233' } })
    fireEvent.click(screen.getByRole('button', { name: /Sign Up & Save Info/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Sign up or log in before ordering/i })).not.toBeInTheDocument()
    })

    // Fill shipping address & simulate draft removal after visit/order
    fireEvent.change(screen.getByPlaceholderText('e.g. Flat 402, Prestige Towers, 8th Main'), {
      target: { value: '45B Indiranagar 100ft Rd' },
    })
    fireEvent.change(screen.getByPlaceholderText('560001'), { target: { value: '560038' } })

    firstRender.unmount()
    localStorage.removeItem('yourframies_checkout_draft')

    // Reopen page a second time (without clearing localStorage)
    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <AuthProvider>
          <CartProvider>
            <OrderProvider>
              <Routes>
                <Route path="/checkout" element={<CheckoutPage />} />
              </Routes>
            </OrderProvider>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    )

    // Signed-in user does not see auth popup again and saved profile fields are retained
    expect(screen.queryByRole('dialog', { name: /Sign up or log in before ordering/i })).not.toBeInTheDocument()
    expect(screen.getByPlaceholderText("Recipient's Name")).toHaveValue('Riya Kapoor')
    expect(screen.getByPlaceholderText('For Order Receipt & Verification Code')).toHaveValue('riya@example.com')
    expect(screen.getByPlaceholderText('9876543210 (For Courier & Updates)')).toHaveValue('9811122233')
    expect(screen.getByPlaceholderText('e.g. Flat 402, Prestige Towers, 8th Main')).toHaveValue('45B Indiranagar 100ft Rd')
    expect(screen.getByPlaceholderText('560001')).toHaveValue('560038')
  })
})
