import type { CSSProperties } from "react";

import type { SiteLogo } from "@/modules/website";
import { siteMedia } from "../media";
import { SiteImg } from "../site-img";

const GREEK = /[\u0370-\u03FF\u1F00-\u1FFF]/;

// Πελάτες: η κεφαλίδα είναι σταθερή· τα λογότυπα έρχονται από τα Λογότυπα πελατών του DMS (#293).
export function Clients({ logos }: { logos: readonly SiteLogo[] }) {
  return (
    <section className="clients" aria-labelledby="clients-t">
      <div className="wrap">
        <div className="cl-head rv">
          <p className="eyebrow" lang="en" id="clients-t">
            Clients
          </p>
          <p className="cl-note">Επιχειρήσεις που μας εμπιστεύτηκαν. Σχεδόν όλες ήρθαν από σύσταση.</p>
        </div>
        <ul className="cl-names cl-logos rv" lang="en" data-cue="">
          {logos.map((logo) => (
            <li key={logo.name} lang={GREEK.test(logo.name) ? "el" : undefined}>
              {logo.image ? (
                <SiteImg
                  src={siteMedia(logo.image)}
                  alt={logo.name}
                  width={logo.width ?? undefined}
                  height={logo.height ?? undefined}
                  style={{ "--w": logo.displayWidth } as CSSProperties}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                logo.name
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
