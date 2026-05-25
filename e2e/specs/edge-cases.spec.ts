import { test, expect } from '@playwright/test';
import {
  startForm,
  fillNumber,
  selectRadio,
  checkBoxes,
  skipCheckbox,
  waitForResult,
} from './helpers';

test.describe('Edge cases', () => {
  /**
   * Spec ambiguity: Blood pressure is a single reading, but the form presents
   * it as a multi-select checkbox. It is physically impossible to be both
   * "Normal" and "Hypertensive Crisis" simultaneously.
   *
   * Decision: The evaluator uses the highest-severity selection.
   * If both "Normal" and "Hypertensive Crisis" are checked, the outcome is
   * Clinical Review (Hypertensive Crisis wins).
   */
  test('BP: Normal + Hypertensive Crisis both checked → Clinical Review (highest severity wins)', async ({
    page,
  }) => {
    await startForm(page);

    await fillNumber(page, 'input-age', 45);
    await fillNumber(page, 'input-weight', 90);
    await fillNumber(page, 'input-height', 170);

    await selectRadio(page, 'pregnant', 'No');
    await skipCheckbox(page);
    await selectRadio(page, 'hasDiabetes', 'No');

    // Screen 9 — Blood Pressure: select both Normal AND Hypertensive Crisis
    await page.getByTestId('checkbox-bloodPressure-Normal (< 120/80)').check();
    await page.getByTestId('checkbox-bloodPressure-Hypertensive Crisis (>180 / >120)').check();
    await page.getByTestId('next-btn').click();

    // Screen 10 — Medications (none)
    await skipCheckbox(page);

    // Screen 11 — Smoking
    await selectRadio(page, 'smokes', 'No');

    // Screen 12 — Alcohol
    await selectRadio(page, 'alcoholFrequency', 'Never');

    // Screen 13 — Activity
    await selectRadio(page, 'activityLevel', 'Moderate (3–4x/week)');

    // Screen 14 — Diet
    await checkBoxes(page, 'dietHabits', ['Balanced diet']);

    await waitForResult(page);
    // Hypertensive Crisis overrides Normal → Clinical Review
    await expect(page.getByTestId('outcome-clinical_review')).toBeVisible();
  });

  test('Optional review: Stage 1 Hypertension + Sedentary + High sugar → Clinical Review', async ({
    page,
  }) => {
    await startForm(page);

    await fillNumber(page, 'input-age', 40);
    await fillNumber(page, 'input-weight', 90);
    await fillNumber(page, 'input-height', 170);

    await selectRadio(page, 'pregnant', 'No');
    await skipCheckbox(page);
    await selectRadio(page, 'hasDiabetes', 'No');

    // Stage 1 Hypertension only
    await checkBoxes(page, 'bloodPressure', ['Stage 1 Hypertension (130–139 / 80–89)']);
    await skipCheckbox(page);

    await selectRadio(page, 'smokes', 'No');
    await selectRadio(page, 'alcoholFrequency', 'Never');
    await selectRadio(page, 'activityLevel', 'Sedentary');

    // High sugar intake
    await checkBoxes(page, 'dietHabits', ['High sugar intake']);

    await waitForResult(page);
    await expect(page.getByTestId('outcome-clinical_review')).toBeVisible();
  });

  test('BMI boundary: BMI = 25 is eligible (not ineligible)', async ({ page }) => {
    await startForm(page);

    // Weight 69.125kg, height 166cm → BMI ≈ 25.08
    await fillNumber(page, 'input-age', 30);
    await fillNumber(page, 'input-weight', 69.5);
    await fillNumber(page, 'input-height', 166);

    await selectRadio(page, 'pregnant', 'No');
    await skipCheckbox(page);
    await selectRadio(page, 'hasDiabetes', 'No');
    await checkBoxes(page, 'bloodPressure', ['Normal (< 120/80)']);
    await skipCheckbox(page);
    await selectRadio(page, 'smokes', 'No');
    await selectRadio(page, 'alcoholFrequency', 'Never');
    await selectRadio(page, 'activityLevel', 'Moderate (3–4x/week)');
    await checkBoxes(page, 'dietHabits', ['Balanced diet']);

    await waitForResult(page);
    await expect(page.getByTestId('outcome-eligible')).toBeVisible();
  });
});
