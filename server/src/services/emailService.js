import { env } from '../config/env.js';

export function isEmailEnabled() {
  if (process.env.NODE_ENV === 'test') return false;
  return Boolean(env.brevoApiKey && env.mailFrom);
}

export async function sendTransactionalEmail({ toEmail, toName, subject, htmlContent }) {
  if (!isEmailEnabled() || !toEmail) {
    return { skipped: true, reason: 'Brevo API key or recipient missing' };
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.brevoApiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          email: env.mailFrom,
          name: env.mailFromName,
        },
        to: [{ email: toEmail, name: toName || toEmail }],
        subject,
        htmlContent,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn('[Brevo Email Warning]:', res.status, errText);
      return { sent: false, status: res.status };
    }

    const data = await res.json();
    return { sent: true, messageId: data.messageId };
  } catch (err) {
    console.warn('[Brevo Email Error]:', err.message);
    return { sent: false, error: err.message };
  }
}
