interface CheckoutSessionParams {
  hours: number
  includesQR: boolean
  includesBranding: boolean
  includesRecording: boolean
  totalPrice: number
  pricePerHour: number
}

export const STRIPE_CONFIG = {
  publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...',
  // Add other Stripe configuration as needed
}

export const createCheckoutSession = async (params: CheckoutSessionParams) => {
  try {
    // In a real implementation, this would call your backend to create a Stripe checkout session
    console.log('Creating checkout session with params:', params)
    
    // For now, we'll simulate the checkout process
    const checkoutData = {
      sessionId: `cs_${Date.now()}`,
      url: `https://checkout.stripe.com/pay/cs_${Date.now()}`,
      ...params
    }
    
    // In production, you would:
    // 1. Call your backend API to create the Stripe checkout session
    // 2. Include customer email, metadata, success/cancel URLs
    // 3. Redirect to Stripe Checkout
    
    const response = await fetch('/api/stripe/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        hours: params.hours,
        includesQR: params.includesQR,
        includesBranding: params.includesBranding,
        includesRecording: params.includesRecording,
        totalPrice: params.totalPrice,
        pricePerHour: params.pricePerHour,
        successUrl: `${window.location.origin}/admin?success=true`,
        cancelUrl: `${window.location.origin}/pricing?canceled=true`,
      })
    })
    
    if (!response.ok) {
      throw new Error('Failed to create checkout session')
    }
    
    const session = await response.json()
    
    // Redirect to Stripe Checkout
    if (session.url) {
      window.location.href = session.url
    }
    
    return { success: true, session: checkoutData }
  } catch (error) {
    console.error('Stripe checkout error:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

// Helper function to format price
export const formatPrice = (amount: number, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

// Helper function to calculate pricing
export const calculatePricing = (
  hours: number,
  includesBranding: boolean,
  includesQR: boolean,
  includesRecording: boolean
) => {
  const basePrice = 78 // USD per hour
  const brandingPrice = 35 // USD per hour
  const qrPrice = 20 // USD per hour
  const recordingPrice = 25 // USD per hour

  let pricePerHour = basePrice
  if (includesBranding) pricePerHour += brandingPrice
  if (includesQR) pricePerHour += qrPrice
  if (includesRecording) pricePerHour += recordingPrice

  const totalPrice = pricePerHour * hours

  return {
    basePrice,
    pricePerHour,
    totalPrice,
    addons: {
      branding: includesBranding ? brandingPrice * hours : 0,
      qr: includesQR ? qrPrice * hours : 0,
      recording: includesRecording ? recordingPrice * hours : 0
    }
  }
}
