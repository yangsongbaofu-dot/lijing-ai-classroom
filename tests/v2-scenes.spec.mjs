import { expect, test } from '@playwright/test';

test('ten-second opening supports global pause, skip and replay', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await expect(page.locator('#opening-canvas')).toBeVisible();
  await expect(page.locator('#opening-skip')).toBeVisible();
  await page.clock.runFor(2600);
  const timestamp = await page.locator('#launch-clock').textContent();
  expect(timestamp).not.toBe('00 / 10');
  await page.locator('#motion-pause').click();
  await page.clock.runFor(3000);
  await expect(page.locator('#launch-clock')).toHaveText(timestamp);
  await page.locator('#motion-pause').click();
  await page.clock.runFor(8000);
  await expect(page.locator('#opening-replay')).toBeVisible();
  await expect(page.locator('#launch-clock')).toHaveText('10 / 10');
  await page.locator('#opening-replay').click();
  await expect(page.locator('#opening-skip')).toBeVisible();
  await page.locator('#opening-skip').click();
  await expect(page.locator('#hero-start')).toBeVisible();
  await page.locator('#hero-start').click();
  await expect(page.locator('#progress')).toHaveJSProperty('value', 2);
});

test('tool ecosystem exposes six keyboard-operable cases', async ({ page }) => {
  await page.goto('./#tool-map');
  const buttons = page.locator('#tool-orbit [data-tool]');
  const detail = page.locator('#tool-map-detail');
  const titles = new Set();
  await expect(buttons).toHaveCount(6);
  for (let i = 0; i < 6; i += 1) {
    const button = buttons.nth(i);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(detail.getByRole('heading', { level: 3 })).toBeVisible();
    titles.add(await detail.getByRole('heading', { level: 3 }).textContent());
  }
  expect(titles.size).toBe(6);
});

test('comparison types seven segments and reveals both classroom samples at the end', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#prompt-compare');
  const play = page.locator('#prompt-play');
  await play.click();
  await page.clock.runFor(2450);
  await expect(page.locator('#prompt-count')).toHaveText('02 / 07');
  await play.click();
  await page.clock.runFor(1800);
  await expect(page.locator('#prompt-count')).toHaveText('02 / 07');
  await play.click();
  await page.clock.runFor(6500);
  await expect(page.locator('#prompt-count')).toHaveText('07 / 07');
  await expect(page.locator('#prompt-basic-result')).toBeVisible();
  await expect(page.locator('#prompt-pro-result')).toBeVisible();
  await expect(page.locator('#prompt-pro-result mark').first()).toBeVisible();
});

test('prompt anatomy offers seven distinct interactive fields', async ({ page }) => {
  await page.goto('./#prompt-structure');
  const fields = page.locator('#prompt-fields [data-field]');
  await expect(fields).toHaveCount(7);
  for (const field of await fields.all()) {
    await field.click();
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('aria-expanded', 'true');
  }
});

test('Agent workbench contains eight connected states and final delivery', async ({ page }) => {
  await page.goto('./#agent-flow');
  const pipeline = page.locator('#agent-pipeline [data-pipeline]');
  await expect(pipeline).toHaveCount(8);
  await page.locator('#workflow-steps [data-step="4"]').click();
  await expect(page.locator('#agent-artifact')).toContainText('海报');
  await page.locator('#workflow-steps [data-step="6"]').click();
  await expect(page.locator('#agent-artifact')).toContainText('最终交付');
  await expect(pipeline.last()).toHaveAttribute('data-state', 'current');
  await expect(page.locator('#workflow-next')).toBeDisabled();
});

test('summary repeats the convergence and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#summary');
  const completion = () => page.locator('#conclusion').evaluate(element => element.style.getPropertyValue('--complete'));
  await expect.poll(completion).toBe('1');
  await page.locator('#summary-replay').click();
  await expect.poll(completion).toBe('1');
});
