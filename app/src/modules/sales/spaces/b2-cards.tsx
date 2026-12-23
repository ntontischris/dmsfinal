import { hrefOf } from "@/spaces/data/screens";

import type { ClientPageCtx } from "./b2-context";
import type { OverviewCard } from "./b2-facts";

// Μία μεγάλη καρτέλα της Επισκόπησης· όλη πατιέται και ανοίγει τη λίστα της (αλλαγή καρτέλας χωρίς φόρτωμα).

function CardBody({ card }: { card: OverviewCard }) {
  return (
    <>
      <span className="b2-card-label">{card.label}</span>
      <strong className="b2-card-value">{card.value}</strong>
      {card.hint && <span className="b2-card-hint">{card.hint}</span>}
      {card.detail && <small className="b2-card-detail">{card.detail}</small>}
    </>
  );
}

export function CardItem({
  ctx,
  card,
}: {
  ctx: ClientPageCtx;
  card: OverviewCard;
}) {
  return (
    <li>
      {ctx.tabs.includes(card.tab) ? (
        <a
          className="b2-card"
          data-tone={card.tone}
          href={hrefOf("B2", { id: ctx.client.id, tab: card.tab })}
        >
          <CardBody card={card} />
        </a>
      ) : (
        <div className="b2-card" data-tone={card.tone}>
          <CardBody card={card} />
        </div>
      )}
    </li>
  );
}
