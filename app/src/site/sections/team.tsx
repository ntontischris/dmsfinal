import type { SitePerson } from "@/modules/website";
import { siteMedia } from "../media";
import { SiteImg } from "../site-img";

// Πορτρέτο 4:5 με το σημείο εστίασης της φωτογραφίας (μάτια στην ίδια ευθεία). Η ευρεία κάρτα είναι η φωτογραφία της ομάδας.
function Person({ person }: { person: SitePerson }) {
  const style = person.focus ? { objectPosition: person.focus } : undefined;
  if (person.isWide) {
    return (
      <div className="person wide" data-focus="">
        <div className="ph ">
          <span className="h27-af" aria-hidden="true">
            <i className="h27-corners h27-hunt" />
            <i className="h27-corners h27-lock" />
          </span>
          <SiteImg src={siteMedia(person.photo)} alt="" style={style} />
        </div>
        <b>{person.name}</b>
        <span>{person.title}</span>
      </div>
    );
  }
  return (
    <div className="person">
      <div className="ph ">
        <SiteImg src={siteMedia(person.photo)} alt={person.name} loading="lazy" style={style} />
      </div>
      <b>{person.name}</b>
      <span lang="en">{person.title}</span>
    </div>
  );
}

// Ομάδα: το κείμενο είναι σταθερό· τα πορτρέτα και η φωτογραφία της ομάδας έρχονται από την Ομάδα του DMS (#294).
export function Team({ people }: { people: readonly SitePerson[] }) {
  return (
    <section className="team light" id="team">
      <div className="wrap team-grid">
        <div className="rv">
          <p className="eyebrow" lang="en">
            The team
          </p>
          <h2 className="h-en" lang="en" style={{ marginTop: 22, fontSize: "clamp(40px,4.6vw,68px)" }}>
            Two brothers.
            <br />
            One camera.
          </h2>
          <p className="h3">Ζούμε πίσω από την κάμερα, αλλά μας ενδιαφέρουν οι άνθρωποι μπροστά της.</p>
          <p>
            Η Devre Media ξεκίνησε από δύο αδέρφια, τον Άγγελο και τον Χάρη Ντεβρεντλή. Πριν γίνουμε εταιρεία, ταξιδεύαμε για να
            γυρίζουμε διεθνή events jiu-jitsu. Εκεί μάθαμε να βρίσκουμε την ιστορία μέσα σε λίγα δευτερόλεπτα.
          </p>
          <p>
            Το 2025 στήσαμε τη βάση μας στην Καλαμαριά. Σήμερα μια μικρή ομάδα από operators, editors και συντονισμό γυρίζει για
            επιχειρήσεις σε όλη την Ελλάδα. Σχεδόν όλοι ήρθαν επειδή μας σύστησε κάποιος.
          </p>
        </div>
        <div className="people rv">
          {people.map((person) => (
            <Person key={person.name} person={person} />
          ))}
        </div>
      </div>
    </section>
  );
}
