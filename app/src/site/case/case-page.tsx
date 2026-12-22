import Link from "next/link";
import "../styles/tokens.css";
import "../styles/fonts.css";
import "../styles/case.css";

import type { SiteWork } from "@/modules/website";
import { siteMedia } from "../media";
import { ArrowIcon } from "../sections/arrow";
import { SiteFooter } from "../sections/site-footer";
import { SiteHeader } from "../sections/site-header";
import { SiteBehaviors } from "../site-behaviors";
import { SiteImg } from "../site-img";
import { BtsItem, Facts, Gallery, Pending } from "./parts";

const ROOT_ID = "dm-case";

const PENDING_RESULTS = [
  { label: "Αποτέλεσμα", text: "Πραγματικό, εγκεκριμένο νούμερο ή αποτέλεσμα" },
  { label: "Αποτέλεσμα", text: "Πού χρησιμοποιήθηκε το υλικό (site, social)" },
  { label: "Quote", text: "Λίγα λόγια από τον πελάτη, με όνομα και έγκριση" },
];

function CaseHero({ work }: { work: SiteWork }) {
  return (
    <section className="cs-hero">
      <div className="wrap">
        <p className="crumbs">
          <Link href="/#work">Έργα</Link> &nbsp;/&nbsp; {work.clientName}
        </p>
        <p className="eyebrow" lang="en">
          <span className="rec" aria-hidden="true" />
          Case study
        </p>
        <h1 className="display">{work.clientName}.</h1>
        <p className="lead">{work.lead}</p>
        <Facts work={work} />
      </div>
    </section>
  );
}

function StoryRows({ work }: { work: SiteWork }) {
  return (
    <section className="cs-body light">
      <div className="wrap">
        <div className="cs-row rv">
          <h2 lang="en">
            <small>01</small>The brief
          </h2>
          <div>
            {work.brief ? (
              <p>{work.brief}</p>
            ) : (
              <Pending label="Κείμενο" text="Τι ζήτησε ο πελάτης, με τα δικά του λόγια. Προς έγκριση από τη Devre Media και τον πελάτη." />
            )}
          </div>
        </div>
        <div className="cs-row rv">
          <h2 lang="en">
            <small>02</small>The shoot
          </h2>
          <div>
            {work.shoot ? <p>{work.shoot}</p> : null}
            <Gallery items={work.gallery} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Bts({ work }: { work: SiteWork }) {
  if (work.bts.length === 0) return null;
  return (
    <section className="bts">
      <div className="wrap">
        <div className="sec-head rv">
          <div>
            <p className="eyebrow" lang="en">
              Behind the scenes
            </p>
            <h2 className="h2">Η μέρα του γυρίσματος.</h2>
          </div>
          <div className="side">
            <p className="lead">Καρέ από το backstage βίντεο της ημέρας, όπως ανέβηκε στο αρχείο μας.</p>
          </div>
        </div>
        <div className="bts-grid">
          {work.bts.map((item) => (
            <BtsItem key={item.key} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Results({ results }: { results: SiteWork["results"] }) {
  return (
    <section className="cs-body light" style={{ paddingTop: 110 }}>
      <div className="wrap">
        <div className="cs-row rv">
          <h2 lang="en">
            <small>03</small>What changed
          </h2>
          <div className="results">
            {results && results.length > 0
              ? results.map((result) => <p key={result}>{result}</p>)
              : PENDING_RESULTS.map((item) => <Pending key={item.text} label={item.label} text={item.text} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function NextProject({ next }: { next: SiteWork["next"] }) {
  if (!next) return null;
  return (
    <section className="next" style={{ paddingTop: 110 }}>
      <div className="wrap">
        <a href={`/work/${next.slug}`} className="rv">
          <div>
            <small lang="en">Next project</small>
            <strong>{next.clientName}</strong>
          </div>
          <span className="btn btn-ghost">
            Δείτε το έργο <ArrowIcon />
          </span>
        </a>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="closing" id="contact">
      <SiteImg className="pattern" src="/site/pattern-alternative-dark.svg" alt="" />
      <div className="wrap rv">
        <p className="eyebrow" lang="en">
          Let&apos;s talk
        </p>
        <h2 className="h2">Έχετε κι εσείς ανθρώπους με κάτι να πουν;</h2>
        <div className="actions">
          <Link className="btn btn-cta" href="/#contact">
            Ας μιλήσουμε <ArrowIcon />
          </Link>
        </div>
      </div>
    </section>
  );
}

// Σελίδα έργου (case study) με το πρότυπο των σελίδων του h34 (#292). Το CSS της είναι μόνο το style.css του h34 (.dm-case).
export function CasePage({ work }: { work: SiteWork }) {
  return (
    <div className="dm-case" id={ROOT_ID}>
      <SiteHeader isCase />
      <main id="main">
        <CaseHero work={work} />
        <section>
          <div className="wrap">
            <figure className="cs-cover rv">
              {work.cover.mobileKey ? (
                <picture style={{ display: "contents" }}>
                  <source media="(max-width:900px)" srcSet={siteMedia(work.cover.mobileKey)} />
                  <SiteImg src={siteMedia(work.cover.key)} alt={work.cover.alt} />
                </picture>
              ) : (
                <SiteImg src={siteMedia(work.cover.key)} alt={work.cover.alt} />
              )}
              {work.cover.caption ? <figcaption>{work.cover.caption}</figcaption> : null}
            </figure>
          </div>
        </section>
        <StoryRows work={work} />
        <Bts work={work} />
        <Results results={work.results} />
        <NextProject next={work.next} />
        <Closing />
      </main>
      <SiteFooter base="/" />
      <SiteBehaviors rootId={ROOT_ID} isCase />
    </div>
  );
}
