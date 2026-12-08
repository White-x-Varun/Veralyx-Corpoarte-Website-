import env from '../config/env.js';
import { logError, logInfo } from '../utils/logger.js';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export async function sendEnquiryAcknowledgement({ email, name }) {
  if (!env.resendApiKey || !env.contactEmailFrom) {
    logInfo('Contact acknowledgement email skipped because the email provider is not configured.');
    return false;
  }

  const safeName = escapeHtml(name);
  const replyTo = env.contactEmailReplyTo ? { reply_to: env.contactEmailReplyTo } : {};
  const abortController = new globalThis.AbortController();
  const timeout = setTimeout(() => abortController.abort(), 8000);

  try {
    const response = await globalThis.fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.contactEmailFrom,
        to: [email],
        subject: 'Thanks for contacting Veralyx',
        text: `Hello ${name},\n\nThanks for contacting Veralyx. Our team has received your enquiry and will contact you soon.\n\nRegards,\nVeralyx Team`,
        html: `<p>Hello ${safeName},</p><p>Thanks for contacting Veralyx. Our team has received your enquiry and will contact you soon.</p><p>Regards,<br />Veralyx Team</p>`,
        ...replyTo,
      }),
      signal: abortController.signal,
    });

    if (!response.ok) {
      logError('Contact acknowledgement email provider rejected the request.', { status: response.status });
      return false;
    }

    logInfo('Contact acknowledgement email sent.');
    return true;
  } catch (error) {
    logError('Contact acknowledgement email could not be sent.', {
      reason: error?.name === 'AbortError' ? 'timeout' : 'provider request failed',
    });
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
