import { Fragment } from "react";

import type { SiteSector } from "@/modules/website";
import { Arrow } from "./arrow";
import { SERVICE_GRAPHICS } from "./service-graphics";

// «Short Form (Reels/TikTok/YouTube Shorts)»: η παρένθεση δεν σπάει από τον τίτλο, και σπάει μόνο μετά από «/».
function ServiceTitle({ name }: { name: string }) {
  const open = name.indexOf(" (");
  if (open < 0) return <>{name}</>;
  const parts = name.slice(open + 1).split("/");
  return (
    <>
      {name.slice(0, open)}{" "}
      <span className="sf-keep">
        {parts.map((part, i) => (
          <Fragment key={part}>
            {i > 0 ? <i className="bw" aria-hidden="true" /> : null}
            {i < parts.length - 1 ? `${part}/` : part}
          </Fragment>
        ))}
      </span>
    </>
  );
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

// Οι γραμμές υπηρεσιών της αρχικής από τους Τομείς του DMS (#291): αριθμός, τίτλος, περιγραφή, brand γραφικό, βέλος.
export function ServiceRows({ sectors }: { sectors: readonly SiteSector[] }) {
  return (
    <div className="svc-list rv">
      {sectors.map((sector, i) => (
        <a key={sector.slug} className="svc-row" href="#contact" data-service={sector.name}>
          <span className="n">{pad2(i + 1)}</span>
          <h3>
            <ServiceTitle name={sector.name} />
          </h3>
          <p>{sector.intro}</p>
          <span
            className={`g g-${sector.graphic}`}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: SERVICE_GRAPHICS[sector.graphic] }}
          />
          <span className="go" aria-hidden="true">
            <Arrow />
          </span>
        </a>
      ))}
    </div>
  );
}
