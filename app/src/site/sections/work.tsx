import type { SiteWorkCard } from "@/modules/website";
import { siteMedia } from "../media";
import { SiteImg } from "../site-img";
import { Arrow } from "./arrow";

// Οι θέσεις του πλέγματος του h34 (c-a … c-e), με τη σειρά των Δουλειών.
const CARD_SLOTS = ["c-a", "c-b", "c-c", "c-d", "c-e"] as const;

function CardBody({ work }: { work: SiteWorkCard }) {
  return (
    <>
      <SiteImg
        src={siteMedia(work.card.key)}
        alt={work.card.alt}
        loading="lazy"
        style={work.card.position ? { objectPosition: work.card.position } : undefined}
      />
      {work.isFeatured ? (
        <span className="badge" lang="en">
          Case study
        </span>
      ) : null}
      <div className="meta">
        <div>
          <small>
            {work.industry} · {work.services}
          </small>
          <strong>{work.clientName}</strong>
          {work.summary ? <em>{work.summary}</em> : null}
        </div>
        <span className="go" aria-hidden="true">
          <Arrow />
        </span>
      </div>
    </>
  );
}

// Κάρτα Δουλειάς: με case study οδηγεί στη σελίδα της, αλλιώς μένει απλή κάρτα.
function WorkCard({ work, slot }: { work: SiteWorkCard; slot: string }) {
  const className = `card ${slot} rv`;
  return work.hasStory ? (
    <a className={className} href={`/work/${work.slug}`}>
      <CardBody work={work} />
    </a>
  ) : (
    <div className={className}>
      <CardBody work={work} />
    </div>
  );
}

// Έργα: η κεφαλίδα είναι σταθερή· οι κάρτες έρχονται από τις Δουλειές του DMS (#292).
export function Work({ works }: { works: readonly SiteWorkCard[] }) {
  return (
    <section className="work light" id="work">
      <div className="wrap">
        <div className="sec-head rv">
          <div>
            <p className="eyebrow" lang="en">
              Selected work
            </p>
            <h2 className="h2">Ιστορίες σε κάθε μορφή.</h2>
          </div>
          <div className="side">
            <p className="lead">Αληθινοί άνθρωποι, αληθινές ιστορίες. Λίγα από τα γυρίσματά μας, όλα από το δικό μας αρχείο.</p>
          </div>
        </div>
        <div className="work-grid">
          {works.map((work, i) => (
            <WorkCard key={work.slug} work={work} slot={CARD_SLOTS[i % CARD_SLOTS.length]} />
          ))}
        </div>
      </div>
    </section>
  );
}
