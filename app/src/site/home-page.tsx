import "./styles/tokens.css";
import "./styles/fonts.css";
import "./styles/site.css";
import "./styles/additions.css";

import type { SiteHome } from "@/modules/website";
import { Clients } from "./sections/clients";
import { Contact } from "./sections/contact";
import { Hero } from "./sections/hero";
import { Manifesto } from "./sections/manifesto";
import { Process } from "./sections/process";
import { Services } from "./sections/services";
import { Showreel } from "./sections/showreel";
import { SiteFooter } from "./sections/site-footer";
import { SiteHeader } from "./sections/site-header";
import { Team } from "./sections/team";
import { Work } from "./sections/work";
import { SiteBehaviors } from "./site-behaviors";

const ROOT_ID = "dm-site";

// Η αρχική της Ιστοσελίδας: μεταφορά του τελικού prototype h34 (tag h34-final), #289.
// Όλο το CSS του site ισχύει μόνο μέσα στο .dm-site, ώστε να μην αγγίζει το Kit της εφαρμογής.
export function HomePage({ home }: { home: SiteHome }) {
  return (
    <div className="dm-site" id={ROOT_ID}>
      <SiteHeader />
      <main id="main">
        <Hero reels={home.reels} />
        <Showreel />
        <Manifesto />
        <Work works={home.works} />
        <Clients logos={home.logos} />
        <Services sectors={home.sectors} />
        <Process />
        <Team people={home.team} />
        <Contact />
      </main>
      <SiteFooter />
      <SiteBehaviors rootId={ROOT_ID} />
    </div>
  );
}
