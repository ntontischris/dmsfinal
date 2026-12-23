import { describe, expect, it } from "vitest";

import type { Step } from "@/spaces/kit/steps";

import type { Opportunity } from "../types";
import { relationshipSteps } from "./b2-adapter";
import {
  clientTabsFor,
  currentTabOf,
  nextStepOf,
  stageOf,
  shownSteps,
} from "./b2-page-model";

const opportunity = (overrides: Partial<Opportunity> = {}): Opportunity => ({
  id: "o-1",
  clientId: "c-1",
  clientName: "Κυψέλη Καφέ",
  clientManagerId: "me",
  title: "Μηνιαίο social",
  stageId: "s-1",
  sourceId: "src",
  referredBy: "",
  managerId: "me",
  managerName: "Άννα Δημητρίου",
  outcome: "open",
  lossReasonId: null,
  nextStep: "Κλήση",
  nextStepDue: "2026-11-10",
  followsId: null,
  followsTitle: null,
  closedAt: null,
  createdAt: "2026-10-01T10:00:00Z",
  ...overrides,
});

describe("nextStepOf", () => {
  it("should pick the open Opportunity with the nearest next step", () => {
    const next = nextStepOf(
      [
        opportunity({ id: "far", nextStepDue: "2026-12-01" }),
        opportunity({ id: "won", outcome: "won", nextStepDue: "2026-11-01" }),
        opportunity({
          id: "near",
          nextStepDue: "2026-11-05",
          title: "Δεύτερο",
        }),
        opportunity({ id: "none", nextStepDue: null }),
      ],
      "2026-11-06",
    );
    expect(next).toMatchObject({
      opportunityId: "near",
      step: "Κλήση",
      due: "05/11/2026",
      title: "Δεύτερο",
      owner: "Άννα Δημητρίου",
      isLate: true,
    });
  });

  it("should return null without an open Opportunity with a date", () => {
    expect(
      nextStepOf(
        [opportunity({ outcome: "lost" }), opportunity({ nextStepDue: null })],
        "2026-11-06",
      ),
    ).toBeNull();
  });

  it("should name a missing step and a missing owner", () => {
    expect(
      nextStepOf(
        [opportunity({ nextStep: "", managerName: null })],
        "2026-11-06",
      ),
    ).toMatchObject({
      step: "Χωρίς περιγραφή",
      owner: "Χωρίς υπεύθυνο",
      isLate: false,
    });
  });
});

describe("shownSteps", () => {
  it("should drop «Ανανέωση» and keep the current stage", () => {
    const steps = shownSteps(relationshipSteps([opportunity()], []));
    expect(steps.map((step) => step.label)).toEqual([
      "Υποψήφιος",
      "Πρόταση",
      "Συμφωνία",
    ]);
    expect(stageOf(steps)).toBe("Πρόταση");
  });

  it("should light «Ανανέωση» as the current stage when a renewal is due", () => {
    const steps = shownSteps(relationshipSteps([], [], true));
    expect(steps.map((step) => step.state)).toEqual([
      "done",
      "done",
      "done",
      "current",
    ]);
    expect(stageOf(steps)).toBe("Ανανέωση");
  });

  it("should fall back to «Υποψήφιος» without a current step", () => {
    const steps: Step[] = [{ label: "Πρόταση", state: "done" }];
    expect(stageOf(steps)).toBe("Υποψήφιος");
  });
});

describe("currentTabOf", () => {
  const all = clientTabsFor([
    "details",
    "users",
    "opportunities",
    "agreements",
    "productions",
    "chat",
    "activities",
    "dispatches",
    "ledger",
  ]);

  it("should list the tabs of the old client page in order, with Edit last", () => {
    expect(all).toEqual([
      "overview",
      "productions",
      "invoices",
      "agreements",
      "activity",
      "details",
    ]);
  });

  it.each([
    ["overview", "overview"],
    ["summary", "overview"],
    ["opportunities", "overview"],
    ["details", "details"],
    ["edit", "details"],
    ["users", "details"],
    ["productions", "productions"],
    ["projects", "productions"],
    ["invoices", "invoices"],
    ["ledger", "invoices"],
    ["finance", "invoices"],
    ["agreements", "agreements"],
    ["contracts", "agreements"],
    ["activity", "activity"],
    ["chat", "activity"],
    ["activities", "activity"],
    ["dispatches", "activity"],
  ])("should open the tab of ?tab=%s (%s)", (param, tab) => {
    expect(currentTabOf(param, all)).toBe(tab);
  });

  it("should fall back to the overview for a missing, unknown or hidden tab", () => {
    expect(currentTabOf(undefined, all)).toBe("overview");
    expect(currentTabOf("nope", all)).toBe("overview");
    const granted = clientTabsFor(["details", "opportunities", "agreements"]);
    expect(granted).toEqual(["overview", "agreements", "details"]);
    expect(currentTabOf("ledger", granted)).toBe("overview");
    expect(currentTabOf("agreements", granted)).toBe("agreements");
  });
});
