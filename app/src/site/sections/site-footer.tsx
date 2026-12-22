import { SiteImg } from "../site-img";
import { CONTACT_LINK, SECTION_LINKS, SOCIAL_LINKS, STUDIO } from "./nav-links";

// Στην αρχική οι σύνδεσμοι είναι άγκυρες· στις σελίδες έργων δείχνουν στην αρχική (base = "/").
export function SiteFooter({ base = "" }: { base?: "" | "/" }) {
  return (
    <footer>
      <div className="wrap">
        <div className="f-grid">
          <div>
            <a className="logo" href={base || "#top"} aria-label="Devre Media, αρχική">
              <SiteImg src="/site/logo-horizontal.svg" alt="Devre Media" width={160} height={56} />
            </a>
            <p className="intro">Video production και social entertainment από την Καλαμαριά της Θεσσαλονίκης.</p>
          </div>
          <div>
            <h2 lang="en">Menu</h2>
            <ul>
              {[...SECTION_LINKS, CONTACT_LINK].map((link) => (
                <li key={link.href}>
                  <a href={base + link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 lang="en">Social</h2>
            <ul>
              {SOCIAL_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 lang="en">Studio</h2>
            <ul>
              <li>{STUDIO.street}</li>
              <li>{STUDIO.city}</li>
              <li>
                <a href={`mailto:${STUDIO.email}`}>{STUDIO.email}</a>
              </li>
            </ul>
          </div>
        </div>
        <p className="f-tag" lang="en" aria-hidden="true">
          the voice of <span>amazing people</span>
        </p>
        <div className="f-bottom">
          <span>
            © Devre Media · <a href="#">Απόρρητο</a> · <a href="#">Cookies</a>
          </span>
          <span>Καλαμαριά, Θεσσαλονίκη</span>
        </div>
      </div>
    </footer>
  );
}
