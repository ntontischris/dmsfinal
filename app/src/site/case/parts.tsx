import { Fragment } from "react";

import type { SiteWork, SiteWorkMedia } from "@/modules/website";
import { siteMedia } from "../media";
import { SiteImg } from "../site-img";

// Placeholder του h34 για ό,τι δεν έχει εγκριθεί ακόμα (κείμενο πελάτη, αποτελέσματα).
export function Pending({ label, text }: { label: string; text: string }) {
  return (
    <div className="ph ">
      <span className="ph-k">{label}</span>
      <span className="ph-t">{text}</span>
    </div>
  );
}

// «Ιανουάριος 2026»: το γύρισμα φαίνεται με μήνα και έτος.
export function formatShootMonth(isoDate: string): string {
  const text = new Intl.DateTimeFormat("el-GR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${isoDate.slice(0, 10)}T00:00:00Z`),
  );
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function Facts({ work }: { work: SiteWork }) {
  return (
    <div className="facts">
      <div>
        <small>Πελάτης</small>
        <b>{work.clientName}</b>
      </div>
      <div>
        <small>Κλάδος</small>
        <b>{work.industry}</b>
      </div>
      <div>
        <small>Τι κάναμε</small>
        <b>
          {work.deeds.map((deed, i) => (
            <Fragment key={deed}>
              {i > 0 ? <br /> : null}
              {deed}
            </Fragment>
          ))}
        </b>
      </div>
      <div>
        <small>Γύρισμα</small>
        {work.shootDate ? <b>{formatShootMonth(work.shootDate)}</b> : <span className="pending">Ημερομηνία: εκκρεμεί</span>}
      </div>
    </div>
  );
}

export function Gallery({ items }: { items: SiteWork["gallery"] }) {
  if (items.length === 0) return null;
  return (
    <div className="gallery">
      {items.map((item, i) => (
        <figure key={item.key} className={`g${i + 1}`}>
          <SiteImg src={siteMedia(item.key)} alt={item.alt} loading="lazy" />
        </figure>
      ))}
    </div>
  );
}

export function BtsItem({ item }: { item: SiteWorkMedia }) {
  if (item.kind === "image") {
    return (
      <figure className="rv">
        <SiteImg src={siteMedia(item.key)} alt={item.alt} loading="lazy" />
      </figure>
    );
  }
  return (
    <figure className="rv">
      <video
        data-autoplay=""
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={item.poster ? siteMedia(item.poster) : undefined}
        aria-label={item.alt}
      >
        <source src={siteMedia(item.key)} type="video/webm" />
        {item.mp4 ? <source src={siteMedia(item.mp4)} type="video/mp4" /> : null}
      </video>
    </figure>
  );
}
