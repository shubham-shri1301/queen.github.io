// Optional transactional email via Resend (https://resend.com). If RESEND_API_KEY is empty this is a silent no-op:
// status updates are still saved and shown on the customer's order page.
export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Queen Jewellery <onboarding@resend.dev>', to, subject, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export const emailShell = (store: string, title: string, body: string) => `
<div style="background:#FAF6EE;padding:32px 16px;font-family:Georgia,serif;color:#1C1B19">
  <div style="max-width:520px;margin:auto;background:#fff;border:1px solid #E8DFCC;padding:32px">
    <p style="letter-spacing:.3em;font-size:12px;color:#A98543;margin:0 0 16px">${store.toUpperCase()}</p>
    <h1 style="font-size:24px;font-weight:500;margin:0 0 16px">${title}</h1>
    <div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#3A3833">${body}</div>
  </div>
</div>`;
