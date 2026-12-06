exports.handler = async (event) => {
  const headers = { 'Content-Type': 'application/json' };
  if(event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok:false, error:'Method Not Allowed' }) };
  }

  let body;
  try { body = JSON.parse(event.body || '{}'); }
  catch (err) { return { statusCode: 400, headers, body: JSON.stringify({ ok:false, error:'Invalid JSON' }) }; }

  const reference = 'NOV-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-4);
  
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const RESEND_KEY   = process.env.RESEND_API_KEY; 
  const TO_EMAIL     = process.env.NOTIFY_EMAIL || "novamobiles10@gmail.com";

  if(!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error:'Supabase keys missing in Netlify' }) };
  }

  const record = { 
    reference, 
    product_id: body.product_id ? Number(body.product_id) : null, 
    product_name: body.product_name || null,
    customer_name: body.customer_name, 
    whatsapp: body.whatsapp, 
    city: body.city,
    pta_preference: body.pta_preference || null, 
    budget_range: body.budget_range || null, 
    message: body.message || null, 
    status: 'New'
  };

  // 1. Save to Supabase
  try{
    const res = await fetch(`${SUPABASE_URL}/rest/v1/inquiries`, {
      method: 'POST', 
      headers: { 
        'apikey': SERVICE_KEY, 
        'Authorization': `Bearer ${SERVICE_KEY}`, 
        'Content-Type': 'application/json', 
        'Prefer': 'return=minimal' 
      },
      body: JSON.stringify(record)
    });
    if(!res.ok) {
       const txt = await res.text();
       console.error("Supabase Error:", txt);
       return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error:'Database Error' }) };
    }
  } catch(err){ 
    return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error:'DB Fetch Error' }) }; 
  }

  // 2. Send Email via Resend
  if (RESEND_KEY && TO_EMAIL) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Nova Mobiles <onboarding@resend.dev>',
          to: [TO_EMAIL],
          subject: `New Lead: ${record.product_name || 'General Inquiry'}`,
          html: `
            <h2>New Inquiry - Nova Mobiles</h2>
            <p><strong>Ref:</strong> ${record.reference}</p>
            <p><strong>Name:</strong> ${record.customer_name}</p>
            <p><strong>WhatsApp:</strong> ${record.whatsapp}</p>
            <p><strong>City:</strong> ${record.city}</p>
            <p><strong>Product:</strong> ${record.product_name}</p>
          `
        })
      });
    } catch(err){ console.log('Email err:', err.message); }
  }

  return { statusCode: 200, headers, body: JSON.stringify({ ok:true, reference }) };
};
