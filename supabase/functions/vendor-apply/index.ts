import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Vendor Application API - public application submission only.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  try {
    // POST - Submit vendor application
    if (req.method === 'POST') {
      const body = await req.json()
      const {
        organisationName,
        contactName,
        email,
        phone,
        categoryFocus,
        city,
        message,
      } = body

      // Validation
      if (!organisationName || !contactName || !email) {
        return new Response(JSON.stringify({ 
          error: 'Organisation name, contact name, and email are required' 
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      console.log('Vendor application:', { organisationName, contactName, email, categoryFocus })

      const { data, error } = await supabase
        .from('vendor_applications')
        .insert({
          organisation_name: organisationName,
          contact_name: contactName,
          email,
          phone,
          category_focus: categoryFocus,
          city,
          message,
          status: 'new',
        })
        .select()
        .single()

      if (error) {
        console.error('Vendor application error:', error)
        return new Response(JSON.stringify({ error: 'Failed to submit application' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      console.log('Vendor application saved:', data.id)

      return new Response(JSON.stringify({ success: true, id: data.id }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Vendor apply API error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
