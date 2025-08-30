import express from 'express'
import { createClient } from '@supabase/supabase-js'

const router = express.Router()

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'your-service-key'
const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Stripe webhook endpoint
router.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  const sig = req.headers['stripe-signature']
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  let event
  try {
    // In production, verify the webhook signature
    if (webhookSecret) {
      const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY)
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret)
    } else {
      // For development, just parse the body
      event = JSON.parse(req.body.toString())
    }
  } catch (err) {
    console.log(`Webhook signature verification failed:`, err.message)
    return res.status(400).send(`Webhook Error: ${err.message}`)
  }

  console.log('Received Stripe webhook:', event.type)

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSuccess(event.data.object)
        break
      
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionChange(event.data.object)
        break
      
      case 'customer.subscription.deleted':
        await handleSubscriptionCanceled(event.data.object)
        break
      
      default:
        console.log(`Unhandled event type: ${event.type}`)
    }
  } catch (error) {
    console.error('Error processing webhook:', error)
    return res.status(500).send('Webhook processing failed')
  }

  res.json({ received: true })
})

async function handlePaymentSuccess(paymentIntent) {
  console.log('Processing payment success:', paymentIntent.id)
  
  // Get customer email from payment intent
  let customerEmail = paymentIntent.receipt_email
  
  // If no email in payment intent, try to get from customer
  if (!customerEmail && paymentIntent.customer) {
    try {
      const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY)
      const customer = await stripe.customers.retrieve(paymentIntent.customer)
      customerEmail = customer.email
    } catch (error) {
      console.error('Error fetching customer:', error)
    }
  }
  
  if (!customerEmail) {
    console.error('No customer email found for payment:', paymentIntent.id)
    return
  }
  
  // Map payment amounts to hours
  const hoursMap = {
    999: 1,     // $9.99 = 1 hour
    2999: 5,    // $29.99 = 5 hours  
    4999: 10,   // $49.99 = 10 hours
    9999: 25,   // $99.99 = 25 hours
    19999: 60,  // $199.99 = 60 hours
    49999: 200  // $499.99 = 200 hours
  }
  
  const hours = hoursMap[paymentIntent.amount] || Math.floor(paymentIntent.amount / 1000) // Fallback: $10 = 1 hour
  
  console.log(`Processing payment: ${customerEmail}, Amount: $${paymentIntent.amount/100}, Hours: ${hours}`)
  
  // Call Supabase function to handle payment
  const { data, error } = await supabase.rpc('handle_stripe_payment_success', {
    p_stripe_customer_email: customerEmail,
    p_stripe_payment_intent_id: paymentIntent.id,
    p_amount: paymentIntent.amount,
    p_currency: paymentIntent.currency,
    p_hours_purchased: hours,
    p_metadata: paymentIntent.metadata || {}
  })
  
  if (error) {
    console.error('Error processing payment in Supabase:', error)
    throw error
  }
  
  console.log('Payment processed successfully:', data)
}

async function handleSubscriptionChange(subscription) {
  console.log('Processing subscription change:', subscription.id)
  
  try {
    const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY)
    const customer = await stripe.customers.retrieve(subscription.customer)
    
    if (!customer.email) {
      console.error('No email found for subscription customer:', subscription.customer)
      return
    }
    
    // Map subscription plans to monthly hours
    const subscriptionHours = {
      'price_basic': 10,      // Basic plan: 10 hours/month
      'price_pro': 50,        // Pro plan: 50 hours/month  
      'price_enterprise': 200 // Enterprise: 200 hours/month
    }
    
    const monthlyHours = subscription.items.data.reduce((total, item) => {
      return total + (subscriptionHours[item.price.id] || 0) * item.quantity
    }, 0)
    
    if (monthlyHours > 0) {
      // Add monthly hours to user account
      const { error } = await supabase.rpc('handle_stripe_payment_success', {
        p_stripe_customer_email: customer.email,
        p_stripe_payment_intent_id: `sub_${subscription.id}`,
        p_amount: subscription.items.data[0]?.price?.unit_amount || 0,
        p_currency: subscription.currency,
        p_hours_purchased: monthlyHours,
        p_metadata: {
          subscription_id: subscription.id,
          type: 'subscription',
          period_start: subscription.current_period_start,
          period_end: subscription.current_period_end
        }
      })
      
      if (error) {
        console.error('Error processing subscription in Supabase:', error)
        throw error
      }
    }
  } catch (error) {
    console.error('Error processing subscription:', error)
    throw error
  }
}

