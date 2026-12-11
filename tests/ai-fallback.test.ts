import { describe, expect, it } from "vitest";
import { CANDIDATE_PRESETS } from "@/lib/data/seed";
import { parseCandidateFallback, parseLeaveFallback } from "@/lib/ai/fallback";

describe("deterministic AI fallback parsers (EN & RO)", () => {
  it("parses all 3 candidate presets cleanly", () => {
    const andrei = parseCandidateFallback(CANDIDATE_PRESETS[0].rawText);
    expect(andrei.fullName).toBe("Andrei Munteanu");
    expect(andrei.department).toBe("Engineering");
    expect(andrei.monthlySalaryEur).toBe(2800);
    expect(andrei.startDate).toBe("2026-09-01");
    expect(andrei.email).toBe("andrei.munteanu@nordicsoft.md");

    const andreiRo = parseCandidateFallback(CANDIDATE_PRESETS[0].rawTextRo ?? "");
    expect(andreiRo.fullName).toBe("Andrei Munteanu");
    expect(andreiRo.department).toBe("Engineering");
    expect(andreiRo.monthlySalaryEur).toBe(2800);
    expect(andreiRo.startDate).toBe("2026-09-01");

    const maria = parseCandidateFallback(CANDIDATE_PRESETS[1].rawText);
    expect(maria.fullName).toBe("Maria Cazacu");
    expect(maria.department).toBe("Sales & Growth");
    expect(maria.monthlySalaryEur).toBe(1950);
    expect(maria.contractType).toBe("Full-Time CIM");
    expect(maria.skills).not.toContain("Go");

    const singleLine = parseCandidateFallback(
      "Maria Popescu, Go & PostgreSQL Engineer, 2800 EUR, start 2026-09-01"
    );
    expect(singleLine.fullName).toBe("Maria Popescu");
    expect(singleLine.skills).toContain("Go");

    const roCv = parseCandidateFallback(`Nume complet: Ion Cebotari
Rol: Specialist Vânzări B2B
Departament: Vânzări
Salariu dorit: 1850 euro
Disponibil din: 15 septembrie
Contract: Normă întreagă
Competențe: HubSpot, Google Ads, Negociere`);
    expect(roCv.fullName).toBe("Ion Cebotari");
    expect(roCv.department).toBe("Sales & Growth");
    expect(roCv.monthlySalaryEur).toBe(1850);
    expect(roCv.startDate).toBe("2026-09-15");
    expect(roCv.contractType).toBe("Full-Time CIM");
    expect(roCv.skills).toContain("HubSpot");
    expect(roCv.skills).not.toContain("Go");

    const bogdan = parseCandidateFallback(CANDIDATE_PRESETS[2].rawText);
    expect(bogdan.fullName).toBe("Bogdan Vieru");
    expect(bogdan.department).toBe("Operations & Finance");
    expect(bogdan.monthlySalaryEur).toBe(1250);
  });

  it("parses English and Romanian natural-language leave requests and slash commands", () => {
    const enConflict = parseLeaveFallback(
      "Need annual leave Aug 10 - Aug 14 for a family trip"
    );
    expect(enConflict.startDate).toBe("2026-08-10");
    expect(enConflict.endDate).toBe("2026-08-14");
    expect(enConflict.leaveType).toBe("annual");

    const roConflict = parseLeaveFallback(
      "Vreau concediu anual 10-14 august pentru o călătorie cu familia"
    );
    expect(roConflict.startDate).toBe("2026-08-10");
    expect(roConflict.endDate).toBe("2026-08-14");
    expect(roConflict.leaveType).toBe("annual");

    const roSlash = parseLeaveFallback(
      "/concediu 21-23 septembrie 3 zile libere pentru treburi personale"
    );
    expect(roSlash.startDate).toBe("2026-09-21");
    expect(roSlash.endDate).toBe("2026-09-23");

    const medical = parseLeaveFallback("Sick leave Sept 2 for 2 days");
    expect(medical.leaveType).toBe("medical");
    expect(medical.startDate).toBe("2026-09-02");
    expect(medical.endDate).toBe("2026-09-03");
  });
});
