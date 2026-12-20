import { siteMedia } from "../media";
import { SiteImg } from "../site-img";

const STRIP = ["home/strip-2.jpg", "home/strip-1.jpg", "home/strip-3.jpg", "home/process-3.jpg", "home/strip-4.jpg"];
const TIMECODES = ["00:00", "00:30", "01:00", "01:30"];

export function Showreel() {
  return (
    <section className="showreel" id="showreel">
      <div className="wrap">
        <div className="sr-head rv">
          <div>
            <p className="eyebrow" lang="en">
              Showreel
            </p>
            <h2 className="h-en" lang="en" style={{ marginTop: 22 }}>
              Real People.
              <br />
              <span className="peri">Real Stories.</span>
            </h2>
          </div>
          <p className="lead">Πριν πατήσουμε REC, γνωρίζουμε τους ανθρώπους. Εκεί ξεκινά κάθε καλό βίντεο.</p>
        </div>
        <div className="sr-frame rv" data-cue="">
          <div className="h27-vf" aria-hidden="true">
            <i className="h27-corners" />
            <i className="h27-safe" />
            <span className="h27-vf-tc">
              <i className="h27-dot" />
              REC <span data-tc="">00:00:00:00</span>
            </span>
          </div>
          <div className="strip" aria-hidden="true">
            {STRIP.map((key) => (
              <SiteImg key={key} src={siteMedia(key)} alt="" loading="lazy" />
            ))}
          </div>
          <div className="sr-ui">
            <div className="sr-top">
              <span className="pending on-media">Showreel: αναμένεται το τελικό edit (MP4 + WebM, poster frame)</span>
            </div>
            <button className="sr-play" type="button" aria-label="Αναπαραγωγή showreel (σύντομα)">
              <span className="pbtn" aria-hidden="true" />
              <span>
                <strong lang="en">Showreel</strong>
                <small>Δείτε με ήχο</small>
              </span>
            </button>
            <div className="sr-bar" aria-hidden="true">
              <div className="bar">
                <i />
                <b />
              </div>
              <div className="tcodes">
                {TIMECODES.map((tc) => (
                  <span key={tc}>{tc}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
