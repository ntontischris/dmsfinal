import { siteMedia } from "../media";
import { SiteImg } from "../site-img";

const STEPS = [
  {
    scene: "01",
    time: "00:00",
    image: "home/process-1.jpg",
    alt: "Συνάντηση γνωριμίας με πελάτη",
    title: "Γνωριμία",
    text: "Μας λέτε τι θέλετε να πείτε, σε ποιον και πού θα το δείξει. Από εκεί ξεκινάμε.",
  },
  {
    scene: "02",
    time: "00:15",
    image: "home/process-2.jpg",
    alt: "Σημειώσεις και σενάριο πριν το γύρισμα",
    title: "Ιδέα & σενάριο",
    text: "Καταλήγουμε μαζί στη ματιά, στο σενάριο και στο πώς θα γυριστεί, πριν ανάψει κάμερα.",
  },
  {
    scene: "03",
    time: "00:30",
    image: "home/process-3.jpg",
    alt: "",
    title: "Γύρισμα",
    text: "Στήνουμε φως και κάμερα και αφήνουμε τους ανθρώπους να είναι ο εαυτός τους.",
  },
  {
    scene: "04",
    time: "00:45",
    image: "home/process-4.jpg",
    alt: "",
    title: "Μοντάζ & παράδοση",
    text: "Ρυθμός, ήχος και χρώμα, κομμένο για κάθε πλατφόρμα που το χρειάζεστε.",
  },
];

export function Process() {
  return (
    <section className="process" id="process">
      <div className="wrap">
        <div className="sec-head rv">
          <div>
            <p className="eyebrow" lang="en">
              How we work
            </p>
            <h2 className="h2">Από την ιδέα στο έτοιμο κομμάτι.</h2>
          </div>
          <div className="side">
            <p className="lead">Τέσσερα βήματα. Η ίδια ομάδα, από την πρώτη κουβέντα ως την παράδοση.</p>
          </div>
        </div>
        <ol className="steps" data-slates="">
          {STEPS.map((step) => (
            <li key={step.scene} className="step rv">
              <span className="h27-stick" aria-hidden="true" />
              <div className="img">
                <SiteImg src={siteMedia(step.image)} alt={step.alt} loading="lazy" />
              </div>{" "}
              <span className="tcode">
                <span>
                  <small aria-hidden="true">Σκηνή</small>
                  {step.scene}
                </span>
                <span>
                  <small aria-hidden="true">Χρόνος</small>
                  {step.time}
                </span>
                <span className="dot" />
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
