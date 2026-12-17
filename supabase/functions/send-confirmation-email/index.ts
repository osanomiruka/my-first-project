import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    const ADMIN_EMAIL = Deno.env.get('ADMIN_EMAIL') ?? 'ossadenn@gmail.com';
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'Nexus Hub <onboarding@resend.dev>';

    if (!RESEND_API_KEY) {
      throw new Error('Missing RESEND_API_KEY secret');
    }

    const body = await req.json();
    const { type, reference, customerName, customerEmail, phone, summary, totalAmount } = body;

    const subject =
      type === 'poultry'
        ? `Order Confirmation (${reference}) - Nexus Digital & Poultry Hub`
        : `Service Request Received (${reference}) - Nexus Digital & Poultry Hub`;

    const htmlMessage = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a;">${subject}</h2>
        <p>Hello <strong>${customerName}</strong>,</p>
        <p>Thank you for choosing <strong>Nexus Digital &amp; Poultry Hub</strong>. We have received your ${type === 'poultry' ? 'poultry order' : 'cyber service request'}.</p>
        <div style="background: #f8fafc; padding: 14px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>Reference Number:</strong> ${reference}</p>
          <p style="margin: 4px 0;"><strong>Phone:</strong> ${phone}</p>
          <p style="margin: 4px 0;"><strong>Details:</strong> ${summary}</p>
          ${totalAmount ? `<p style="margin: 4px 0;"><strong>Total Amount:</strong> KSh ${totalAmount} (Payment: Pending)</p>` : ''}
        </div>
        <p style="font-size: 13px; color: #475569;">We will contact you shortly on ${phone} or via WhatsApp.</p>
      </div>
    `;

    // 1. Send notification email to Admin (you)
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [ADMIN_EMAIL],
        subject: `[New ${type === 'poultry' ? 'Order' : 'Cyber Request'}] ${reference} - ${customerName}`,
        html: htmlMessage,
      }),
    });

    // 2. Send confirmation email to Customer (if they entered an email)
    if (customerEmail) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [customerEmail],
          subject,
          html: htmlMessage,
        }),
      });
    }

    return new Response(JSON.stringify({ sent: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ sent: false, error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});