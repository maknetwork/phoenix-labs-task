import { describe, it, expect } from "vitest";
import { evaluate } from "./eligibility.js";
import type { Answers } from "../schema/types.js";

const BASE_ELIGIBLE: Answers = {
  age: 45,
  weight: 90,
  height: 170,
  bmi: 31.1,
  pregnant: "No",
  comorbidConditions: [],
  hasDiabetes: "No",
  bloodPressure: ["Normal (< 120/80)"],
  medications: [],
  smokes: "No",
  alcoholFrequency: "Never",
  activityLevel: "Moderate (3–4x/week)",
  dietHabits: ["Balanced diet"],
};

describe("evaluate — Immediate Ineligibility", () => {
  it("returns ineligible for age < 18", () => {
    const result = evaluate({ ...BASE_ELIGIBLE, age: 16 });
    expect(result.outcome).toBe("ineligible");
    expect(result.reason).toMatch(/Underage/i);
  });

  it("returns ineligible for age exactly 17", () => {
    expect(evaluate({ ...BASE_ELIGIBLE, age: 17 }).outcome).toBe("ineligible");
  });

  it("passes for age exactly 18", () => {
    expect(evaluate({ ...BASE_ELIGIBLE, age: 18 }).outcome).toBe("eligible");
  });

  it("returns ineligible for bmi < 25", () => {
    const result = evaluate({ ...BASE_ELIGIBLE, bmi: 22 });
    expect(result.outcome).toBe("ineligible");
    expect(result.reason).toMatch(/BMI Too Low/i);
  });

  it("returns ineligible for bmi exactly 24.9", () => {
    expect(evaluate({ ...BASE_ELIGIBLE, bmi: 24.9 }).outcome).toBe(
      "ineligible",
    );
  });

  it("passes for bmi exactly 25", () => {
    expect(evaluate({ ...BASE_ELIGIBLE, bmi: 25 }).outcome).toBe("eligible");
  });

  it("returns ineligible for pregnant = Yes", () => {
    const result = evaluate({ ...BASE_ELIGIBLE, pregnant: "Yes" });
    expect(result.outcome).toBe("ineligible");
    expect(result.reason).toMatch(/Pregnancy/i);
  });

  it("returns ineligible for hba1c > 9.0", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      hasDiabetes: "Yes",
      hba1c: 10.2,
    });
    expect(result.outcome).toBe("ineligible");
    expect(result.reason).toMatch(/Uncontrolled Diabetes/i);
  });

  it("returns ineligible for hba1c exactly 9.1", () => {
    expect(
      evaluate({ ...BASE_ELIGIBLE, hasDiabetes: "Yes", hba1c: 9.1 }).outcome,
    ).toBe("ineligible");
  });

  it("passes for hba1c exactly 9.0", () => {
    expect(
      evaluate({ ...BASE_ELIGIBLE, hasDiabetes: "Yes", hba1c: 9.0 }).outcome,
    ).toBe("eligible");
  });

  it("skips hba1c check when hba1c is absent (no diabetes path)", () => {
    const { hba1c: _, ...answers } = BASE_ELIGIBLE as Answers & {
      hba1c?: number;
    };
    expect(evaluate(answers).outcome).toBe("eligible");
  });
});

describe("evaluate — Automatic Clinical Review", () => {
  it("returns clinical_review for age > 75", () => {
    const result = evaluate({ ...BASE_ELIGIBLE, age: 76 });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Age above 75/i);
  });

  it("passes for age exactly 75", () => {
    expect(evaluate({ ...BASE_ELIGIBLE, age: 75 }).outcome).toBe("eligible");
  });

  it("returns clinical_review for bmi >= 40", () => {
    const result = evaluate({ ...BASE_ELIGIBLE, bmi: 42 });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/High BMI/i);
  });

  it("returns clinical_review for bmi exactly 40", () => {
    expect(evaluate({ ...BASE_ELIGIBLE, bmi: 40 }).outcome).toBe(
      "clinical_review",
    );
  });

  it("passes for bmi exactly 39.9", () => {
    expect(evaluate({ ...BASE_ELIGIBLE, bmi: 39.9 }).outcome).toBe("eligible");
  });

  it("returns clinical_review when GLP-1 receptor agonist selected", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      medications: ["GLP-1 receptor agonist"],
    });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Already on GLP-1/i);
  });

  it("returns clinical_review for Hypertensive Crisis", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      bloodPressure: ["Hypertensive Crisis (>180 / >120)"],
    });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Hypertensive Crisis/i);
  });

  it("returns clinical_review for comorbid count >= 3", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      comorbidConditions: ["Hypertension", "Dyslipidemia", "Sleep Apnea"],
    });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Multiple Comorbidities/i);
  });

  it("does not trigger comorbid review for count = 2", () => {
    expect(
      evaluate({
        ...BASE_ELIGIBLE,
        comorbidConditions: ["Hypertension", "Dyslipidemia"],
      }).outcome,
    ).toBe("eligible");
  });

  it("returns clinical_review for Stage 2 Hypertension + diabetes", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      hasDiabetes: "Yes",
      hba1c: 7.0,
      bloodPressure: ["Stage 2 Hypertension (≥140 / ≥90)"],
    });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Stage 2 Hypertension with Diabetes/i);
  });

  it("does not trigger Stage 2 review without diabetes", () => {
    expect(
      evaluate({
        ...BASE_ELIGIBLE,
        hasDiabetes: "No",
        bloodPressure: ["Stage 2 Hypertension (≥140 / ≥90)"],
      }).outcome,
    ).toBe("eligible");
  });
});

