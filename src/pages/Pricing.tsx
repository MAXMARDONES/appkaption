import { useState } from "react";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Slider } from "../components/ui/slider";
import { Switch } from "../components/ui/switch";
import { Check, Calculator, Users, Clock, CreditCard, ShieldCheck } from "lucide-react";
import { createCheckoutSession, STRIPE_CONFIG } from "../lib/stripe";
import { useToast } from "../components/ui/use-toast";

interface PricingProps {
  onBookCall?: () => void;
}

const Pricing = ({ onBookCall }: PricingProps) => {
  const [hours, setHours] = useState([2]);
  const [includesBranding, setIncludesBranding] = useState(false);
  const [includesQR, setIncludesQR] = useState(false);
  const [includesRecording, setIncludesRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const basePrice = 78; // USD per hour
  const brandingPrice = 35; // USD per hour (more expensive for custom branding)
  const qrPrice = 20; // USD per hour (more expensive for personal QR access)
  const recordingPrice = 25; // USD per hour for recording and transcription storage

  const calculatePricePerHour = () => {
    let total = basePrice;
    if (includesBranding) total += brandingPrice;
    if (includesQR) total += qrPrice;
    if (includesRecording) total += recordingPrice;
    return total;
  };

  const pricePerHour = calculatePricePerHour();
  const totalEventPrice = pricePerHour * hours[0];

  const handleCheckout = async () => {
    setIsProcessing(true);
    
    try {
      const result = await createCheckoutSession({
        hours: hours[0],
        includesQR,
        includesBranding,
        includesRecording,
        totalPrice: totalEventPrice,
        pricePerHour
      });

      if (result.success) {
        toast({
          title: "Redirecting to checkout...",
          description: "You'll be redirected to Stripe to complete your purchase.",
        });
        
        // In production, this would redirect to Stripe Checkout
        // For now, we'll use the booking callback as fallback
        if (onBookCall) {
          setTimeout(() => {
            onBookCall();
          }, 2000);
        }
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast({
        title: "Checkout initialization failed",
        description: "Please try again or contact support.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <section 
      id="pricing" 
      style={{
        padding: '6rem 0 8rem',
        background: 'linear-gradient(to bottom, white, #f9fafb)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Background decoration */}
      <div 
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '24rem',
          height: '24rem',
          background: '#d1fae5',
          borderRadius: '50%',
          filter: 'blur(3rem)',
          opacity: 0.2,
          transform: 'translate(50%, -50%)'
        }}
      />
      
      <div 
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 1rem',
          position: 'relative',
          zIndex: 10
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <Badge 
            style={{
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              fontWeight: '500',
              background: 'linear-gradient(to right, #d1fae5, #dcfce7)',
              color: '#065f46',
              border: 'none',
              padding: '0.5rem 1rem'
            }}
          >
            <Calculator style={{ width: '1rem', height: '1rem', marginRight: '0.5rem' }} />
            Simple, Transparent Pricing
          </Badge>
          
          <h2 
            style={{
              fontSize: 'clamp(2.5rem, 5vw, 3.75rem)',
              fontWeight: 'bold',
              color: '#111827',
              marginBottom: '1.5rem',
              lineHeight: '1.1'
            }}
          >
            Calculate Your
            <span 
              style={{
                display: 'block',
                marginTop: '0.5rem',
                background: 'linear-gradient(to right, #059669, #047857)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              Perfect Plan
            </span>
          </h2>
          
          <p 
            style={{
              fontSize: '1.25rem',
              color: '#6b7280',
              maxWidth: '48rem',
              margin: '0 auto',
              lineHeight: '1.6'
            }}
          >
            Pay only for what you use. No setup fees, no monthly commitments. 
            Start with our basic plan and add features as needed.
          </p>
        </div>

        <div style={{ maxWidth: '87.5rem', margin: '0 auto' }}>
          <div 
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '2rem',
              alignItems: 'start'
            }}
          >
            {/* Price Calculator */}
            <div 
              style={{
                gridColumn: 'span 2',
                background: 'white',
                borderRadius: '1.5rem',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)',
                padding: '2rem',
                border: '1px solid #f3f4f6'
              }}
            >
              <h3 
                style={{
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: '#111827',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Calculator style={{ width: '1.5rem', height: '1.5rem', color: '#059669' }} />
                Pricing Calculator
              </h3>

              {/* Number of Hours */}
              <div style={{ marginBottom: '2rem' }}>
                <div 
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '1rem'
                  }}
                >
                  <label 
                    style={{
                      fontSize: '1.125rem',
                      fontWeight: '500',
                      color: '#111827',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <Clock style={{ width: '1.25rem', height: '1.25rem', color: '#059669' }} />
                    Total Event Hours
                  </label>
                  <div>
                    <Badge 
                      variant="secondary" 
                      style={{
                        background: '#d1fae5',
                        color: '#065f46',
                        fontSize: '1.125rem',
                        padding: '0.5rem 1rem'
                      }}
                    >
                      {hours[0]} hour{hours[0] > 1 ? 's' : ''}
                    </Badge>
                  </div>
                </div>
                
                <div 
                  style={{
                    background: '#f9fafb',
                    borderRadius: '0.75rem',
                    padding: '1.5rem'
                  }}
                >
                  <Slider
                    value={hours}
                    onValueChange={setHours}
                    max={12}
                    min={0.5}
                    step={0.5}
                    style={{ width: '100%', marginBottom: '1rem' }}
                  />
                  <div 
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.875rem',
                      color: '#6b7280'
                    }}
                  >
                    <span>30 min</span>
                    <span 
                      style={{
                        fontWeight: '500',
                        color: '#059669',
                        fontSize: '1.125rem'
                      }}
                    >
                      {hours[0]}h selected
                    </span>
                    <span>12+ hours</span>
                  </div>
                </div>
                
                <div 
                  style={{
                    marginTop: '1rem',
                    padding: '0.75rem',
                    background: '#dbeafe',
                    borderRadius: '0.5rem',
                    border: '1px solid #bfdbfe'
                  }}
                >
                  <p style={{ fontSize: '0.875rem', color: '#1e40af' }}>
                    💡 <strong>Multiple speakers?</strong> Count total speaking time across all presentations. 
                    Each speaker gets their own session, just add up the hours.
                  </p>
                </div>
              </div>

              {/* Add-ons */}
              <div 
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '1rem',
                  marginBottom: '2rem'
                }}
              >
                <h4 
                  style={{
                    fontSize: '1.125rem',
                    fontWeight: '600',
                    color: '#111827',
                    gridColumn: '1 / -1',
                    marginBottom: '0.5rem'
                  }}
                >
                  Add-on Features
                </h4>
                
                {/* Personal QR Access */}
                <div 
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    background: '#f9fafb',
                    borderRadius: '0.75rem',
                    height: '100%'
                  }}
                >
                  <div style={{ flex: 1, marginBottom: '0.75rem' }}>
                    <div 
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '0.5rem'
                      }}
                    >
                      <h5 style={{ fontWeight: '500', color: '#111827' }}>Personal QR Access</h5>
                      <Switch
                        checked={includesQR}
                        onCheckedChange={setIncludesQR}
                      />
                    </div>
                    <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                      Generate QR codes so attendees can follow on personal devices
                    </p>
                    <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#059669' }}>+$20/hour</p>
                  </div>
                </div>

                {/* Custom Branding */}
                <div 
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    background: '#f9fafb',
                    borderRadius: '0.75rem',
                    height: '100%'
                  }}
                >
                  <div style={{ flex: 1, marginBottom: '0.75rem' }}>
                    <div 
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '0.5rem'
                      }}
                    >
                      <h5 style={{ fontWeight: '500', color: '#111827' }}>Bring Your Own Logo</h5>
                      <Switch
                        checked={includesBranding}
                        onCheckedChange={setIncludesBranding}
                      />
                    </div>
                    <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                      Add your logo and brand colors to captions
                    </p>
                    <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#059669' }}>+$35/hour</p>
                  </div>
                </div>

                {/* Recording and Storage */}
                <div 
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    background: '#f9fafb',
                    borderRadius: '0.75rem',
                    height: '100%'
                  }}
                >
                  <div style={{ flex: 1, marginBottom: '0.75rem' }}>
                    <div 
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '0.5rem'
                      }}
                    >
                      <h5 style={{ fontWeight: '500', color: '#111827' }}>Record & Store Transcriptions</h5>
                      <Switch
                        checked={includesRecording}
                        onCheckedChange={setIncludesRecording}
                      />
                    </div>
                    <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                      Full event transcription saved for later access and sharing
                    </p>
                    <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#059669' }}>+$25/hour</p>
                  </div>
                </div>
              </div>

              {/* Price Summary */}
              <div 
                style={{
                  background: 'linear-gradient(to right, #d1fae5, #dcfce7)',
                  borderRadius: '1rem',
                  padding: '1.5rem',
                  border: '1px solid #a7f3d0'
                }}
              >
                <div 
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '1rem'
                  }}
                >
                  <span style={{ fontSize: '1.125rem', fontWeight: '500', color: '#111827' }}>Price per hour:</span>
                  <span style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#059669' }}>${pricePerHour}</span>
                </div>
                <div 
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    color: '#6b7280'
                  }}
                >
                  <span>Total event cost ({hours[0]}h):</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: '600' }}>${totalEventPrice}</span>
                </div>
              </div>

              <Button 
                onClick={handleCheckout}
                disabled={isProcessing}
                size="lg"
                style={{
                  width: '100%',
                  marginTop: '1.5rem',
                  background: 'linear-gradient(to right, #059669, #047857)',
                  color: 'white',
                  padding: '1rem',
                  fontSize: '1.125rem',
                  fontWeight: '600'
                }}
              >
                {isProcessing ? (
                  <>
                    <div 
                      style={{
                        width: '1.25rem',
                        height: '1.25rem',
                        marginRight: '0.5rem',
                        border: '2px solid white',
                        borderTop: '2px solid transparent',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite'
                      }}
                    />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard style={{ width: '1.25rem', height: '1.25rem', marginRight: '0.5rem' }} />
                    Proceed to Checkout - ${totalEventPrice}
                  </>
                )}
              </Button>
              
              {/* Secure Payment Badge */}
              <div 
                style={{
                  marginTop: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  fontSize: '0.875rem',
                  color: '#6b7280'
                }}
              >
                <ShieldCheck style={{ width: '1rem', height: '1rem', color: '#22c55e' }} />
                <span>Secure payment powered by Stripe</span>
              </div>
            </div>

            {/* Quick Summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Basic Plan */}
              <Card 
                style={{
                  border: '2px solid #a7f3d0',
                  background: 'linear-gradient(135deg, #d1fae5, #dcfce7)'
                }}
              >
                <CardContent style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#065f46', marginBottom: '0.5rem' }}>
                    $78/hour
                  </h3>
                  <p style={{ color: '#047857', marginBottom: '1rem' }}>
                    Live captions • 100+ languages • Unlimited attendees
                  </p>
                  <div style={{ fontSize: '0.875rem', color: '#065f46' }}>
                    Add-ons: QR access (+$20/h) • Custom branding (+$35/h) • Recording (+$25/h)
                  </div>
                </CardContent>
              </Card>

              {/* Guarantee */}
              <div 
                style={{
                  background: '#111827',
                  borderRadius: '0.75rem',
                  padding: '1rem',
                  color: 'white',
                  textAlign: 'center'
                }}
              >
                <h4 
                  style={{
                    fontWeight: '600',
                    marginBottom: '0.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Clock style={{ width: '1.25rem', height: '1.25rem', color: '#4ade80' }} />
                  30-Day Money Back Guarantee
                </h4>
                <p style={{ fontSize: '0.875rem', color: '#9ca3af' }}>Full refund, no questions asked</p>
              </div>
            </div>
          </div>

          {/* Quick FAQ */}
          <div style={{ marginTop: '3rem', textAlign: 'center' }}>
            <div 
              style={{
                background: '#f9fafb',
                borderRadius: '1rem',
                padding: '1.5rem',
                maxWidth: '64rem',
                margin: '0 auto'
              }}
            >
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', marginBottom: '1rem' }}>
                Quick FAQ
              </h3>
              <div 
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '1rem',
                  fontSize: '0.875rem'
                }}
              >
                <div>
                  <span style={{ fontWeight: '600', color: '#111827' }}>Multiple speakers?</span>
                  <span style={{ color: '#6b7280' }}> Add up all speaking hours.</span>
                </div>
                <div>
                  <span style={{ fontWeight: '600', color: '#111827' }}>Setup fees?</span>
                  <span style={{ color: '#6b7280' }}> None. Pay per hour only.</span>
                </div>
                <div>
                  <span style={{ fontWeight: '600', color: '#111827' }}>Add features later?</span>
                  <span style={{ color: '#6b7280' }}> Yes, upgrade anytime.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </section>
  );
};

export default Pricing;
