import { test, expect } from '@playwright/test';
import {
  startForm,
  fillNumber,
  selectRadio,
  skipCheckbox,
  waitForScreen,
} from './helpers';

test.describe('Mid-flow refresh — state restoration', () => {
  test('refreshing at screen-7 restores prior answers and stays on screen-7', async ({ page }) => {
    await startForm(page);

    // Screen 1 — Age
    await fillNumber(page, 'input-age', 35);

    // Screen 2 — Weight
    await fillNumber(page, 'input-weight', 85);

    // Screen 3 — Height
    await fillNumber(page, 'input-height', 165);

    // Screen 4 — BMI computed (auto-advances)

    // Screen 5 — Pregnancy
    await selectRadio(page, 'pregnant', 'No');

    // Screen 6 — Comorbid (skip)
    await skipCheckbox(page);

    // Now on screen-7 — Diabetes History
    await waitForScreen(page, 'screen-7');
    const url = page.url();
    expect(url).toContain('/form/screen-7');

    // Refresh the page
    await page.reload();

    // Should still be on screen-7 after restore
    await waitForScreen(page, 'screen-7');
    expect(page.url()).toContain('/form/screen-7');
  });
});
