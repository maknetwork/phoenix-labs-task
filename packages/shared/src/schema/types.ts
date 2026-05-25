export type ScreenType =
  | "number"
  | "radio"
  | "checkbox"
  | "computed"
  | "result";

export type OutcomeType = "eligible" | "ineligible" | "clinical_review";

export type EndTarget =
  | "end:ineligible:underage"
  | "end:ineligible:bmi_too_low"
  | "end:ineligible:pregnancy"
  | "end:ineligible:uncontrolled_diabetes"
  | "end:clinical_review:age"
  | "end:clinical_review:high_bmi"
  | "end:clinical_review:already_on_therapy"
  | "end:final_evaluation";

export type ScreenTarget = `screen-${number}`;

export interface Condition {
  operator: "<" | ">" | "<=" | ">=" | "==" | "includes" | "count_gte";
  value: number | string | string[];
}

export interface Branch {
  condition?: Condition;
  default?: true;
  target: ScreenTarget | EndTarget;
}

export interface ComputeConfig {
  formula: "bmi";
  inputs: string[];
}

export interface FormScreen {
  id: string;
  screenNumber: number;
  prompt?: string;
  type: ScreenType;
  key?: string;
  options?: string[];
  compute?: ComputeConfig;
  branches?: Branch[];
  next?: ScreenTarget | EndTarget;
}

export interface FormSchema {
  version: string;
  screens: FormScreen[];
}

export interface EvaluationResult {
  outcome: OutcomeType;
  reason: string;
}

export type AnswerValue = number | string | string[];

export type Answers = Record<string, AnswerValue>;
