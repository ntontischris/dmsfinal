import { SiteImg } from "../site-img";
import { ArrowIcon } from "./arrow";
import { CONTACT_LINK, SECTION_LINKS } from "./nav-links";

export function SiteHeader() {
  return (
    <>
      <a className="skip" href="#main">
        Μετάβαση στο περιεχόμενο
      </a>
      <header className="site-header">
        <div className="wrap nav">
          <a className="logo" href="#top" aria-label="Devre Media, αρχική">
            <SiteImg src="/site/logo-horizontal.svg" alt="Devre Media" width={150} height={53} />
          </a>
          <span className="h34-tc" aria-hidden="true">
            <span className="r">REC</span>
            <span data-tc="">00:00:00:00</span>
          </span>
          <nav aria-label="Κύριο μενού">
            <ul>
              {SECTION_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <a className="btn btn-cta btn-sm" href="#contact">
            Ας μιλήσουμε <ArrowIcon />
          </a>
          <button className="menu-btn" type="button" aria-label="Μενού" aria-expanded="false" aria-controls="mnav">
            <i />
          </button>
        </div>
        <span className="h34-prog" aria-hidden="true">
          <i />
        </span>
      </header>
      <nav className="mobile-nav" id="mnav" aria-label="Μενού κινητού">
        {[...SECTION_LINKS, CONTACT_LINK].map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>
    </>
  );
}
