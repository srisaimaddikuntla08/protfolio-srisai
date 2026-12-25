import { ContactForm } from '@/components/sections/ContactForm';
import { CopyEmail } from '@/components/sections/CopyEmail';
import { SectionBar } from '@/components/ui/SectionBar';
import type { ContactFile } from '@/lib/content/schema';

export function ContactSection({ contact }: { contact: ContactFile }) {
  return (
    <section
      id="contact"
      className="contact"
      data-field-section
      data-surface="lime"
      aria-labelledby="contact-title"
    >
      <div className="contact-ring contact-ring--pink" aria-hidden="true" />
      <div className="contact-ring contact-ring--blue" aria-hidden="true" />
      <div className="shell contact-inner">
        <SectionBar bar={contact.bar} />
        <h2 className="contact-title" id="contact-title">
          {contact.title.map((line, i) =>
            line.style === 'serif' ? (
              <em key={i} className="serif">
                {line.text}
              </em>
            ) : (
              <span key={i}>{line.text}</span>
            ),
          )}
        </h2>

        <div className="contact-layout">
          <div className="contact-direct">
            <p className="contact-direct-note">{contact.form.emailNote}</p>
            <div className="contact-row">
              <a className="contact-mail" href={`mailto:${contact.email}`} data-magnetic>
                {contact.email} <span aria-hidden="true">↗</span>
              </a>
              <CopyEmail
                email={contact.email}
                copyLabel={contact.copyLabel}
                copiedLabel={contact.copiedLabel}
              />
            </div>
            <a
              className="magnetic magnetic--ink"
              href={contact.resume.href}
              target={contact.resume.external ? '_blank' : undefined}
              rel={contact.resume.external ? 'noopener noreferrer' : undefined}
              data-magnetic
            >
              {contact.resume.label} <span aria-hidden="true">↗</span>
            </a>
          </div>

          <ContactForm email={contact.email} copy={contact.form} />
        </div>

        <div className="contact-bottom">
          <ul className="contact-links">
            {contact.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                >
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
          <a className="to-top" href="#top">
            {contact.backToTop} <span aria-hidden="true">↑</span>
          </a>
        </div>

        <p className="contact-foot">{contact.footer}</p>
      </div>
    </section>
  );
}
