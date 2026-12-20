import Link from "next/link";

import { SiteImg } from "../site-img";
import { ArrowIcon } from "./arrow";
import { CONTACT_LINK, LOGIN_LINK, SECTION_LINKS } from "./nav-links";

// Η κεφαλίδα της αρχικής, και (isCase) των σελίδων έργων του h34: χωρίς timecode και μπάρα προόδου, με συνδέσμους στην αρχική.
export function SiteHeader({ isCase = false }: { isCase?: boolean }) {
  const base = isCase ? "/" : "";
  return (
    <>
      <a className="skip" href="#main">
        Μετάβαση στο περιεχόμενο
      </a>
      <header className="site-header">
        <div className="wrap nav">
          <a className="logo" href={isCase ? "/" : "#top"} aria-label="Devre Media, αρχική">
            <SiteImg src="/site/logo-horizontal.svg" alt="Devre Media" width={150} height={53} />
          </a>
          {isCase ? null : (
            <span className="h34-tc" aria-hidden="true">
              <span className="r">REC</span>
              <span data-tc="">00:00:00:00</span>
            </span>
          )}
          <nav aria-label="Κύριο μενού">
            <ul>
              {SECTION_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={base + link.href}>{link.label}</a>
                </li>
              ))}
              <li>
                <Link href={LOGIN_LINK.href}>{LOGIN_LINK.label}</Link>
              </li>
            </ul>
          </nav>
          <a className="btn btn-cta btn-sm" href={`${base}#contact`}>
            Ας μιλήσουμε <ArrowIcon />
          </a>
          <button className="menu-btn" type="button" aria-label="Μενού" aria-expanded="false" aria-controls="mnav">
            <i />
          </button>
        </div>
        {isCase ? null : (
          <span className="h34-prog" aria-hidden="true">
            <i />
          </span>
        )}
      </header>
      <nav className="mobile-nav" id="mnav" aria-label="Μενού κινητού">
        {[...SECTION_LINKS, CONTACT_LINK].map((link) => (
          <a key={link.href} href={base + link.href}>
            {link.label}
          </a>
        ))}
        <Link href={LOGIN_LINK.href}>{LOGIN_LINK.label}</Link>
      </nav>
    </>
  );
}
