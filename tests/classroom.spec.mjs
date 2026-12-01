import { expect, test } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const viewports = [
  { name: 'projector-full-hd', width: 1920, height: 1080 },
  { name: 'projector-hd', width: 1366, height: 768 },
  { name: 'laptop', width: 1440, height: 900 },
  { name: 'tablet-portrait', width: 820, height: 1180 },
  { name: 'phone-portrait', width: 390, height: 844 },
  { name: 'small-phone', width: 360, height: 640 },
];

const currentSlide = page => page.locator('#stage h1');
const next = page => page.getByRole('button', { name: '下一页', exact: true });
const previous = page => page.getByRole('button', { name: '上一页', exact: true });

test('the public entry serves the Chinese classroom directly with no runtime dependencies', async ({ page }) => {
  const failures = [];
  const runtimeRequests = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') failures.push(message.text());
  });
  page.on('request', request => {
    if (request.resourceType() !== 'document' && !request.url().startsWith('data:')) runtimeRequests.push(request.url());
  });

  const response = await page.goto('./', { waitUntil: 'networkidle' });
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/丽景社区/);
  await expect(page.locator('html')).toHaveAttribute('lang', /^zh/);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  expect(failures).toEqual([]);
  expect(runtimeRequests).toEqual([]);
});

test('an isolated HTML copy opens and navigates with the browser offline', async ({ context, page }) => {
  const dir = await mkdtemp(join(tmpdir(), 'lijing-classroom-'));
  try {
    const file = join(dir, 'classroom.html');
    await copyFile(new URL('../index.html', import.meta.url), file);
    await context.setOffline(true);
    const requests = [];
    page.on('request', request => {
      if (request.resourceType() !== 'document') requests.push(request.url());
    });

    await page.goto(pathToFileURL(file).href);
    await expect(page).toHaveTitle(/丽景社区/);
    const previousURL = page.url();
    await page.keyboard.press('ArrowRight');
    await expect(page).not.toHaveURL(previousURL);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    expect(requests).toEqual([]);
  } finally {
    await page.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('the opening slide and navigation meet automated WCAG A and AA checks', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('./');
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target.join(' > ')) }))).toEqual([]);
});

test('interactive instruction screens have accessible labels and contrast', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Accessibility rule audit runs on Chromium.');
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const slide of ['tool-quiz', 'prompt-compare', 'prompt-lab', 'agent-flow', 'checkpoint']) {
    await page.goto(`./#${slide}`);
    if (slide === 'prompt-compare') await page.getByRole('button', { name: '揭晓两种输出' }).click();
    const { violations } = await new AxeBuilder({ page })
      .include('#stage')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target.join(' > ')) })), slide).toEqual([]);
  }
});

test('mouse, arrow keys, and space advance the page count and progress and stop at both ends', async ({ page }) => {
  await page.goto('./');
  await expect(previous(page)).toBeDisabled();
  await expect(page.locator('#progress')).toHaveJSProperty('value', 1);
  const firstTitle = await currentSlide(page).textContent();
  await next(page).click();
  await expect(currentSlide(page)).not.toHaveText(firstTitle);
  await expect(page.locator('#progress')).toHaveJSProperty('value', 2);
  await page.locator('#stage').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#progress')).toHaveJSProperty('value', 3);
  await page.keyboard.press('Space');
  await expect(page.locator('#progress')).toHaveJSProperty('value', 4);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#progress')).toHaveJSProperty('value', 3);

  for (let slide = 4; slide <= 15; slide += 1) await next(page).click();
  await expect(page.locator('#progress')).toHaveJSProperty('value', 15);
  await expect(page.locator('#page-count')).toHaveText(/15\s*\/\s*15/);
  await expect(next(page)).toBeDisabled();
  await previous(page).click();
  await expect(page.locator('#progress')).toHaveJSProperty('value', 14);
});

test('chapter navigation exposes all four time allocations and jumps to the selection', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: '章节', exact: true }).click();
  const toc = page.getByRole('dialog', { name: '章节与课时' });
  await expect(toc).toBeVisible();
  await expect(toc).toContainText(/12\s*分钟/);
  await expect(toc).toContainText(/15\s*分钟/);
  await expect(toc).toContainText(/3\s*分钟/);
  await toc.getByRole('button', { name: /对话.*Skill.*Agent/ }).click();
  await expect(toc).toBeHidden();
  await expect(page.locator('#current-chapter')).toContainText(/Skill.*Agent/);
  await expect(page.locator('#current-chapter')).toContainText(/15/);
});

test('classroom countdown starts, pauses on the current time, and resets to 45 minutes', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await page.getByRole('button', { name: /^课堂计时/ }).click();
  const timer = page.getByRole('dialog', { name: '课堂倒计时' });
  const display = timer.getByRole('timer');
  await expect(display).toHaveText('45:00');
  await timer.getByRole('button', { name: '开始' }).click();
  await page.clock.runFor(2200);
  await expect(display).toHaveText('44:58');
  await expect(page.locator('#timer-chip')).toHaveText('44:58');
  await timer.getByRole('button', { name: '暂停' }).click();
  const paused = await display.textContent();
  await page.clock.runFor(5000);
  await expect(display).toHaveText(paused);
  await timer.getByRole('button', { name: '重置' }).click();
  await expect(display).toHaveText('45:00');
  await expect(timer.getByRole('button', { name: '开始' })).toBeEnabled();
});

