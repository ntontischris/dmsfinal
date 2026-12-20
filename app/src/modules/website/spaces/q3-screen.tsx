import type { ManagedLogo, WebsiteManage } from "../types";
import { ConsentBlock } from "./q-consent";
import { logoRow, parseItem } from "./q-model";
import { QFrame } from "./q-frame";
import {
  BackLink,
  EntryList,
  lastChange,
  ListToolbar,
  NothingYet,
  ShownCard,
} from "./q-shared";
import { LogoForm } from "./q3-form";

// Q3 «Λογότυπα πελατών» (prototype `screens/Q3.tsx`): εικόνα, Συναίνεση του πελάτη, σειρά.

function LogoPage({ logo }: { logo?: ManagedLogo }) {
  return (
    <>
      <BackLink kind="logo" />
      <h1>{logo ? logo.clientName : "Νέο λογότυπο"}</h1>
      {logo ? (
        <p className="muted">{lastChange(logo)}</p>
      ) : (
        <p className="note">
          Το νέο λογότυπο ξεκινά κρυφό και θέλει Συναίνεση του πελάτη.
        </p>
      )}
      <LogoForm logo={logo} />
      {logo && (
        <>
          <ShownCard
            kind="logo"
            row={logoRow(logo)}
            lockedText="Ανάβει μόνο με Συναίνεση δημοσίευσης: κατέγραψέ την παρακάτω."
          />
          <ConsentBlock
            kind="logo"
            id={logo.id}
            consent={logo.consent}
            subject="του πελάτη"
          />
        </>
      )}
    </>
  );
}

function LogoList({ data }: { data: WebsiteManage }) {
  return (
    <>
      <h1>Λογότυπα πελατών</h1>
      <p className="muted">
        Φαίνονται στην αρχική μόνο με Συναίνεση δημοσίευσης του πελάτη.
      </p>
      <ListToolbar kind="logo" newLabel="+ Νέο λογότυπο" />
      {data.logos.length === 0 ? (
        <NothingYet title="Δεν υπάρχουν λογότυπα ακόμα">
          Πρώτο βήμα: πάτα «+ Νέο λογότυπο», γράψε το όνομα και ανέβασε την
          εικόνα· μετά κατέγραψε τη Συναίνεση του πελάτη.
        </NothingYet>
      ) : (
        <EntryList
          kind="logo"
          rows={data.logos.map(logoRow)}
          nameLabel="Πελάτης"
        />
      )}
    </>
  );
}

export function SpacesWebsiteLogos({ item }: { item: string | undefined }) {
  const param = parseItem(item);
  return (
    <QFrame kind="logo" what="τα λογότυπα">
      {(data) => {
        if (param.kind === "new") return <LogoPage />;
        const open =
          param.kind === "open"
            ? data.logos.find((logo) => logo.id === param.id)
            : undefined;
        if (open) return <LogoPage key={open.id} logo={open} />;
        return <LogoList data={data} />;
      }}
    </QFrame>
  );
}
