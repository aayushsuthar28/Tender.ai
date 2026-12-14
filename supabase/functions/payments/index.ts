import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/**
 * Mock Razorpay Payment Integration
 * 
 * This is a dummy implementation for testing payment flows.
 * In production, replace with real Razorpay SDK integration:
 * - RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET would be used
 * - createMockOrder would call Razorpay.orders.create()
 * - Webhook handling would verify signatures
 */

// Generate a mock Razorpay-style order ID
function generateMockOrderId(): string {
  return `order_${crypto.randomUUID().replaceAll('-', '').slice(0, 14)}`
}

// Create a mock Razorpay order (simulates Razorpay SDK)
function createMockOrder(amount: number, currency: string) {
  return {
    id: generateMockOrderId(),
    amount: amount * 100, // Razorpay uses paise
    currency,
    status: 'created',
    created_at: Date.now(),
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  const url = new URL(req.url)

  try {
    const body = req.method === 'POST' ? await req.json() : null
    const path = body?.action || url.pathname.split('/').pop() // action is used by supabase.functions.invoke
    // Return a simulated order quote without persisting a payment or subscription.
    if (req.method === 'POST' && (path === 'payments' || path === 'create')) {
      const { planId } = body

      if (typeof planId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(planId)) {
        return new Response(JSON.stringify({ error: 'A valid planId is required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      console.log('Mock checkout requested for plan:', planId)

      // Get plan details
      const { data: plan, error: planError } = await supabase
        .from('subscription_plans')
        .select('id, price_monthly')
        .eq('id', planId)
        .single()

      if (planError || !plan) {
        return new Response(JSON.stringify({ error: 'Plan not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      // A mock checkout is deliberately non-persistent. No organisation,
      // subscription, or payment record is created from an unauthenticated call.
      const amount = plan?.price_monthly || 0
      const mockOrder = createMockOrder(amount, 'INR')

      return new Response(JSON.stringify({
        success: true,
        orderId: mockOrder.id,
        amount: mockOrder.amount,
        currency: mockOrder.currency,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // POST /payments/mock-success - Simulate success without marking any real record paid
    if (req.method === 'POST' && path === 'mock-success') {
      return new Response(JSON.stringify({
        success: true,
        status: 'simulated',
        subscriptionActivated: false,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })

    }

    // POST /payments/mock-fail - Simulate failure without changing any real record
    if (req.method === 'POST' && path === 'mock-fail') {
      return new Response(JSON.stringify({ success: true, status: 'simulated_failure' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Payments API error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
