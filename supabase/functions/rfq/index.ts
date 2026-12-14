import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// RFQ API - POST to submit, GET to list (admin/debug)
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  try {
    // GET - List RFQs (for admin/debug purposes)
    if (req.method === 'GET') {
      const url = new URL(req.url)
      const page = parseInt(url.searchParams.get('page') || '1')
      const limit = parseInt(url.searchParams.get('limit') || '20')
      const offset = (page - 1) * limit

      const { data, error, count } = await supabase
        .from('rfqs')
        .select('*, organisations(name, type, city)', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) throw error

      return new Response(JSON.stringify({ 
        success: true, 
        data, 
        pagination: { page, limit, total: count } 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // POST - Submit a new RFQ
    if (req.method === 'POST') {
      const body = await req.json()
      const {
        organisationName,
        organisationType,
        city,
        contactName,
        contactEmail,
        contactPhone,
        category,
        title,
        description,
        budgetRange,
      } = body

      // Validation
      if (!contactName || !contactEmail || !title) {
        return new Response(JSON.stringify({ error: 'Contact name, email, and title are required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      console.log('RFQ submission:', { organisationName, category, title })

      // Find or create organisation
      let organisationId = null
      if (organisationName) {
        // Try to find existing org
        const { data: existingOrg } = await supabase
          .from('organisations')
          .select('id')
          .eq('name', organisationName)
          .eq('city', city || '')
          .maybeSingle()

        if (existingOrg) {
          organisationId = existingOrg.id
        } else {
          // Create new organisation
          const { data: newOrg, error: orgError } = await supabase
            .from('organisations')
            .insert({
              name: organisationName,
              type: mapOrgType(organisationType),
              city: city || null,
            })
            .select()
            .single()

          if (orgError) {
            console.error('Error creating organisation:', orgError)
          } else {
            organisationId = newOrg.id
          }
        }
      }

      // Create RFQ
      const { data: rfq, error: rfqError } = await supabase
        .from('rfqs')
        .insert({
          organisation_id: organisationId,
          contact_name: contactName,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          category,
          title,
          description,
          budget_range: budgetRange,
          status: 'submitted',
        })
        .select()
        .single()

      if (rfqError) {
        console.error('RFQ creation error:', rfqError)
        return new Response(JSON.stringify({ error: 'Failed to submit RFQ' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      console.log('RFQ created:', rfq.id)

      return new Response(JSON.stringify({ success: true, rfqId: rfq.id }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('RFQ API error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

// Map frontend org type to database enum
function mapOrgType(type: string): string {
  const mapping: Record<string, string> = {
    'Hospital': 'hospital',
    'College/University': 'college',
    'Corporate': 'corporate',
    'Builder/Developer': 'builder',
    'Vendor/Manufacturer': 'vendor',
    'Vendor/Trader': 'vendor',
    'Vendor/Contractor': 'vendor',
    'Other': 'other',
  }
  return mapping[type] || 'other'
}