test('presenter notes open privately in a synchronized second window', async ({ page, context }) => {
  await page.goto('./');
  await page.getByRole('button', { name: '讲者备注', exact: true }).click();
  const notes = page.getByRole('dialog', { name: '讲者备注' });
  await expect(notes).toBeVisible();
  await expect(page.locator('#notes-content')).toContainText(/讲解|讲稿/);
  await expect(page.locator('#notes-content')).toContainText(/操作/);
  await expect(page.locator('#notes-content')).toContainText(/过渡/);
  const opened = context.waitForEvent('page');
  await notes.getByRole('button', { name: '在独立窗口打开' }).click();
  const presenter = await opened;
  await expect(presenter.locator('#presenter')).toBeVisible();
  await expect(presenter.locator('#presenter-content')).toContainText(await currentSlide(page).textContent());
  if (await notes.isVisible()) await notes.getByRole('button', { name: '关闭备注' }).click();
  await next(page).click();
  await expect(presenter.locator('#presenter-content')).toContainText(await currentSlide(page).textContent());
  await presenter.getByRole('button', { name: '下一页' }).click();
  await expect(page.locator('#progress')).toHaveJSProperty('value', 3);
  await presenter.close();
});

test('the fullscreen control enters or announces its supported fallback', async ({ page }) => {
  await page.goto('./');
  const control = page.getByRole('button', { name: '全屏', exact: true });
  await control.click();
  await expect.poll(async () => await page.evaluate(() => !!document.fullscreenElement)
    || await page.getByRole('button', { name: /退出.*全屏/ }).count() > 0
    || /全屏/.test(await page.locator('#deck-status').textContent())).toBe(true);
  if (await page.evaluate(() => !!document.fullscreenElement)) {
    const exit = page.getByRole('button', { name: '退出全屏' });
    await expect(exit).toHaveText('退出全屏');
    await expect(exit.locator('svg')).toHaveCount(1);
    await exit.click();
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  }
});

test('the deck honors OS reduced motion and lets residents toggle it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const control = page.getByRole('button', { name: /动画|动态效果/ });
  await expect(control).toHaveAttribute('aria-pressed', 'true');
  const runningAnimations = () => page.locator('#stage').evaluate(node => node.getAnimations({ subtree: true }).filter(animation => {
    const timing = animation.effect?.getTiming();
    return timing?.duration > 50 && animation.playState === 'running';
  }).length);
  expect(await runningAnimations()).toBe(0);
  await control.click();
  await expect(control).toHaveAttribute('aria-pressed', 'false');
  await control.click();
  await expect(control).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
});

test('mobile footer navigation brings the next slide heading into view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#prompt-lab');
  await next(page).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await next(page).click();
  await expect(page.locator('#progress')).toHaveJSProperty('value', 10);
  await expect(currentSlide(page)).toBeInViewport({ ratio: 1 });
});

test('prepared prompt comparison keeps both example results revealable and clearly labelled', async ({ page }) => {
  await page.goto('./#prompt-compare');
  const sampleResults = page.locator('.result-reveal');
  await expect(sampleResults).toHaveCount(2);
  await expect(sampleResults.first()).toBeHidden();
  const control = page.getByRole('button', { name: '揭晓两种输出' });
  await control.click();
  await expect(sampleResults.first()).toBeVisible();
  await expect(sampleResults.last()).toBeVisible();
  await expect(sampleResults.first()).toContainText(/模拟输出/);
  await expect(sampleResults.last()).toContainText(/日期待确认/);
  await expect(sampleResults.last()).toContainText(/服务台/);
  await page.getByRole('button', { name: '收起输出' }).click();
  await expect(sampleResults.last()).toBeHidden();
});

test('all five prompt inputs update the complete prompt and typing never turns a page', async ({ page }) => {
  await page.goto('./#prompt-lab');
  const role = page.getByRole('combobox', { name: /^角色/ });
  const format = page.getByRole('combobox', { name: /^输出格式/ });
  const roleSelection = await role.selectOption({ index: 1 });
  const formatSelection = await format.selectOption({ index: 1 });
  const background = page.getByLabel('任务背景与材料');
  await background.fill('端午公益活动，限 30 人。');
  await background.press('ArrowLeft');
  await background.press('Space');
  expect(await background.inputValue()).toMatch(/端午公益活动，限 30 人\s。/);
  await page.getByLabel('具体任务').fill('制作社区报名通知。');
  await page.getByLabel('约束与检查标准').fill('<b>请知悉</b>，注明活动日期。');

  const output = page.getByLabel('实时生成的提示词', { exact: true });
  const prompt = await output.inputValue();
  for (const value of [roleSelection[0], formatSelection[0], '30 人', '制作社区报名通知。', '<b>请知悉</b>，注明活动日期。']) {
    expect(prompt).toContain(value);
  }
  await expect(page.locator('#progress')).toHaveJSProperty('value', 9);
  await next(page).click();
  await previous(page).click();
  await expect(output).toHaveValue(prompt);
});

