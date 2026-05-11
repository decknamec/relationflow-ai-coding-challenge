import { describe, expect, it } from "vitest";

import type {
  Answer,
  EvidenceChunk,
  Source,
  ViewerContext
} from "@/data/types";
import { canUseEvidence, canViewSource, resolveCitations } from "@/lib/citations";

const baseViewer: ViewerContext = {
  userId: "u_test",
  displayName: "Test Viewer",
  workspaceId: "acme",
  role: "member",
  isInternalEmployee: false,
  region: "us",
  groups: ["hr"]
};

const baseSource: Source = {
  id: "src_test",
  title: "Test Source",
  workspaceId: "acme",
  visibility: "workspace",
  status: "active",
  region: "global",
  classification: "standard",
  requiredGroups: ["hr"],
  ownerTeam: "Test Team",
  updatedAt: "2026-04-01"
};

const baseEvidence: EvidenceChunk = {
  id: "ev_test",
  sourceId: "src_test",
  excerpt: "Visible excerpt.",
  status: "verified",
  updatedAt: "2026-04-01",
  validFrom: "2026-01-01"
};

const asOf = "2026-05-01";

describe("canViewSource region rules", () => {
  it("rejects sources whose region does not match the viewer", () => {
    expect(canViewSource({ ...baseSource, region: "eu" }, baseViewer)).toBe(false);
  });

  it("allows global sources regardless of viewer region", () => {
    expect(
      canViewSource({ ...baseSource, region: "global" }, { ...baseViewer, region: "eu" })
    ).toBe(true);
  });
});

describe("canViewSource required-groups rules", () => {
  it("rejects when the viewer is missing any required group", () => {
    expect(
      canViewSource({ ...baseSource, requiredGroups: ["hr", "finance"] }, baseViewer)
    ).toBe(false);
  });

  it("allows the source when the viewer holds every required group", () => {
    expect(
      canViewSource(
        { ...baseSource, requiredGroups: ["hr", "finance"] },
        { ...baseViewer, groups: ["hr", "finance"] }
      )
    ).toBe(true);
  });
});

describe("canUseEvidence time-window rules", () => {
  it("rejects evidence whose validFrom is after asOf", () => {
    expect(
      canUseEvidence({ ...baseEvidence, validFrom: "2026-05-15" }, baseSource, baseViewer, asOf)
    ).toBe(false);
  });

  it("rejects evidence whose validUntil is before asOf", () => {
    expect(
      canUseEvidence({ ...baseEvidence, validUntil: "2025-12-31" }, baseSource, baseViewer, asOf)
    ).toBe(false);
  });

  it("treats validFrom equal to asOf as valid (inclusive)", () => {
    expect(
      canUseEvidence({ ...baseEvidence, validFrom: asOf }, baseSource, baseViewer, asOf)
    ).toBe(true);
  });

  it("treats validUntil equal to asOf as valid (inclusive)", () => {
    expect(
      canUseEvidence({ ...baseEvidence, validUntil: asOf }, baseSource, baseViewer, asOf)
    ).toBe(true);
  });
});

describe("resolveCitations redaction behaviour", () => {
  const answer: Answer = {
    id: "ans_redact",
    asOf,
    body: "{{ev_test}}",
    evidence: [{ evidenceId: "ev_test", confidence: "high" }]
  };

  const secretEvidence: EvidenceChunk = {
    ...baseEvidence,
    excerpt: "Use the temporary root token for emergency access.",
    redactions: [
      {
        text: "temporary root token",
        replacement: "[redacted credential]",
        visibleToGroups: ["security"]
      }
    ]
  };

  it("replaces restricted terms when the viewer lacks the visible group", () => {
    const resolution = resolveCitations(answer, [secretEvidence], [baseSource], baseViewer);
    expect(resolution.citations[0].evidence[0].excerpt).toBe(
      "Use the [redacted credential] for emergency access."
    );
  });

  it("keeps the original excerpt when the viewer holds a visible group", () => {
    const resolution = resolveCitations(answer, [secretEvidence], [baseSource], {
      ...baseViewer,
      groups: ["hr", "security"]
    });
    expect(resolution.citations[0].evidence[0].excerpt).toBe(
      "Use the temporary root token for emergency access."
    );
  });
});

describe("resolveCitations unavailable accounting", () => {
  const visible: EvidenceChunk = { ...baseEvidence, id: "ev_visible" };
  const stale: EvidenceChunk = { ...baseEvidence, id: "ev_stale", status: "stale" };

  const answer: Answer = {
    id: "ans_mixed",
    asOf,
    body: "{{ev_visible}} {{ev_stale}} {{ev_missing}}",
    evidence: [
      { evidenceId: "ev_visible", confidence: "high" },
      { evidenceId: "ev_stale", confidence: "low" },
      { evidenceId: "ev_missing", confidence: "low" }
    ]
  };

  it("counts missing and stale references without surfacing them", () => {
    const resolution = resolveCitations(answer, [visible, stale], [baseSource], baseViewer);

    expect(resolution.citations).toHaveLength(1);
    expect(resolution.citations[0].evidence.map((e) => e.id)).toEqual(["ev_visible"]);
    expect(resolution.unavailableCount).toBe(2);
    expect(resolution.evidenceToCitationNumber).toEqual({ ev_visible: 1 });
  });
});
