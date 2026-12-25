'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ContactFormCopy } from '@/lib/content/schema';
import { validateContactFields, type ContactField, type ContactFieldErrors } from '@/lib/contact/validation';

type ContactFormProps = {
  email: string;
  copy: ContactFormCopy;
};

type FormValues = {
  name: string;
  email: string;
  message: string;
};

type Status = 'idle' | 'submitting' | 'success' | 'error';

const emptyValues: FormValues = { name: '', email: '', message: '' };

export function ContactForm({ email, copy }: ContactFormProps) {
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<Status>('idle');
  const startedAtRef = useRef(0);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const focusFirstError = (errors: ContactFieldErrors) => {
    if (errors.name) nameRef.current?.focus();
    else if (errors.email) emailRef.current?.focus();
    else if (errors.message) messageRef.current?.focus();
  };

  const clearFieldError = (field: ContactField) => {
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const handleChange =
    (field: ContactField) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setValues((previous) => ({ ...previous, [field]: value }));
      clearFieldError(field);
      if (status === 'success' || status === 'error') setStatus('idle');
    };

  const handleBlur = (field: ContactField) => () => {
    const result = validateContactFields(values);
    if (!result.ok && result.errors[field]) {
      setFieldErrors((previous) => ({ ...previous, [field]: true }));
    } else {
      clearFieldError(field);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting') return;

    const result = validateContactFields(values);
    if (!result.ok) {
      setFieldErrors(result.errors);
      setStatus('idle');
      focusFirstError(result.errors);
      return;
    }

    setFieldErrors({});
    setStatus('submitting');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...result.fields,
          website: honeypotRef.current?.value ?? '',
          startedAt: startedAtRef.current,
        }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean } | null;
      if (!response.ok || data?.ok !== true) {
        setStatus('error');
        return;
      }
      setValues(emptyValues);
      setFieldErrors({});
      startedAtRef.current = Date.now();
      setStatus('success');
    } catch {
      setStatus('error');
    }
  };

  const submitting = status === 'submitting';

  return (
    <form
      className="contact-form"
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby="contact-form-title"
      aria-busy={submitting}
    >
      <h3 className="contact-form-title" id="contact-form-title">
        {copy.title}
      </h3>

      <div className="contact-honeypot" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          ref={honeypotRef}
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="contact-field">
        <label htmlFor="contact-name">{copy.nameLabel}</label>
        <input
          ref={nameRef}
          id="contact-name"
          name="name"
          type="text"
          value={values.name}
          onChange={handleChange('name')}
          onBlur={handleBlur('name')}
          placeholder={copy.namePlaceholder}
          autoComplete="name"
          maxLength={80}
          required
          disabled={submitting}
          aria-invalid={fieldErrors.name ? 'true' : undefined}
          aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
        />
        {fieldErrors.name ? (
          <p className="contact-field-error" id="contact-name-error">
            {copy.errors.name}
          </p>
        ) : null}
      </div>

      <div className="contact-field">
        <label htmlFor="contact-email">{copy.emailLabel}</label>
        <input
          ref={emailRef}
          id="contact-email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange('email')}
          onBlur={handleBlur('email')}
          placeholder={copy.emailPlaceholder}
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          required
          disabled={submitting}
          aria-invalid={fieldErrors.email ? 'true' : undefined}
          aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
        />
        {fieldErrors.email ? (
          <p className="contact-field-error" id="contact-email-error">
            {copy.errors.email}
          </p>
        ) : null}
      </div>

      <div className="contact-field">
        <label htmlFor="contact-message">{copy.messageLabel}</label>
        <textarea
          ref={messageRef}
          id="contact-message"
          name="message"
          value={values.message}
          onChange={handleChange('message')}
          onBlur={handleBlur('message')}
          placeholder={copy.messagePlaceholder}
          rows={5}
          maxLength={2000}
          required
          disabled={submitting}
          aria-invalid={fieldErrors.message ? 'true' : undefined}
          aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
        />
        {fieldErrors.message ? (
          <p className="contact-field-error" id="contact-message-error">
            {copy.errors.message}
          </p>
        ) : null}
      </div>

      <div aria-live="polite">
        {status === 'success' ? (
          <div className="contact-form-status contact-form-status--success">
            <strong>{copy.successTitle}</strong>
            <p>{copy.successBody}</p>
          </div>
        ) : null}
      </div>

      {status === 'error' ? (
        <div className="contact-form-status contact-form-status--error" role="alert">
          <p>{copy.errorMessage}</p>
          <a href={`mailto:${email}`}>
            {copy.emailFallbackLabel} <span aria-hidden="true">↗</span>
          </a>
        </div>
      ) : null}

      <div className="contact-form-actions">
        <button className="magnetic" type="submit" disabled={submitting}>
          {submitting ? copy.sendingLabel : copy.submitLabel} <span aria-hidden="true">↗</span>
        </button>
      </div>

      <p className="contact-form-note">{copy.privacyNote}</p>
    </form>
  );
}
