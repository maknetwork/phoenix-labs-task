import type { AnswerValue, Answers, FormScreen } from "./types";
import { getScreenById, FORM_SCHEMA } from "./form-definition";

export function computeBmi(weight: number, height: number): number {
  const heightInMeters = height / 100;
  return weight / (heightInMeters * heightInMeters);
}

export function resolveComputedValue(
  screen: FormScreen,
  answers: Answers,
): number {
  if (screen.compute?.formula === "bmi") {
    const weight = Number(answers.weight);
    const height = Number(answers.height);
    return computeBmi(weight, height);
  }
  throw new Error(`Unknown compute formula: ${screen.compute?.formula}`);
}

export function resolveBranch(screen: FormScreen, value: AnswerValue): string {
  if (!screen.branches) {
    return screen.next ?? "";
  }

  for (const branch of screen.branches) {
    if (branch.default) continue;

    const { condition } = branch;
    if (!condition) continue;

    const numVal = Number(value);
    const strVal = String(value);
    const arrVal = Array.isArray(value) ? value : [];

    let matched = false;
    switch (condition.operator) {
      case "<":
        matched = numVal < Number(condition.value);
        break;
      case ">":
        matched = numVal > Number(condition.value);
        break;
      case "<=":
        matched = numVal <= Number(condition.value);
        break;
      case ">=":
        matched = numVal >= Number(condition.value);
        break;
      case "==":
        matched = strVal === String(condition.value);
        break;
      case "includes":
        matched = arrVal.includes(String(condition.value));
        break;
      case "count_gte":
        matched = arrVal.length >= Number(condition.value);
        break;
    }

    if (matched) return branch.target;
  }

  const defaultBranch = screen.branches.find((b) => b.default);
  return defaultBranch?.target ?? screen.next ?? "";
}

export interface NavigationResult {
  type: "screen" | "end";
  screen?: FormScreen;
  endTarget?: string;
}

export function getNextNavigation(
  currentScreenId: string,
  value: AnswerValue,
  answers: Answers,
): NavigationResult {
  const screen = getScreenById(currentScreenId);
  if (!screen) throw new Error(`Screen not found: ${currentScreenId}`);

  let effectiveValue = value;
  if (screen.type === "computed") {
    effectiveValue = resolveComputedValue(screen, answers);
  }

  const target = resolveBranch(screen, effectiveValue);

  if (target.startsWith("end:")) {
    return { type: "end", endTarget: target };
  }

  const nextScreen = getScreenById(target);
  if (!nextScreen) throw new Error(`Target screen not found: ${target}`);

  return { type: "screen", screen: nextScreen };
}

export function getScreensInOrder(): FormScreen[] {
  return FORM_SCHEMA.screens;
}

export function getScreenIndex(screenId: string): number {
  return FORM_SCHEMA.screens.findIndex((s) => s.id === screenId);
}

export function getTotalInputScreens(): number {
  return FORM_SCHEMA.screens.filter((s) => s.type !== "computed").length;
}
