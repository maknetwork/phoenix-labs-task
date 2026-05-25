import type { FormSchema, FormScreen } from "./types.js";

export const FORM_SCHEMA: FormSchema = {
  version: "1.0.0",
  screens: [
    {
      id: "screen-1",
      screenNumber: 1,
      prompt: "What is your age?",
      type: "number",
      key: "age",
      branches: [
        {
          condition: { operator: "<", value: 18 },
          target: "end:ineligible:underage",
        },
        {
          condition: { operator: ">", value: 75 },
          target: "end:clinical_review:age",
        },
        { default: true, target: "screen-2" },
      ],
    },
    {
      id: "screen-2",
      screenNumber: 2,
      prompt: "Enter your weight in kilograms.",
      type: "number",
      key: "weight",
      next: "screen-3",
    },
    {
      id: "screen-3",
      screenNumber: 3,
      prompt: "Enter your height in centimeters.",
      type: "number",
      key: "height",
      next: "screen-4",
    },
    {
      id: "screen-4",
      screenNumber: 4,
      type: "computed",
      key: "bmi",
      compute: {
        formula: "bmi",
        inputs: ["weight", "height"],
      },
      branches: [
        {
          condition: { operator: "<", value: 25 },
          target: "end:ineligible:bmi_too_low",
        },
        {
          condition: { operator: ">=", value: 40 },
          target: "end:clinical_review:high_bmi",
        },
        { default: true, target: "screen-5" },
      ],
    },
    {
      id: "screen-5",
      screenNumber: 5,
      prompt: "Are you currently pregnant?",
      type: "radio",
      key: "pregnant",
      options: ["Yes", "No"],
      branches: [
        {
          condition: { operator: "==", value: "Yes" },
          target: "end:ineligible:pregnancy",
        },
        { default: true, target: "screen-6" },
      ],
    },
    {
      id: "screen-6",
      screenNumber: 6,
      prompt:
        "Which chronic conditions have you been diagnosed with? (Select all that apply)",
      type: "checkbox",
      key: "comorbidConditions",
      options: [
        "Hypertension",
        "Dyslipidemia",
        "Sleep Apnea",
        "GERD",
        "Thyroid Disorder",
      ],
      next: "screen-7",
    },
    {
      id: "screen-7",
      screenNumber: 7,
      prompt: "Have you ever been diagnosed with diabetes?",
      type: "radio",
      key: "hasDiabetes",
      options: ["Yes", "No"],
      branches: [
        { condition: { operator: "==", value: "Yes" }, target: "screen-8" },
        { default: true, target: "screen-9" },
      ],
    },
    {
      id: "screen-8",
      screenNumber: 8,
      prompt: "Enter your latest HbA1c (%) result.",
      type: "number",
      key: "hba1c",
      branches: [
        {
          condition: { operator: ">", value: 9.0 },
          target: "end:ineligible:uncontrolled_diabetes",
        },
        { default: true, target: "screen-9" },
      ],
    },
    {
      id: "screen-9",
      screenNumber: 9,
      prompt:
        "Check all that apply based on your most recent blood pressure reading.",
      type: "checkbox",
      key: "bloodPressure",
      options: [
        "Normal (< 120/80)",
        "Elevated (120–129 / <80)",
        "Stage 1 Hypertension (130–139 / 80–89)",
        "Stage 2 Hypertension (≥140 / ≥90)",
        "Hypertensive Crisis (>180 / >120)",
      ],
      next: "screen-10",
    },
    {
      id: "screen-10",
      screenNumber: 10,
      prompt: "Which medications are you currently prescribed?",
      type: "checkbox",
      key: "medications",
      options: [
        "ACE inhibitors",
        "Beta blockers",
        "Statins",
        "Thyroid medication",
        "GLP-1 receptor agonist",
      ],
      branches: [
        {
          condition: { operator: "includes", value: "GLP-1 receptor agonist" },
          target: "end:clinical_review:already_on_therapy",
        },
        { default: true, target: "screen-11" },
      ],
    },
    {
      id: "screen-11",
      screenNumber: 11,
      prompt: "Do you currently smoke tobacco?",
      type: "radio",
      key: "smokes",
      options: ["Yes", "No"],
      next: "screen-12",
    },
    {
      id: "screen-12",
      screenNumber: 12,
      prompt: "How often do you consume alcohol?",
      type: "radio",
      key: "alcoholFrequency",
      options: ["Never", "Monthly", "Weekly", "Daily"],
      next: "screen-13",
    },
    {
      id: "screen-13",
      screenNumber: 13,
      prompt: "How would you describe your typical activity level?",
      type: "radio",
      key: "activityLevel",
      options: [
        "Sedentary",
        "Light (1–2x/week)",
        "Moderate (3–4x/week)",
        "Vigorous (5+/week)",
      ],
      next: "screen-14",
    },
    {
      id: "screen-14",
      screenNumber: 14,
      prompt: "Which best describes your diet? (Select all that apply)",
      type: "checkbox",
      key: "dietHabits",
      options: [
        "High sugar intake",
        "High processed foods",
        "Frequent sugary beverages",
        "High fiber diet",
        "Balanced diet",
      ],
      next: "screen-15",
    },
    {
      id: "screen-15",
      screenNumber: 15,
      type: "result",
      next: "end:final_evaluation",
    },
  ],
};

export function getScreenById(id: string): FormScreen | undefined {
  return FORM_SCHEMA.screens.find((s) => s.id === id);
}

export function getFirstScreen(): FormScreen {
  return FORM_SCHEMA.screens[0];
}
