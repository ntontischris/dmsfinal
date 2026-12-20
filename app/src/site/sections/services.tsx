import type { SiteSector } from "@/modules/website";
import { siteMedia } from "../media";
import { SiteImg } from "../site-img";
import { ArrowIcon } from "./arrow";
import { ServiceRows } from "./service-rows";

const POD_FEATURES = [
  { title: "Τρεις κάμερες", text: "Ο ομιλητής πάντα στο κάδρο, και γενικό πλάνο όταν μιλούν όλοι μαζί." },
  { title: "Καθαρός ήχος", text: "Κάθε φωνή ισορροπημένη στο τελικό μιξ." },
  { title: "Μοντάζ που αναπνέει", text: "Κρατάμε τις παύσεις και τα γέλια. Κόβουμε ό,τι περισσεύει." },
  { title: "Clips για τα social", text: "Κάθετα αποσπάσματα από κάθε επεισόδιο." },
];

// Η σημερινή διάταξη του podcast (#289, Δ4): δύο καρέ και ένα placeholder για την CAM C.
function Podcast() {
  return (
    <div className="podcast rv" id="podcast">
      <div className="pod-media" data-multicam="">
        <div className="m1">
          <SiteImg src={siteMedia("home/podcast-a.jpg")} alt="Ομιλητής στο μικρόφωνο σε γύρισμα podcast" loading="lazy" />
          <span className="camtag" lang="en">
            CAM A
          </span>
        </div>
        <div>
          <SiteImg src={siteMedia("home/podcast-b.jpg")} alt="Στήσιμο κάμερας και φωτισμού για podcast" loading="lazy" />
          <span className="camtag" lang="en">
            CAM B
          </span>
        </div>
        <div className="ph ">
          <span className="ph-k">CAM C</span>
          <span className="ph-t">Καρέ από τη γενική κάμερα ενός επεισοδίου</span>
        </div>
      </div>
      <div>
        <p className="eyebrow" lang="en">
          Podcast &amp; vidcast
        </p>
        <h2 className="h2" style={{ marginTop: 20 }}>
          Εσείς φέρνετε την κουβέντα. Εμείς τις τρεις κάμερες.
        </h2>
        <p className="lead" style={{ marginTop: 22 }}>
          Στήνουμε κάμερες, μικρόφωνα και φως. Παραδίδουμε ολόκληρο το επεισόδιο και κάθετα clips για τα social.
        </p>
        <ul className="pod-feats">
          {POD_FEATURES.map((feature) => (
            <li key={feature.title}>
              <b>{feature.title}</b>
              <span>{feature.text}</span>
            </li>
          ))}
        </ul>
        <a className="btn btn-peri" href="#contact">
          Θέλω podcast <ArrowIcon />
        </a>
      </div>
    </div>
  );
}

// Υπηρεσίες: η κεφαλίδα και το podcast είναι σταθερά· οι γραμμές έρχονται από τους Τομείς του DMS (#291).
export function Services({ sectors }: { sectors: readonly SiteSector[] }) {
  return (
    <section className="services" id="services">
      <div className="wrap">
        <div className="sec-head rv">
          <div>
            <p className="eyebrow" lang="en">
              Services
            </p>
            <h2 className="h-en" lang="en" style={{ marginTop: 22 }}>
              social
              <br />
              entertainment.
            </h2>
          </div>
          <div className="side">
            <p className="lead">
              Από το πρώτο reel ως τη μεγάλη καμπάνια, ξεκινάμε πάντα από το ίδιο ερώτημα: τι θέλουμε να νιώσει αυτός που θα το
              δει;
            </p>
          </div>
        </div>
        <ServiceRows sectors={sectors} />
        <Podcast />
      </div>
    </section>
  );
}
