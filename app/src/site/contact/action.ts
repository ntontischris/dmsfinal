"use server";

import { headers } from "next/headers";

import { submitWebForm, type WebFormResult } from "@/modules/sales";

import { readContactValues, toWebForm, type ContactValues } from "./compose";

export interface ContactState {
  status: "idle" | WebFormResult["status"];
  field?: string;
  values?: ContactValues;
  attempt: number;
}

// Η διεύθυνση του επισκέπτη όπως στο /api/forms/interest: πρώτη τιμή του x-forwarded-for, αλλιώς x-real-ip.
async function visitorIp(): Promise<string> {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip")?.trim() || "";
}

// Η φόρμα της αρχικής περνά από την ίδια ροή με το /api/forms/interest: Ευκαιρία με Πηγή «Ιστοσελίδα».
export async function submitContact(previous: ContactState, form: FormData): Promise<ContactState> {
  const values = readContactValues(form);
  const result = await submitWebForm(toWebForm(values), await visitorIp());
  return { status: result.status, field: result.field, values, attempt: previous.attempt + 1 };
}
