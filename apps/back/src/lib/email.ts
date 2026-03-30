/**
 * Email sending via SMTP (verification, password reset).
 * Configure SMTP_* env vars to send real emails.
 * In production, sendEmail throws if SMTP is not configured (fail-closed).
 * In development, logs to console and returns when SMTP is missing.
 */
import nodemailer from 'nodemailer';

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Builds HTML body with a primary CTA button (e.g. verify, reset password). */
export function htmlWithButton(params: {
  prelude: string;
  buttonText: string;
  url: string;
}): string {
  const { prelude, buttonText, url } = params;
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #333; max-width: 480px;">
  <p style="margin-bottom: 1.5rem;">${prelude}</p>
  <p>
    <a href="${url}" style="display: inline-block; padding: 0.75rem 1.5rem; background: #2563eb; color: #fff; text-decoration: none; border-radius: 0.5rem; font-weight: 600;">${buttonText}</a>
  </p>
  <p style="margin-top: 1.5rem; font-size: 0.875rem; color: #666;">If the button doesn't work, copy and paste this link into your browser:<br/><a href="${url}" style="color: #2563eb;">${url}</a></p>
</body>
</html>`.trim();
}

function getTransporter(): nodemailer.Transporter | null {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT ?? '587');
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASSWORD?.trim();

  if (!host || !user || !pass) return null;
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const { to, subject, text, html } = options;
  const transporter = getTransporter();

  if (transporter) {
    try {
      const from =
        process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim();
      await transporter.sendMail({
        from: from!,
        to,
        subject,
        text,
        html: html ?? text,
      });
    } catch (err) {
      console.error('[email] SMTP send failed:', err);
      throw err;
    }
    return;
  }

  // No SMTP config: fail-closed in production so delivery never silently skips
  if (process.env.NODE_ENV === 'production') {
    const err = new Error(
      '[email] SMTP not configured (SMTP_HOST / SMTP_USER / SMTP_PASSWORD). Email delivery is required in production.',
    ) as Error & { code?: string };
    err.code = 'EMAIL_NOT_CONFIGURED';
    console.error('[email]', err.message, {
      to,
      subject: subject.slice(0, 50),
    });
    throw err;
  }
}