test('copying the generated prompt writes its exact text to the Chromium clipboard', async ({ context, page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Clipboard read permissions differ across Playwright browser engines.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./#prompt-lab');
  await page.getByLabel('具体任务').fill('课件复制验收文本');
  const expectedText = await page.getByLabel('实时生成的提示词', { exact: true }).inputValue();
  await page.getByRole('button', { name: '复制提示词' }).click();
  await expect(page.locator('#lab-status')).toContainText('已复制');
  const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboardText.replaceAll('\r\n', '\n')).toEqual(expectedText);
});

for (const { path, firstQuestion, answers, expectedScore } of [
  { path: 'tool-quiz', firstQuestion: /垃圾分类/, answers: [1, 1, 2], expectedScore: 2 },
  { path: 'checkpoint', firstQuestion: /适用范围/, answers: [1, 2, 0], expectedScore: 3 },
]) {
  test(`${path} gives immediate feedback, calculates a score and resets`, async ({ page }) => {
    await page.goto(`./#${path}`);
    const options = page.locator('#question-options').getByRole('button');
    await expect(page.locator('#question-prompt')).toHaveText(firstQuestion);
    await expect(page.locator('#question-next')).toBeDisabled();
    for (const [step, answer] of answers.entries()) {
      await options.nth(answer).click();
      await expect(page.locator('#question-feedback')).toContainText(step === 0 && expectedScore === 2 ? '这题选' : '答对了');
      await page.locator('#question-next').click();
    }
    await expect(page.locator('#question-prompt')).toContainText(`答对 ${expectedScore} / 3 题`);
    await page.getByRole('button', { name: '重新答题' }).click();
    await expect(page.locator('#question-prompt')).toHaveText(firstQuestion);
    await expect(page.locator('#question-next')).toBeDisabled();
  });
}

test('the workflow labels its simulation, supports direct steps and pauses autoplay', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#agent-flow');
  const detail = page.locator('#workflow-detail');
  await expect(page.locator('#stage')).toContainText(/流程演示.*预设数据/);
  await expect(page.locator('#stage')).toContainText(/未调用外部工具/);
  await expect(detail).toContainText('活动策划');
  await page.getByRole('button', { name: '下一步' }).click();
  await expect(detail).toContainText('资料整理');
  await page.getByRole('button', { name: /检查与交付/ }).click();
  await expect(detail).toContainText('具体日期和场地预约');
  await expect(page.getByRole('button', { name: '下一步' })).toBeDisabled();
  await page.getByRole('button', { name: '重置流程' }).click();
  await expect(detail).toContainText('活动策划');
  await page.getByRole('button', { name: '自动演示' }).click();
  await page.clock.runFor(4400);
  await expect(detail).toContainText('资料整理');
  await page.getByRole('button', { name: '暂停演示' }).click();
  await expect(page.getByRole('button', { name: '自动演示' })).toHaveAttribute('aria-pressed', 'false');
  const pausedStep = await detail.getByRole('heading', { level: 2 }).textContent();
  await page.clock.runFor(5000);
  await expect(detail.getByRole('heading', { level: 2 })).toHaveText(pausedStep);
});

for (const { name, width, height } of viewports) {
  test(`${name} ${width}×${height} renders all slides with usable navigation and no horizontal clipping`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('./');
    for (let slide = 1; slide <= 15; slide += 1) {
      await expect(page.locator('#progress')).toHaveJSProperty('value', slide);
      const headline = currentSlide(page);
      await expect(headline).toBeVisible();
      const box = await headline.boundingBox();
      const clipping = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(clipping, `page ${slide} document overflow`).toBeLessThanOrEqual(1);
      expect(box.x, `page ${slide} heading left edge`).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width, `page ${slide} heading right edge`).toBeLessThanOrEqual(width + 1);
      if (width >= 1300) {
        const stage = await page.locator('#stage').boundingBox();
        const footer = await page.locator('.deck-footer').boundingBox();
        expect(Math.abs(stage.width / stage.height - 16 / 9), `page ${slide} canvas ratio`).toBeLessThan(0.015);
        expect(footer.y + footer.height, `page ${slide} footer in projection viewport`).toBeLessThanOrEqual(height + 2);
      }
      if (process.env.PW_SCREENSHOTS === '1' && [1, 3, 6, 9, 12, 15].includes(slide)) {
        await expect.poll(() => page.locator('.slide').evaluate(node => Number(getComputedStyle(node).opacity))).toBe(1);
        await page.screenshot({ path: info.outputPath(`${name}-slide-${slide}.png`), animations: 'disabled' });
      }
      if (slide < 15) await next(page).click();
    }
    expect(errors).toEqual([]);
  });
}
