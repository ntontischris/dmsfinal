import { SpacesWebsiteTeam } from "@/modules/website";

export const metadata = { title: "Ομάδα στην Ιστοσελίδα" };

// Q4 Ομάδα: λίστα, ή μία κάρτα με ?item=<id> (ή new). Μόνο με «Διαχειρίζεται Ιστοσελίδα»· η βάση ελέγχει ξανά σε κάθε ανάγνωση και εγγραφή.
export default async function WebsiteSectionPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  return <SpacesWebsiteTeam item={(await searchParams).item} />;
}
