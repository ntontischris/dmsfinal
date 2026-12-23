import Link from "next/link";
import type { ReactNode } from "react";

import {
  currentOf,
  isSet,
  optionsOf,
  type FilterGroup,
} from "./filter-bar-model";
import { FilterDrawerFrame } from "./filter-drawer-frame";
import { FilterOptions } from "./filter-options";
import { FilterSearch } from "./filter-search";

interface FilterDrawerProps {
  filters: readonly FilterGroup[];
  clearHref: string;
  showLabel: string;
  // Ό,τι μπαίνει πρώτο στη σειρά, συνήθως η αναζήτηση της οθόνης.
  children?: ReactNode;
}

// Μία ομάδα στο ακορντεόν: όνομα και τρέχουσα τιμή· ανοίγει μία ομάδα τη φορά (κοινό `name`).
function DrawerSection({ group }: { group: FilterGroup }) {
  const current = currentOf(group);
  return (
    <details className="kit-fd-section" name="kit-fd">
      <summary>
        <span className="kit-fd-label">{group.label}</span>
        {current && (
          <span className="kit-fb-chip" data-set={isSet(group)}>
            {current.label}
          </span>
        )}
        <span className="kit-fb-chev" aria-hidden="true" />
      </summary>
      <div className="kit-fd-options">
        {group.isSearchable ? (
          <FilterSearch
            label={group.label}
            all={group.all}
            options={group.options}
          />
        ) : (
          <FilterOptions options={optionsOf(group)} />
        )}
      </div>
    </details>
  );
}

// Τα ενεργά φίλτρα κάτω από τη σειρά: «Πόλη: Αθήνα ×» βγάζει μόνο αυτό το φίλτρο.
function ActiveFilters({
  active,
  clearHref,
}: {
  active: readonly FilterGroup[];
  clearHref: string;
}) {
  if (active.length === 0) return null;
  return (
    <div className="kit-fd-active">
      {active.map((group) => (
        <Link
          key={group.label}
          className="kit-fd-chip"
          href={group.all?.href ?? clearHref}
          scroll={false}
          aria-label={`Βγάλε το φίλτρο ${group.label}`}
        >
          {group.label}: {currentOf(group)?.label}
          <span aria-hidden="true">×</span>
        </Link>
      ))}
      <Link className="kit-fb-clear" href={clearHref} scroll={false}>
        Καθαρισμός
      </Link>
    </div>
  );
}

// Φίλτρα σε συρτάρι από δεξιά (επιλογή του Ιδιοκτήτη): ένα κουμπί δίπλα στην αναζήτηση, μέσα ακορντεόν.
export function FilterDrawer({
  filters,
  clearHref,
  showLabel,
  children,
}: FilterDrawerProps) {
  const active = filters.filter(isSet);
  return (
    <div className="kit-fd">
      <div className="kit-fd-row">
        {children}
        <FilterDrawerFrame
          activeCount={active.length}
          clearHref={clearHref}
          showLabel={showLabel}
        >
          {filters.map((group) => (
            <DrawerSection key={group.label} group={group} />
          ))}
        </FilterDrawerFrame>
      </div>
      <ActiveFilters active={active} clearHref={clearHref} />
    </div>
  );
}
