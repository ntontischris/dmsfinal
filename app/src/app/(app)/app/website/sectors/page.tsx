import { SpacesWebsiteSectors } from "@/modules/website";

export const metadata = { title: "Τομείς Ιστοσελίδας" };

// Q1 Τομείς: λίστα, ή ένας Τομέας με ?item=<id> (ή new). Μόνο με «Διαχειρίζεται Ιστοσελίδα»· η βάση ελέγχει ξανά σε κάθε ανάγνωση και εγγραφή.
export default async function WebsiteSectionPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  return <SpacesWebsiteSectors item={(await searchParams).item} />;
}
