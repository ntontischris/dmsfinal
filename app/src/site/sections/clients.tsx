// Πελάτες: η κεφαλίδα είναι σταθερή· τα λογότυπα έρχονται από τα Λογότυπα πελατών του DMS (#293).
export function Clients() {
  return (
    <section className="clients" aria-labelledby="clients-t">
      <div className="wrap">
        <div className="cl-head rv">
          <p className="eyebrow" lang="en" id="clients-t">
            Clients
          </p>
          <p className="cl-note">Επιχειρήσεις που μας εμπιστεύτηκαν. Σχεδόν όλες ήρθαν από σύσταση.</p>
        </div>
        <ul className="cl-names cl-logos rv" lang="en" data-cue="" />
      </div>
    </section>
  );
}
