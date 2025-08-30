import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { CheckCircle, Mail, Lock, Loader2, AlertCircle, Clock } from 'lucide-react'

export default function Onboarding() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  
  const [step, setStep] = useState<'detecting' | 'create_password' | 'success' | 'error'>('detecting')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentInfo, setPaymentInfo] = useState<{
    hours: number
    amount: number
    features: string[]
  } | null>(null)

  // Check URL parameters
  const paymentSuccess = searchParams.get('payment_success') === 'true'
  const sessionId = searchParams.get('session_id')

  useEffect(() => {
    if (!paymentSuccess) {
      navigate('/')
      return
    }

    if (user) {
      // User is already logged in, redirect to admin
      navigate('/admin?welcome=true')
      return
    }

    // Check for pending payment
    checkPendingPayment()
  }, [paymentSuccess, user, navigate])

  const checkPendingPayment = async () => {
    try {
      setLoading(true)
      
      // In a real implementation, you would call your backend to verify the Stripe session
      // and get the payment details including the customer email
      
      if (sessionId) {
        // Mock payment verification - in production, call your backend
        const response = await fetch(`/api/stripe/verify-session/${sessionId}`)
        
        if (response.ok) {
          const sessionData = await response.json()
          setEmail(sessionData.customer_email)
          setPaymentInfo({
            hours: parseInt(sessionData.metadata.hours),
            amount: sessionData.amount_total / 100,
            features: buildFeaturesList(sessionData.metadata)
          })
          setStep('create_password')
        } else {
          throw new Error('Could not verify payment session')
        }
      } else {
        // Fallback: ask user for email to check pending payments
        setStep('create_password')
      }
    } catch (error) {
      console.error('Error checking pending payment:', error)
      setError('Could not verify your payment. Please contact support.')
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  const buildFeaturesList = (metadata: any) => {
    const features = ['Live Translation']
    if (metadata.includesQR === 'true') features.push('QR Access')
    if (metadata.includesBranding === 'true') features.push('Custom Branding')
    if (metadata.includesRecording === 'true') features.push('Recording & Transcription')
    return features
  }

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Create account
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      })

      if (signUpError) throw signUpError

      if (data.user) {
        // Account created successfully
        setStep('success')
        
        // Redirect to admin after a brief delay
        setTimeout(() => {
          navigate('/admin?welcome=true&first_time=true')
        }, 2000)
      }
    } catch (error: any) {
      console.error('Error creating account:', error)
      setError(error.message || 'Failed to create account')
    } finally {
      setLoading(false)
    }
  }

  if (step === 'detecting') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Loader2 style={{ 
            width: '3rem', 
            height: '3rem', 
            color: '#4ade80',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }} />
          <h2 style={{ color: 'white', fontSize: '1.5rem', marginBottom: '0.5rem' }}>
            Verifying your payment...
          </h2>
          <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
            Please wait while we set up your account
          </p>
        </div>
      </div>
    )
  }

  if (step === 'error') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)',
        padding: '2rem'
      }}>
        <div style={{
          maxWidth: '400px',
          textAlign: 'center',
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '1rem',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '2rem'
        }}>
          <AlertCircle style={{ 
            width: '4rem', 
            height: '4rem', 
            color: '#f87171',
            margin: '0 auto 1rem'
          }} />
          <h2 style={{ 
            fontSize: '1.5rem', 
            fontWeight: 'bold', 
            color: 'white',
            marginBottom: '0.5rem'
          }}>
            Payment Verification Failed
          </h2>
          <p style={{ 
            color: 'rgba(255, 255, 255, 0.6)',
            marginBottom: '2rem'
          }}>
            {error}
          </p>
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
              border: 'none',
              borderRadius: '0.5rem',
              color: 'black',
              fontWeight: '600',
              cursor: 'pointer',
              marginRight: '1rem'
            }}
          >
            Go to Login
          </button>
          <button
            onClick={() => window.location.href = 'mailto:support@kaption.live'}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '0.5rem',
              color: 'white',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Contact Support
          </button>
        </div>
      </div>
    )
  }

  if (step === 'success') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)'
      }}>
        <div style={{
          maxWidth: '500px',
          textAlign: 'center',
          background: 'rgba(255, 255, 255, 0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: '1rem',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '2rem'
        }}>
          <CheckCircle style={{ 
            width: '4rem', 
            height: '4rem', 
            color: '#4ade80',
            margin: '0 auto 1rem'
          }} />
          <h2 style={{ 
            fontSize: '1.5rem', 
            fontWeight: 'bold', 
            color: 'white',
            marginBottom: '0.5rem'
          }}>
            Welcome to Kaption.live!
          </h2>
          <p style={{ 
            color: 'rgba(255, 255, 255, 0.6)',
            marginBottom: '2rem'
          }}>
            Your account has been created successfully. You'll be redirected to your dashboard in a moment.
          </p>
          
          {paymentInfo && (
            <div style={{
              background: 'rgba(74, 222, 128, 0.1)',
              border: '1px solid rgba(74, 222, 128, 0.3)',
              borderRadius: '0.5rem',
              padding: '1rem',
              marginBottom: '2rem'
            }}>
              <h3 style={{ color: '#4ade80', fontSize: '1rem', marginBottom: '0.5rem' }}>
                Your Purchase
              </h3>
              <div style={{ color: 'white', fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span>Hours:</span>
                  <span>{paymentInfo.hours}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span>Amount:</span>
                  <span>${paymentInfo.amount}</span>
                </div>
                <div style={{ marginTop: '0.5rem' }}>
                  <span>Features: </span>
                  <span>{paymentInfo.features.join(', ')}</span>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <Loader2 style={{ 
              width: '1rem', 
              height: '1rem', 
              animation: 'spin 1s linear infinite'
            }} />
            <span style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.875rem' }}>
              Redirecting to dashboard...
            </span>
          </div>
        </div>
      </div>
    )
  }

  // Create password step
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0a0f1c 0%, #1a2332 100%)',
      padding: '2rem'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '28rem',
        background: 'rgba(255, 255, 255, 0.05)',
        backdropFilter: 'blur(10px)',
        borderRadius: '1rem',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        padding: '2rem',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <CheckCircle style={{ 
            width: '3rem', 
            height: '3rem', 
            color: '#4ade80',
            margin: '0 auto 1rem'
          }} />
          <h1 style={{
            fontSize: '2rem',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '0.5rem'
          }}>
            Payment Successful!
          </h1>
          <p style={{
            color: 'rgba(255, 255, 255, 0.6)',
            fontSize: '0.875rem'
          }}>
            Create your password to access your Kaption.live account
          </p>
        </div>

        {/* Payment Summary */}
        {paymentInfo && (
          <div style={{
            background: 'rgba(74, 222, 128, 0.1)',
            border: '1px solid rgba(74, 222, 128, 0.3)',
            borderRadius: '0.5rem',
            padding: '1rem',
            marginBottom: '2rem'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.5rem'
            }}>
              <Clock style={{ width: '1rem', height: '1rem', color: '#4ade80' }} />
              <span style={{ color: '#4ade80', fontWeight: '600' }}>
                {paymentInfo.hours} hours purchased
              </span>
            </div>
            <div style={{ fontSize: '0.875rem', color: 'rgba(255, 255, 255, 0.8)' }}>
              Features: {paymentInfo.features.join(', ')}
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '0.5rem',
            padding: '0.75rem',
            marginBottom: '1rem',
            color: '#f87171',
            fontSize: '0.875rem'
          }}>
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleCreateAccount}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'rgba(255, 255, 255, 0.8)',
              fontSize: '0.875rem',
              marginBottom: '0.5rem'
            }}>
              <Mail style={{ width: '1rem', height: '1rem' }} />
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="your@email.com"
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '0.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: 'white',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'rgba(255, 255, 255, 0.8)',
              fontSize: '0.875rem',
              marginBottom: '0.5rem'
            }}>
              <Lock style={{ width: '1rem', height: '1rem' }} />
              Create Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              minLength={6}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '0.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: 'white',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'rgba(255, 255, 255, 0.8)',
              fontSize: '0.875rem',
              marginBottom: '0.5rem'
            }}>
              <Lock style={{ width: '1rem', height: '1rem' }} />
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="••••••••"
              minLength={6}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '0.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: 'white',
                fontSize: '0.875rem',
                outline: 'none'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '0.5rem',
              background: loading ? 'rgba(74, 222, 128, 0.5)' : 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
              color: loading ? 'rgba(0, 0, 0, 0.5)' : 'black',
              fontWeight: '600',
              fontSize: '0.875rem',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease'
            }}
          >
            {loading ? (
              <>
                <Loader2 style={{ width: '1rem', height: '1rem', animation: 'spin 1s linear infinite' }} />
                Creating Account...
              </>
            ) : (
              <>
                Create Account & Access Dashboard
              </>
            )}
          </button>
        </form>

        <div style={{
          marginTop: '1.5rem',
          textAlign: 'center',
          color: 'rgba(255, 255, 255, 0.6)',
          fontSize: '0.875rem'
        }}>
          Already have an account?
          <button
            onClick={() => navigate('/login')}
            style={{
              marginLeft: '0.5rem',
              color: '#4ade80',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '600',
              textDecoration: 'underline'
            }}
          >
            Sign In
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
