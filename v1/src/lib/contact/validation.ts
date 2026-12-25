import { z } from 'zod';

export const CONTACT_MIN_FILL_MS = 1200;
export const CONTACT_MAX_BODY_LENGTH = 10_000;
export const CONTACT_NAME_MAX = 80;
export const CONTACT_EMAIL_MAX = 254;
export const CONTACT_MESSAGE_MIN = 10;
export const CONTACT_MESSAGE_MAX = 2000;

export const contactFieldsSchema = z.object({
  name: z.string().trim().min(1, 'name').max(CONTACT_NAME_MAX, 'name'),
  email: z.string().trim().email('email').max(CONTACT_EMAIL_MAX, 'email'),
  message: z.string().trim().min(CONTACT_MESSAGE_MIN, 'message').max(CONTACT_MESSAGE_MAX, 'message'),
});

export type ContactFields = z.infer<typeof contactFieldsSchema>;
export type ContactField = keyof ContactFields;
export type ContactFieldErrors = Partial<Record<ContactField, true>>;

export type ContactValidationResult =
  { ok: true; fields: ContactFields } | { ok: false; errors: ContactFieldErrors };

export function validateContactFields(input: unknown): ContactValidationResult {
  const result = contactFieldsSchema.safeParse(input);
  if (result.success) return { ok: true, fields: result.data };

  const errors: ContactFieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (key === 'name' || key === 'email' || key === 'message') errors[key] = true;
  }
  return { ok: false, errors };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildContactEmail(fields: ContactFields, sentAt: Date = new Date()) {
  const timestamp = sentAt.toISOString();
  const subject = `Portfolio contact from ${fields.name.replace(/[\r\n]+/g, ' ').slice(0, CONTACT_NAME_MAX)}`;
  const text = [
    `Name: ${fields.name}`,
    `Email: ${fields.email}`,
    '',
    'Message:',
    fields.message,
    '',
    `Sent: ${timestamp}`,
  ].join('\n');

  const html = [
    '<h1>New portfolio contact</h1>',
    `<p><strong>Name:</strong> ${escapeHtml(fields.name)}</p>`,
    `<p><strong>Email:</strong> ${escapeHtml(fields.email)}</p>`,
    '<p><strong>Message:</strong></p>',
    `<p style="white-space:pre-wrap">${escapeHtml(fields.message)}</p>`,
    `<p><strong>Sent:</strong> ${timestamp}</p>`,
  ].join('');

  return { subject, text, html };
}
