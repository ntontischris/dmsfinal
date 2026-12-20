import type { CSSProperties } from "react";

import { siteMedia } from "../media";
import { SiteImg } from "../site-img";
import { ArrowIcon } from "./arrow";
import { WAVEFORM_PATH } from "./waveform";

const RULER = ["00:00", "00:05", "00:10", "00:15", "00:20", "00:25", "00:30", "00:35", "00:40", "00:45"];

// Τα κομμάτια του VIDEO στο timeline: κενά κλιπ ή κλιπ με καρέ (κλειδιά στο bucket «site»).
const CLIPS: readonly { width: number; frames?: readonly string[] }[] = [
  { width: 1.2 },
  { width: 2.2, frames: ["home/strip-1.jpg", "home/strip-2.jpg", "home/strip-3.jpg", "home/strip-4.jpg"] },
  { width: 0.6 },
  { width: 1.8, frames: ["home/process-3.jpg", "home/timeline-1.jpg", "home/podcast-b.jpg"] },
  { width: 1 },
  { width: 1.4, frames: ["home/timeline-2.jpg", "home/process-1.jpg"] },
  { width: 0.8 },
];

function Timeline() {
  return (
    <div className="timeline" aria-hidden="true">
      <div className="tl-row">
        <div className="tl-k">
          <span className="ctl">▶ ⏭</span>
        </div>
        <div className="tl-ruler">
          {RULER.map((mark) => (
            <span key={mark}>{mark}</span>
          ))}
        </div>
      </div>
      <div className="tl-row">
        <div className="tl-k">VIDEO</div>
        <div className="tl-track">
          <div className="clips">
            {CLIPS.map((clip, i) => (
              <div key={i} className={clip.frames ? "clip thumbs" : "clip"} style={{ "--w": clip.width } as CSSProperties}>
                {clip.frames?.map((key) => <SiteImg key={key} src={siteMedia(key)} alt="" />)}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="tl-row">
        <div className="tl-k">AUDIO</div>
        <div className="tl-track">
          <svg className="wave" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
            <path d={WAVEFORM_PATH} style={{ fill: "var(--peri)" }} />
          </svg>
        </div>
      </div>
      <span className="playhead" />
    </div>
  );
}

export function Hero() {
  return (
    <section className="hero h27-hero" id="top">
      <div className="h27-stage">
        <div className="h27-picture" data-cue="">
          <div className="reels" aria-label="Στιγμές από γυρίσματα της Devre Media" />
          <i className="h27-scrim" aria-hidden="true" />
        </div>
        <div className="wrap h27-bar-top">
          <p className="eyebrow" lang="en">
            <span className="rec" aria-hidden="true" />
            social entertainment
          </p>
        </div>
        <div className="wrap h27-hero-mid">
          <h1 className="display" lang="en">
            the voice of
            <br />
            <span className="peri">amazing</span> people
          </h1>
        </div>
        <div className="wrap h27-bar-bot">
          <Timeline />
        </div>
      </div>
      <div className="h27-copy">
        <div className="wrap hero-copy">
          <p className="lead">
            Βρίσκουμε τους ανθρώπους με ιστορία και τους δίνουμε το μικρόφωνο. Reels, βίντεο και καμπάνιες για επιχειρήσεις που
            θέλουν να ακουστούν.
          </p>
          <div className="actions">
            <a className="btn btn-peri" href="#work">
              Δείτε τη δουλειά μας <ArrowIcon />
            </a>
            <a className="btn btn-ghost" href="#showreel">
              Showreel
            </a>
          </div>
          <p className="hero-meta">
            <span>Καλαμαριά, Θεσσαλονίκη</span>
            <span>Από το 2025</span>
            <span>B2B video production</span>
          </p>
        </div>
      </div>
    </section>
  );
}
