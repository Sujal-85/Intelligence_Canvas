// lib/mailer.ts
// Minimal email utility. Uses Resend HTTP API if RESEND_API_KEY is set.
// Falls back to console logging so the app still works in dev without an email provider.

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  from?: string; // default fallback
}

export async function sendEmail({ to, subject, html, from }: SendEmailOptions): Promise<{ success: boolean; error?: string }>{
  try {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    const FROM = from || process.env.MAIL_FROM || 'noreply@arteo.local';

    if (!RESEND_API_KEY) {
      // Fallback: log to console in development
      console.log('[MAIL:FALLBACK] To:', to);
      console.log('[MAIL:FALLBACK] Subject:', subject);
      console.log('[MAIL:FALLBACK] HTML:', html);
      return { success: true };
    }

    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM,
        to: [to],
        subject,
        html,
      }),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      return { success: false, error: text || 'Failed to send email' };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unexpected error sending email' };
  }
}

export function buildInvitationEmail(inviteeEmail: string, inviterName: string, projectTitle: string, acceptUrl: string, declineUrl: string) {
  return {
    to: inviteeEmail,
    subject: `You are invited to collaborate on "${projectTitle}"`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 16px;">
        <h2>Project Invitation</h2>
        <p><strong>${inviterName}</strong> invited you to collaborate on the project <strong>${projectTitle}</strong>.</p>
        <p>
          <a href="${acceptUrl}" style="display:inline-block;padding:10px 16px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Accept Invitation</a>
          &nbsp;
          <a href="${declineUrl}" style="display:inline-block;padding:10px 16px;background:#6b7280;color:#fff;text-decoration:none;border-radius:6px;">Decline</a>
        </p>
        <p>If the buttons don't work, copy and paste these links into your browser:</p>
        <p>Accept: ${acceptUrl}</p>
        <p>Decline: ${declineUrl}</p>
      </div>
    `,
  };
}
