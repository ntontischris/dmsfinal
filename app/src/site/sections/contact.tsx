import { SiteImg } from "../site-img";
import { ContactForm } from "../contact/contact-form";
import { SOCIAL_LINKS, STUDIO } from "./nav-links";

export function Contact() {
  return (
    <section className="contact" id="contact">
      <SiteImg className="pattern" src="/site/pattern-alternative-dark.svg" alt="" />
      <div className="wrap contact-grid">
        <div className="rv">
          <p className="eyebrow" lang="en">
            Let&apos;s talk
          </p>
          <h2 className="h2">Για ανθρώπους που έχουν κάτι να πουν.</h2>
          <p className="lead">Πείτε μας τι θέλετε να πείτε και σε ποιον. Τα υπόλοιπα τα βρίσκουμε μαζί.</p>
          <ul className="c-list">
            <li>
              <small>Email</small>
              <a href={`mailto:${STUDIO.email}`}>{STUDIO.email}</a>
            </li>
            <li>
              <small>Studio</small>
              <span>
                {STUDIO.street}
                <br />
                {STUDIO.city}
              </span>
            </li>
            <li>
              <small>Τηλέφωνο</small>
              <a href={STUDIO.phoneHref}>{STUDIO.phoneLabel}</a>
            </li>
            <li>
              <small>Social</small>
              <span className="soc">
                {SOCIAL_LINKS.map((link) => (
                  <a key={link.href} href={link.href}>
                    {link.label}
                  </a>
                ))}
              </span>
            </li>
          </ul>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
