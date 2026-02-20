
'use server';

import nodemailer from 'nodemailer';

/**
 * Server Action to send a real email via SMTP.
 * Accepts credentials from the client for prototyping ease.
 */
export async function sendSmtpEmail(params: {
  to: string;
  subject: string;
  body: string;
  config?: {
    host?: string;
    port?: string;
    user?: string;
    pass?: string;
  }
}) {
  const { to, subject, body, config } = params;

  // Prioritize credentials provided via UI, fall back to .env
  const host = config?.host || process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(config?.port || process.env.SMTP_PORT) || 587;
  const user = config?.user || process.env.SMTP_USER || 'amanhammza@gmail.com';
  const pass = config?.pass || process.env.SMTP_PASS;

  const isConfigured = user && pass && pass !== '';

  if (!isConfigured) {
    return { 
      success: false, 
      error: 'SMTP credentials not configured. Please enter your email and App Password in Settings.' 
    };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  try {
    await transporter.sendMail({
      from: `"NoMinder AI Core" <${user}>`,
      to,
      subject,
      text: body,
    });
    
    return { success: true };
  } catch (error: any) {
    console.error('[SMTP] Critical Dispatch Error:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to establish SMTP connection. Check your password and connection.' 
    };
  }
}
