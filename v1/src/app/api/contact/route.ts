import { NextResponse } from 'next/server';
import { getContact } from '@/lib/content/load';
import {
  buildContactEmail,
  CONTACT_MAX_BODY_LENGTH,
  CONTACT_MIN_FILL_MS,
  validateContactFields,
} from '@/lib/contact/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_BUCKETS = 500;
const buckets = new Map<string, { count: number; resetAt: number }>();

function jsonError(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status });
}

function isAllowedOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('host');
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function getClientKey(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

function isRateLimited(key: string) {
  const now = Date.now();
  if (buckets.size >= MAX_BUCKETS) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }
  if (buckets.size >= MAX_BUCKETS && !buckets.has(key)) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey !== undefined) buckets.delete(oldestKey);
  }

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (current.count >= RATE_LIMIT) return true;
  current.count += 1;
  return false;
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return jsonError(403, 'Request origin is not allowed.');

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return jsonError(415, 'Expected a JSON request.');

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > CONTACT_MAX_BODY_LENGTH) return jsonError(413, 'Request body is too large.');

  const raw = await request.text();
  if (raw.length > CONTACT_MAX_BODY_LENGTH) return jsonError(413, 'Request body is too large.');

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonError(400, 'Request body must be a JSON object.');
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return jsonError(400, 'Invalid JSON request body.');
  }

  const website = typeof payload.website === 'string' ? payload.website.trim() : '';
  if (website.length > 0) return NextResponse.json({ ok: true });

  const startedAt =
    typeof payload.startedAt === 'number' && Number.isFinite(payload.startedAt) ? payload.startedAt : 0;
  if (startedAt === 0 || Date.now() - startedAt < CONTACT_MIN_FILL_MS) {
    return jsonError(422, 'Please take a moment and submit the form again.');
  }

  if (isRateLimited(getClientKey(request))) {
    return jsonError(429, 'Too many requests. Please try again later.');
  }

  const validation = validateContactFields(payload);
  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, error: 'Please check the form fields.', fields: validation.errors },
      { status: 422 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.error('[contact] RESEND_API_KEY is not configured.');
    return jsonError(503, 'Contact form is not configured.');
  }

  const contact = getContact();
  const to = (process.env.CONTACT_TO_EMAIL?.trim() || contact.email)
    .split(',')
    .map((address) => address.trim())
    .filter(Boolean);
  const from = process.env.CONTACT_FROM_EMAIL?.trim() || 'Portfolio Contact <onboarding@resend.dev>';
  const email = buildContactEmail(validation.fields);

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: validation.fields.email,
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      console.error('[contact] Resend rejected the message:', response.status, details.slice(0, 300));
      return jsonError(502, 'Could not send the message.');
    }
  } catch (error) {
    console.error('[contact] Resend request failed:', error);
    return jsonError(502, 'Could not send the message.');
  }

  return NextResponse.json({ ok: true });
}
