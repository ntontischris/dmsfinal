import { SiteImg } from "../site-img";
import { ArrowIcon } from "./arrow";
import { SOCIAL_LINKS, STUDIO } from "./nav-links";

const SERVICES = [
  "Short Form (Reels/TikTok/YouTube Shorts)",
  "Corporate Videos",
  "Podcast Production",
  "Event Coverage",
  "Creative Direction & Strategy",
  "Sketch Writing",
];

// Η φόρμα αποστέλλεται στο ticket Rβ (#295).
function ContactForm() {
  return (
    <form className="form rv" data-cue="" method="post" aria-label="Φόρμα επικοινωνίας">
      <div className="row">
        <label>
          Όνομα
          <input name="name" autoComplete="name" placeholder="Πώς σας λένε;" required />
        </label>
        <label>
          Εταιρεία
          <input name="company" autoComplete="organization" placeholder="Επωνυμία" />
        </label>
      </div>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" placeholder="you@company.gr" required />
      </label>
      <fieldset style={{ border: 0, display: "grid", gap: 10 }}>
        <legend style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Τι θέλετε να φτιάξουμε;</legend>
        <div className="chips">
          {SERVICES.map((service) => (
            <label key={service}>
              <input type="checkbox" name="service" value={service} />
              <span lang="en">{service}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Πείτε μας λίγα λόγια
        <textarea name="msg" placeholder="Ποιοι είστε, τι θέλετε να πείτε, σε ποιον;" />
      </label>
      <div className="foot">
        <small>
          Ή γράψτε μας στο{" "}
          <a href={`mailto:${STUDIO.email}`} style={{ borderBottom: "1.5px solid var(--peri)" }}>
            {STUDIO.email}
          </a>
        </small>
        <button className="btn btn-cta" type="submit">
          Ας μιλήσουμε <ArrowIcon />
        </button>
      </div>
    </form>
  );
}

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
