import { redirect } from "next/navigation";

// Η Ιστοσελίδα ανοίγει στους Τομείς (Q1)· το Δικαίωμα το ελέγχει η οθόνη.
export default function WebsitePage() {
  redirect("/app/website/sectors");
}
