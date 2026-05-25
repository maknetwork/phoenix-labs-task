import { type Page } from '@playwright/test';

export async function fillNumber(page: Page, testId: string, value: number) {
  await page.getByTestId(testId).fill(String(value));
  await page.getByTestId('next-btn').click();
}

export async function selectRadio(page: Page, fieldKey: string, option: string) {
  await page.getByTestId(`radio-${fieldKey}-${option}`).check();
  await page.getByTestId('next-btn').click();
}

export async function checkBoxes(page: Page, fieldKey: string, options: string[]) {
  for (const option of options) {
    await page.getByTestId(`checkbox-${fieldKey}-${option}`).check();
  }
  await page.getByTestId('next-btn').click();
}

export async function skipCheckbox(page: Page) {
  await page.getByTestId('next-btn').click();
}

export async function waitForScreen(page: Page, screenId: string) {
  await page.waitForSelector(`[data-testid="screen-${screenId}"]`, { timeout: 10_000 });
}

export async function waitForResult(page: Page) {
  await page.waitForSelector('[data-testid="result-screen"]', { timeout: 10_000 });
}

export async function startForm(page: Page) {
  await page.goto('/');
  await page.getByTestId('start-btn').click();
  await waitForScreen(page, 'screen-1');
}
