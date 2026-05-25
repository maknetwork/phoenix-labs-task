import { test, expect } from '@playwright/test';
import { startForm, fillNumber, selectRadio, skipCheckbox, waitForResult } from './helpers';

test.describe('Terminal states', () => {
  test('Underage — age < 18 ends with Ineligible immediately', async ({ page }) => {
    await startForm(page);
    await fillNumber(page, 'input-age', 16);
    await waitForResult(page);
    await expect(page.getByTestId('outcome-ineligible')).toBeVisible();
  });

  test('Pregnancy — pregnant = Yes ends with Ineligible', async ({ page }) => {
    await startForm(page);

    await fillNumber(page, 'input-age', 30);
    await fillNumber(page, 'input-weight', 85);
    await fillNumber(page, 'input-height', 165);

    // Screen 5 — Pregnancy
    await selectRadio(page, 'pregnant', 'Yes');

    await waitForResult(page);
    await expect(page.getByTestId('outcome-ineligible')).toBeVisible();
  });

  test('Already on GLP-1 — ends with Clinical Review', async ({ page }) => {
    await startForm(page);

    await fillNumber(page, 'input-age', 40);
    await fillNumber(page, 'input-weight', 90);
    await fillNumber(page, 'input-height', 170);

    await selectRadio(page, 'pregnant', 'No');
    await skipCheckbox(page);
    await selectRadio(page, 'hasDiabetes', 'No');

    // Screen 9 — BP
    await skipCheckbox(page);

    // Screen 10 — Medications — select GLP-1
    const glp1Label = 'GLP-1 receptor agonist';
    await page.getByTestId(`checkbox-medications-${glp1Label}`).check();
    await page.getByTestId('next-btn').click();

    await waitForResult(page);
    await expect(page.getByTestId('outcome-clinical_review')).toBeVisible();
  });

  test('Uncontrolled Diabetes — HbA1c > 9.0 ends with Ineligible', async ({ page }) => {
    await startForm(page);

    await fillNumber(page, 'input-age', 50);
    await fillNumber(page, 'input-weight', 90);
    await fillNumber(page, 'input-height', 170);
    await selectRadio(page, 'pregnant', 'No');
    await skipCheckbox(page);

    // Screen 7 — Diabetes = Yes
    await selectRadio(page, 'hasDiabetes', 'Yes');

    // Screen 8 — HbA1c > 9
    await fillNumber(page, 'input-hba1c', 10.5);

    await waitForResult(page);
    await expect(page.getByTestId('outcome-ineligible')).toBeVisible();
  });
});