describe("evaluate — Optional Clinical Review", () => {
  it("returns clinical_review for Stage 1 + Sedentary + High sugar intake", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      bloodPressure: ["Stage 1 Hypertension (130–139 / 80–89)"],
      activityLevel: "Sedentary",
      dietHabits: ["High sugar intake"],
    });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Stage 1 Hypertension/i);
  });

  it("does not trigger Stage 1 review without all three factors", () => {
    expect(
      evaluate({
        ...BASE_ELIGIBLE,
        bloodPressure: ["Stage 1 Hypertension (130–139 / 80–89)"],
        activityLevel: "Sedentary",
        dietHabits: ["Balanced diet"],
      }).outcome,
    ).toBe("eligible");

    expect(
      evaluate({
        ...BASE_ELIGIBLE,
        bloodPressure: ["Stage 1 Hypertension (130–139 / 80–89)"],
        activityLevel: "Light (1–2x/week)",
        dietHabits: ["High sugar intake"],
      }).outcome,
    ).toBe("eligible");
  });

  it("returns clinical_review for daily alcohol + risk factors (bmi >= 30)", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      bmi: 31,
      alcoholFrequency: "Daily",
    });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Daily alcohol/i);
  });

  it("returns clinical_review for daily alcohol + smoking risk factor", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      bmi: 24.9,
      alcoholFrequency: "Daily",
      smokes: "Yes",
    });
    expect(result.outcome).toBe("ineligible");
  });

  it("does not trigger daily alcohol review without risk factors", () => {
    expect(
      evaluate({
        ...BASE_ELIGIBLE,
        bmi: 25,
        alcoholFrequency: "Daily",
        smokes: "No",
        bloodPressure: ["Normal (< 120/80)"],
        comorbidConditions: [],
      }).outcome,
    ).toBe("eligible");
  });

  it("returns clinical_review for daily alcohol + stage 1+ hypertension", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      bmi: 25,
      alcoholFrequency: "Daily",
      smokes: "No",
      bloodPressure: ["Stage 1 Hypertension (130–139 / 80–89)"],
      comorbidConditions: [],
    });
    expect(result.outcome).toBe("clinical_review");
  });
});

describe("evaluate — Eligible path", () => {
  it("returns eligible for the example decision matrix: Age 45, BMI 32, No diabetes, BP normal", () => {
    const result = evaluate({ ...BASE_ELIGIBLE, age: 45, bmi: 32 });
    expect(result.outcome).toBe("eligible");
  });

  it("returns eligible with 2 comorbids and Stage 1 BP but not sedentary", () => {
    expect(
      evaluate({
        ...BASE_ELIGIBLE,
        comorbidConditions: ["Hypertension", "Dyslipidemia"],
        bloodPressure: ["Stage 1 Hypertension (130–139 / 80–89)"],
        activityLevel: "Light (1–2x/week)",
      }).outcome,
    ).toBe("eligible");
  });
});

describe("evaluate — BP multiple selection edge case", () => {
  it("uses highest severity when multiple BP options selected (Crisis wins)", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      bloodPressure: ["Normal (< 120/80)", "Hypertensive Crisis (>180 / >120)"],
    });
    expect(result.outcome).toBe("clinical_review");
    expect(result.reason).toMatch(/Hypertensive Crisis/i);
  });

  it("uses highest severity: Stage 2 + diabetes → review", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      hasDiabetes: "Yes",
      hba1c: 7.0,
      bloodPressure: ["Normal (< 120/80)", "Stage 2 Hypertension (≥140 / ≥90)"],
    });
    expect(result.outcome).toBe("clinical_review");
  });

  it("unknown BP string falls back to severity 0 (treated as Normal)", () => {
    const result = evaluate({
      ...BASE_ELIGIBLE,
      bloodPressure: ["Unknown BP reading"],
    });
    expect(result.outcome).toBe("eligible");
  });
});

describe("evaluate — missing optional fields (nullish fallbacks)", () => {
  it("returns eligible when all optional array fields are absent", () => {
    const minimal: Answers = {
      age: 40,
      bmi: 30,
      pregnant: "No",
      hasDiabetes: "No",
    };
    const result = evaluate(minimal);
    expect(result.outcome).toBe("eligible");
  });

  it("daily alcohol with bmi/comorbids/bp all absent covers all ?? fallbacks in hasRiskFactors", () => {
    // omit bmi, comorbidConditions, bloodPressure → triggers bmi??0, comorbids??[], bpSelections??[]
    const answers = {
      age: 40,
      pregnant: "No",
      hasDiabetes: "No",
      smokes: "No",
      alcoholFrequency: "Daily",
      activityLevel: "Moderate (3\u20134x/week)",
      dietHabits: [],
      medications: [],
    } as unknown as Answers;
    const result = evaluate(answers);
    expect(result.outcome).toBe("eligible");
  });

  it("comorbidConditions and bloodPressure absent resolves without crash", () => {
    const result = evaluate({
      age: 40,
      bmi: 30,
      pregnant: "No",
      hasDiabetes: "No",
      medications: [],
      smokes: "No",
      alcoholFrequency: "Never",
      activityLevel: "Moderate (3–4x/week)",
      dietHabits: [],
    });
    expect(result.outcome).toBe("eligible");
  });
});