async function handleSubscriptionCanceled(subscription) {
  console.log('Processing subscription cancellation:', subscription.id)
  
  try {
    const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY)
    const customer = await stripe.customers.retrieve(subscription.customer)
    
    if (customer.email) {
      // Update user status to inactive
      const { error } = await supabase
        .from('users')
        .update({ 
          subscription_status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('email', customer.email)
      
      if (error) {
        console.error('Error updating subscription status:', error)
        throw error
      }
    }
  } catch (error) {
    console.error('Error processing subscription cancellation:', error)
    throw error
  }
}

// Create checkout session endpoint
router.post('/create-checkout-session', express.json(), async (req, res) => {
  try {
    const {
      hours,
      includesQR,
      includesBranding,
      includesRecording,
      totalPrice,
      pricePerHour,
      successUrl,
      cancelUrl,
      customerEmail
    } = req.body

    // Validate required fields
    if (!hours || !totalPrice || !successUrl || !cancelUrl) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // In production, create actual Stripe checkout session
    if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== 'sk_test_...') {
      const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY)
      
      // Build line items
      const lineItems = [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `Kaption.live Translation Service - ${hours} hour${hours > 1 ? 's' : ''}`,
            description: `Live translation service with ${includesQR ? 'QR access, ' : ''}${includesBranding ? 'custom branding, ' : ''}${includesRecording ? 'recording & transcription' : ''}`.replace(/,\s*$/, ''),
          },
          unit_amount: Math.round(totalPrice * 100), // Convert to cents
        },
        quantity: 1,
      }]

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        success_url: successUrl,
        cancel_url: cancelUrl,
        customer_email: customerEmail,
        metadata: {
          hours: hours.toString(),
          includesQR: includesQR.toString(),
          includesBranding: includesBranding.toString(),
          includesRecording: includesRecording.toString(),
          pricePerHour: pricePerHour.toString()
        }
      })

      res.json({ url: session.url, sessionId: session.id })
    } else {
      // Development mode - return mock session
      res.json({
        url: `${successUrl}&mock=true`,
        sessionId: `cs_mock_${Date.now()}`,
        mock: true
      })
    }
  } catch (error) {
    console.error('Error creating checkout session:', error)
    res.status(500).json({ error: 'Failed to create checkout session' })
  }
})

// Verify Stripe session endpoint
router.get('/verify-session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params
    
    if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== 'sk_test_...') {
      const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY)
      
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['customer']
      })
      
      if (session.payment_status === 'paid') {
        res.json({
          customer_email: session.customer_details?.email || session.customer?.email,
          amount_total: session.amount_total,
          metadata: session.metadata,
          payment_status: session.payment_status
        })
      } else {
        res.status(400).json({ error: 'Payment not completed' })
      }
    } else {
      // Development mode - return mock data
      res.json({
        customer_email: 'test@example.com',
        amount_total: 15600, // $156.00 in cents
        metadata: {
          hours: '2',
          includesQR: 'true',
          includesBranding: 'false',
          includesRecording: 'false',
          pricePerHour: '78'
        },
        payment_status: 'paid'
      })
    }
  } catch (error) {
    console.error('Error verifying session:', error)
    res.status(500).json({ error: 'Failed to verify session' })
  }
})

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Stripe webhook handler is running' })
})

export default router
