import { test, expect } from '@playwright/test';
import {
  startForm,
  fillNumber,
  selectRadio,
  checkBoxes,
  skipCheckbox,
  waitForResult,
} from './helpers';

test.describe('Happy path — Eligible result', () => {
  test('user completes all 15 screens and receives Eligible result', async ({ page }) => {
    await startForm(page);

    // Screen 1 — Age
    await fillNumber(page, 'input-age', 45);

    // Screen 2 — Weight
    await fillNumber(page, 'input-weight', 90);

    // Screen 3 — Height
    await fillNumber(page, 'input-height', 170);

    // Screen 4 — BMI computed (auto-advances)

    // Screen 5 — Pregnancy
    await selectRadio(page, 'pregnant', 'No');

    // Screen 6 — Comorbid conditions (none selected)
    await skipCheckbox(page);

    // Screen 7 — Diabetes
    await selectRadio(page, 'hasDiabetes', 'No');

    // Screen 9 — Blood Pressure (Normal)
    await checkBoxes(page, 'bloodPressure', ['Normal (< 120/80)']);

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

    // Screen 15 — Result
    await waitForResult(page);
    await expect(page.getByTestId('outcome-eligible')).toBeVisible();
    await expect(page.url()).toContain('/form/result');
  });
});
