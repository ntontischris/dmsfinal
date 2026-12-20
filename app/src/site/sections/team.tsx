// Ομάδα: το κείμενο είναι σταθερό· τα πορτρέτα και η φωτογραφία της ομάδας έρχονται από την Ομάδα του DMS (#294).
export function Team() {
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
        <div className="people rv" />
      </div>
    </section>
  );
}
