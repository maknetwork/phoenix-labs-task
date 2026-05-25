import type { Answers, EvaluationResult } from "../schema/types";

const BP_SEVERITY: Record<string, number> = {
  "Normal (< 120/80)": 0,
  "Elevated (120–129 / <80)": 1,
  "Stage 1 Hypertension (130–139 / 80–89)": 2,
  "Stage 2 Hypertension (≥140 / ≥90)": 3,
  "Hypertensive Crisis (>180 / >120)": 4,
};

function getHighestBPSeverity(selections: string[]): number {
  return selections.reduce(
    (max, sel) => Math.max(max, BP_SEVERITY[sel] ?? 0),
    0,
  );
}

function hasRiskFactors(answers: Answers): boolean {
  const bmi = Number(answers.bmi ?? 0);
  const smokes = answers.smokes === "Yes";
  const comorbids = (answers.comorbidConditions as string[] | undefined) ?? [];
  const bpSelections = (answers.bloodPressure as string[] | undefined) ?? [];
  const bpSeverity = getHighestBPSeverity(bpSelections);

  return bmi >= 30 || smokes || bpSeverity >= 2 || comorbids.length >= 2;
}

export function evaluate(answers: Answers): EvaluationResult {
  const age = Number(answers.age);
  const bmi = Number(answers.bmi);
  const pregnant = answers.pregnant;
  const hba1c = answers.hba1c !== undefined ? Number(answers.hba1c) : null;
  const hasDiabetes = answers.hasDiabetes === "Yes";
  const comorbids = (answers.comorbidConditions as string[] | undefined) ?? [];
  const bpSelections = (answers.bloodPressure as string[] | undefined) ?? [];
  const medications = (answers.medications as string[] | undefined) ?? [];
  const alcoholFrequency = answers.alcoholFrequency as string | undefined;
  const activityLevel = answers.activityLevel as string | undefined;
  const dietHabits = (answers.dietHabits as string[] | undefined) ?? [];

  const bpSeverity = getHighestBPSeverity(bpSelections);

  // ── Immediate Ineligibility ──────────────────────────────────────────────

  if (age < 18) {
    return {
      outcome: "ineligible",
      reason: "Underage — applicants must be 18 or older.",
    };
  }

  if (bmi < 25) {
    return {
      outcome: "ineligible",
      reason: "BMI Too Low — a BMI of 25 or above is required.",
    };
  }

  if (pregnant === "Yes") {
    return {
      outcome: "ineligible",
      reason:
        "Pregnancy Contraindication — GLP-1 therapy is contraindicated during pregnancy.",
    };
  }

  if (hba1c !== null && hba1c > 9.0) {
    return {
      outcome: "ineligible",
      reason:
        "Uncontrolled Diabetes — HbA1c above 9.0% indicates uncontrolled diabetes.",
    };
  }

  // ── Automatic Clinical Review ─────────────────────────────────────────────

  if (age > 75) {
    return {
      outcome: "clinical_review",
      reason: "Age above 75 — clinical review required before prescribing.",
    };
  }

  if (bmi >= 40) {
    return {
      outcome: "clinical_review",
      reason: "High BMI (≥40) — clinical supervision required.",
    };
  }

  if (medications.includes("GLP-1 receptor agonist")) {
    return {
      outcome: "clinical_review",
      reason:
        "Already on GLP-1 Therapy — review current treatment plan before initiating a new prescription.",
    };
  }

  if (bpSeverity === 4) {
    return {
      outcome: "clinical_review",
      reason: "Hypertensive Crisis — urgent clinical evaluation required.",
    };
  }

  if (comorbids.length >= 3) {
    return {
      outcome: "clinical_review",
      reason: "Multiple Comorbidities (≥3) — clinical review required.",
    };
  }

  if (hasDiabetes && bpSeverity === 3) {
    return {
      outcome: "clinical_review",
      reason:
        "Stage 2 Hypertension with Diabetes — combined risk requires clinical review.",
    };
  }

  // ── Optional Clinical Review ──────────────────────────────────────────────

  if (
    bpSeverity === 2 &&
    activityLevel === "Sedentary" &&
    dietHabits.includes("High sugar intake")
  ) {
    return {
      outcome: "clinical_review",
      reason:
        "Stage 1 Hypertension combined with sedentary lifestyle and high sugar diet — clinical review recommended.",
    };
  }

  if (alcoholFrequency === "Daily" && hasRiskFactors(answers)) {
    return {
      outcome: "clinical_review",
      reason:
        "Daily alcohol use combined with elevated risk factors — clinical review recommended.",
    };
  }

  // ── Eligible ─────────────────────────────────────────────────────────────

  return {
    outcome: "eligible",
    reason:
      "All screening criteria met — eligible for GLP-1 therapy consideration.",
  };
}
